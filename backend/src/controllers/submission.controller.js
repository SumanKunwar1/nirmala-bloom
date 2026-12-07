import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { success, created } from "../utils/ApiResponse.js";
import { sendMail, notifyAdmin } from "../utils/mailer.js";
import config from "../config/index.js";
import Submission from "../models/Submission.js";

const STATUSES = ["new", "in-progress", "resolved"];
const clip = (v, max) => String(v ?? "").trim().slice(0, max);

/** POST /submissions — PUBLIC (contact form). */
export const create = asyncHandler(async (req, res) => {
  const name = clip(req.body.name, 120);
  const email = clip(req.body.email, 200);
  const message = clip(req.body.message, 10000);
  if (!name || !email || !message) {
    throw ApiError.badRequest("Name, email and message are required");
  }
  const doc = await Submission.create({
    name,
    email,
    message,
    phone: clip(req.body.phone, 40),
    subject: clip(req.body.subject, 160) || "General Inquiry",
  });

  // Notify the team (safe no-op if SMTP is off).
  notifyAdmin({
    subject: `New contact message: ${doc.subject}`,
    text: `From: ${doc.name} <${doc.email}>${doc.phone ? ` (${doc.phone})` : ""}\n\n${doc.message}`,
  });

  return created(res, { id: doc.id }, "Thanks — your message has been received.");
});

/** PATCH /submissions/:id/read — toggle read state. */
export const markRead = asyncHandler(async (req, res) => {
  const read = req.body.read !== undefined ? Boolean(req.body.read) : true;
  const doc = await Submission.findByIdAndUpdate(req.params.id, { read }, { new: true });
  if (!doc) throw ApiError.notFound("Message not found");
  return success(res, doc, "Updated");
});

/** PATCH /submissions/:id — triage fields only (status, notes, read, starred). */
export const update = asyncHandler(async (req, res) => {
  const patch = {};
  if (req.body.status !== undefined) {
    if (!STATUSES.includes(req.body.status)) throw ApiError.badRequest("Unknown status");
    patch.status = req.body.status;
  }
  if (req.body.notes !== undefined) patch.notes = clip(req.body.notes, 5000);
  if (req.body.read !== undefined) patch.read = Boolean(req.body.read);
  if (req.body.starred !== undefined) patch.starred = Boolean(req.body.starred);

  const doc = await Submission.findByIdAndUpdate(req.params.id, patch, { new: true, runValidators: true });
  if (!doc) throw ApiError.notFound("Message not found");
  return success(res, doc, "Updated");
});

/**
 * POST /submissions/:id/reply — email a reply and record it.
 *
 * body.manual = true records a reply the admin sent from their own mail app,
 * without sending anything. The response's `delivery` says what really
 * happened, so the admin is never told an email went out when it did not.
 */
export const reply = asyncHandler(async (req, res) => {
  const message = clip(req.body.message, 20000);
  const manual = Boolean(req.body.manual);
  if (!message) throw ApiError.badRequest("Reply message is required");

  const doc = await Submission.findById(req.params.id);
  if (!doc) throw ApiError.notFound("Message not found");

  let delivery = "manual";
  if (!manual) {
    const result = await sendMail({
      to: doc.email,
      subject: `Re: ${doc.subject} — Nirmala Foundation`,
      text: message,
    });
    if (result.error) {
      throw new ApiError(502, `The email could not be sent: ${result.error}`);
    }
    delivery = result.sent ? "sent" : "logged";
  }

  doc.replies.push({ message, by: req.user?.name || "", delivery, sentAt: new Date() });
  doc.replied = true;
  doc.replyMessage = message;
  doc.repliedAt = new Date();
  doc.read = true;
  if (doc.status === "new") doc.status = "in-progress";
  await doc.save();

  const label = {
    sent: "Reply emailed",
    logged: "Reply saved, but email is not set up on the server, so nothing was sent",
    manual: "Marked as replied",
  }[delivery];

  return success(res, { submission: doc, delivery }, label);
});

/** POST /submissions/bulk — { ids: [], action: "read"|"unread"|"delete"|"status", status? } */
export const bulk = asyncHandler(async (req, res) => {
  const { ids, action, status } = req.body || {};
  if (!Array.isArray(ids) || ids.length === 0) throw ApiError.badRequest("Select at least one message");
  if (ids.length > 500) throw ApiError.badRequest("Too many messages at once");
  const filter = { _id: { $in: ids.map(String) } };

  let result;
  switch (action) {
    case "read":
      result = await Submission.updateMany(filter, { read: true });
      break;
    case "unread":
      result = await Submission.updateMany(filter, { read: false });
      break;
    case "status":
      if (!STATUSES.includes(status)) throw ApiError.badRequest("Unknown status");
      result = await Submission.updateMany(filter, { status });
      break;
    case "delete":
      result = await Submission.deleteMany(filter);
      break;
    default:
      throw ApiError.badRequest("Unknown action");
  }
  const count = result.modifiedCount ?? result.deletedCount ?? 0;
  return success(res, { count }, `${count} message${count === 1 ? "" : "s"} updated`);
});

/** GET /submissions/stats — counts for badges. */
export const stats = asyncHandler(async (req, res) => {
  const [total, unread, open] = await Promise.all([
    Submission.countDocuments(),
    Submission.countDocuments({ read: false }),
    Submission.countDocuments({ status: { $ne: "resolved" } }),
  ]);
  // `emailEnabled` lets the inbox warn before an admin types a reply that
  // the server cannot actually email.
  return success(res, { total, unread, open, emailEnabled: Boolean(config.smtp.host) });
});
