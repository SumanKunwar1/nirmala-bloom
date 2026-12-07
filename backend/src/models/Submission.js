import mongoose from "mongoose";
import validator from "validator";
import toJSON from "./plugins/toJSON.js";

/** One reply sent (or attempted) from the admin inbox. */
const replySchema = new mongoose.Schema(
  {
    message: { type: String, required: true },
    sentAt: { type: Date, default: Date.now },
    by: { type: String, default: "" },
    /** "sent" → delivered to the mail server, "logged" → SMTP is off, "manual" → answered outside the app. */
    delivery: { type: String, enum: ["sent", "logged", "manual"], default: "sent" },
  },
  { _id: false },
);

/**
 * A message from the public contact form — treated as a lead the team works
 * through: new → in progress → resolved, with private notes along the way.
 */
const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      validate: [validator.isEmail, "Please provide a valid email"],
    },
    phone: { type: String, default: "", trim: true, maxlength: 40 },
    subject: { type: String, default: "General Inquiry", trim: true, maxlength: 160 },
    message: { type: String, required: true, maxlength: 10000 },

    read: { type: Boolean, default: false },
    status: { type: String, enum: ["new", "in-progress", "resolved"], default: "new", index: true },
    /** Internal notes — never shown to the sender. */
    notes: { type: String, default: "", maxlength: 5000 },
    starred: { type: Boolean, default: false },

    replied: { type: Boolean, default: false },
    replies: { type: [replySchema], default: [] },
    /** Latest reply text, kept for older clients. */
    replyMessage: { type: String, default: "" },
    repliedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

schema.index({ createdAt: -1 });

schema.plugin(toJSON);

export default mongoose.model("Submission", schema);
