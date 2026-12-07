import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Inbox,
  Mail,
  Phone,
  Trash2,
  MailOpen,
  MailCheck,
  CornerUpLeft,
  Star,
  ArrowLeft,
  Download,
  RefreshCw,
  Copy,
  MessageCircle,
  CheckCircle2,
  AlertTriangle,
  StickyNote,
  ExternalLink,
  Send,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Empty, SearchBox, Segmented } from "@/components/admin/AdminCard";
import { Btn, ConfirmDialog, Select, TextArea } from "@/components/admin/AdminModal";
import { toast } from "@/components/admin/Toast";
import { http, messageOf } from "@/lib/api";
import {
  useSubmissions,
  reloadSubmissions,
  markSubmissionRead,
  updateSubmission,
  replyToSubmission,
  deleteSubmission,
  bulkSubmissions,
  exportSubmissionsCsv,
  type ContactSubmission,
  type LeadStatus,
} from "@/lib/admin/inbox";

export const Route = createFileRoute("/admin/messages")({
  validateSearch: (s: Record<string, unknown>): { id?: string } =>
    typeof s.id === "string" && s.id ? { id: s.id } : {},
  component: MessagesPage,
});

type Filter = "all" | "unread" | "open" | "resolved" | "starred";

const STATUS: Record<LeadStatus, { label: string; cls: string }> = {
  new: { label: "New", cls: "bg-accent-light text-accent" },
  "in-progress": { label: "In progress", cls: "bg-primary-pale text-primary" },
  resolved: { label: "Resolved", cls: "bg-green-light text-green" },
};

function fmtDate(iso: string, long = false) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  if (long) {
    return d.toLocaleString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  });
}

/** WhatsApp wants digits only, with the country code. Nepali mobiles default to +977. */
function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10 && digits.startsWith("9")) return `977${digits}`;
  return digits;
}

function MessagesPage() {
  const all = useSubmissions();
  const navigate = useNavigate({ from: "/admin/messages" });
  const { id: selectedId } = Route.useSearch();
  const [loaded, setLoaded] = useState(false);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState<string[] | null>(null);
  const [emailEnabled, setEmailEnabled] = useState<boolean | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    reloadSubmissions().finally(() => setLoaded(true));
    http
      .get<{ emailEnabled: boolean }>("/submissions/stats")
      .then((s) => setEmailEnabled(s.emailEnabled))
      .catch(() => {});
  }, []);

  const counts = useMemo(
    () => ({
      all: all.length,
      unread: all.filter((s) => !s.read).length,
      open: all.filter((s) => s.status !== "resolved").length,
      resolved: all.filter((s) => s.status === "resolved").length,
      starred: all.filter((s) => s.starred).length,
    }),
    [all],
  );

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter((s) => {
      if (filter === "unread" && s.read) return false;
      if (filter === "open" && s.status === "resolved") return false;
      if (filter === "resolved" && s.status !== "resolved") return false;
      if (filter === "starred" && !s.starred) return false;
      if (!needle) return true;
      return [s.name, s.email, s.phone, s.subject, s.message, s.notes]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [all, q, filter]);

  const selected = all.find((s) => s.id === selectedId) ?? null;

  const select = (s: ContactSubmission | null) => {
    navigate({ search: s ? { id: s.id } : {}, replace: true });
    if (s && !s.read) markSubmissionRead(s.id, true).catch(() => {});
  };

  // Opening a message by link (?id=…) also marks it read.
  useEffect(() => {
    if (selected && !selected.read) markSubmissionRead(selected.id, true).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  // Drop selections that are no longer visible.
  useEffect(() => {
    setChecked((c) => {
      const visible = new Set(list.map((s) => s.id));
      const next = new Set([...c].filter((id) => visible.has(id)));
      return next.size === c.size ? c : next;
    });
  }, [list]);

  const toggleCheck = (id: string) =>
    setChecked((c) => {
      const n = new Set(c);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const allChecked = list.length > 0 && list.every((s) => checked.has(s.id));

  const runBulk = async (action: "read" | "unread" | "status", status?: LeadStatus) => {
    const ids = [...checked];
    try {
      await bulkSubmissions(ids, action, status);
      toast.success(`${ids.length} message${ids.length === 1 ? "" : "s"} updated`);
      setChecked(new Set());
    } catch (e) {
      toast.error(`Could not update messages: ${messageOf(e)}`);
    }
  };

  const doDelete = async (ids: string[]) => {
    try {
      if (ids.length === 1) await deleteSubmission(ids[0]);
      else await bulkSubmissions(ids, "delete");
      toast.success(ids.length === 1 ? "Message deleted" : `${ids.length} messages deleted`);
      setChecked(new Set());
      if (selectedId && ids.includes(selectedId)) select(null);
      return true;
    } catch (e) {
      toast.error(`Could not delete: ${messageOf(e)}`);
      return false;
    }
  };

  return (
    <AdminShell
      title="Messages"
      subtitle="Enquiries sent through the website's contact form."
      actions={
        <>
          <Btn
            variant="secondary"
            busy={refreshing}
            onClick={async () => {
              setRefreshing(true);
              await reloadSubmissions();
              setRefreshing(false);
            }}
          >
            {!refreshing && <RefreshCw style={{ width: 15, height: 15 }} />} Refresh
          </Btn>
          <Btn
            variant="secondary"
            onClick={() => exportSubmissionsCsv(list)}
            disabled={list.length === 0}
          >
            <Download style={{ width: 15, height: 15 }} /> Export
          </Btn>
        </>
      }
    >
      {/* Filters */}
      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center">
        <SearchBox
          value={q}
          onChange={setQ}
          placeholder="Search name, email, subject or message…"
          className="xl:max-w-sm xl:flex-1"
        />
        <div className="overflow-x-auto scrollbar-thin">
          <Segmented
            label="Filter messages"
            value={filter}
            onChange={setFilter}
            options={[
              { key: "all", label: "All", count: counts.all },
              { key: "unread", label: "Unread", count: counts.unread },
              { key: "open", label: "Open", count: counts.open },
              { key: "resolved", label: "Resolved", count: counts.resolved },
              { key: "starred", label: "Starred", count: counts.starred },
            ]}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(320px,420px)_1fr]">
        {/* ------------------------------ List ------------------------------ */}
        <section
          aria-label="Message list"
          className={`overflow-hidden rounded-2xl border border-border bg-card soft-shadow ${selected ? "hidden lg:block" : ""}`}
        >
          <div className="flex items-center gap-3 border-b border-border bg-muted/40 px-4 py-2.5">
            <input
              type="checkbox"
              aria-label="Select all messages"
              checked={allChecked}
              onChange={() => setChecked(allChecked ? new Set() : new Set(list.map((s) => s.id)))}
              className="h-4 w-4 cursor-pointer accent-[var(--color-primary)]"
            />
            {checked.size > 0 ? (
              <div className="flex flex-1 flex-wrap items-center gap-1" data-testid="bulk-bar">
                <span className="mr-1 text-xs font-semibold text-ink">{checked.size} selected</span>
                <BulkBtn onClick={() => runBulk("read")} icon={MailOpen} label="Mark read" />
                <BulkBtn onClick={() => runBulk("unread")} icon={Mail} label="Mark unread" />
                <BulkBtn
                  onClick={() => runBulk("status", "resolved")}
                  icon={CheckCircle2}
                  label="Resolve"
                />
                <BulkBtn
                  onClick={() => setConfirmDelete([...checked])}
                  icon={Trash2}
                  label="Delete"
                  danger
                />
              </div>
            ) : (
              <span className="text-xs text-text/55">
                {list.length} message{list.length === 1 ? "" : "s"}
                {q && ` matching “${q}”`}
              </span>
            )}
          </div>

          {!loaded && all.length === 0 ? (
            <div className="space-y-3 p-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <div className="p-4">
              <Empty
                icon={Inbox}
                title={all.length === 0 ? "No messages yet" : "Nothing matches"}
                text={
                  all.length === 0
                    ? "When someone fills in the contact form on the website, their message will appear here."
                    : "Try a different search or filter."
                }
              />
            </div>
          ) : (
            <ul className="max-h-[calc(100vh-260px)] divide-y divide-border overflow-y-auto scrollbar-thin">
              {list.map((s) => {
                const active = s.id === selectedId;
                return (
                  <li
                    key={s.id}
                    className={`group flex items-start gap-3 px-4 py-3.5 transition-colors ${
                      active
                        ? "bg-primary-pale/60"
                        : s.read
                          ? "hover:bg-muted/40"
                          : "bg-accent-light/20 hover:bg-muted/40"
                    }`}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Select message from ${s.name}`}
                      checked={checked.has(s.id)}
                      onChange={() => toggleCheck(s.id)}
                      className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[var(--color-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => select(s)}
                      className="min-w-0 flex-1 text-left"
                      data-testid="message-row"
                    >
                      <div className="flex items-center gap-2">
                        {!s.read && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-accent"
                            aria-label="Unread"
                          />
                        )}
                        <span
                          className={`truncate text-sm ${s.read ? "font-medium text-ink" : "font-bold text-ink"}`}
                        >
                          {s.name}
                        </span>
                        {s.starred && (
                          <Star
                            className="shrink-0 fill-accent text-accent"
                            style={{ width: 13, height: 13 }}
                          />
                        )}
                        <span className="ml-auto shrink-0 text-[11px] text-text/45">
                          {fmtDate(s.createdAt)}
                        </span>
                      </div>
                      <div
                        className={`mt-0.5 truncate text-[13px] ${s.read ? "text-text/70" : "font-semibold text-ink"}`}
                      >
                        {s.subject}
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-xs text-text/50">{s.message}</div>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${STATUS[s.status ?? "new"].cls}`}
                        >
                          {STATUS[s.status ?? "new"].label}
                        </span>
                        {s.replied && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-semibold text-text/60">
                            <CornerUpLeft style={{ width: 10, height: 10 }} /> Replied
                          </span>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* ----------------------------- Detail ----------------------------- */}
        <section aria-label="Message" className={selected ? "" : "hidden lg:block"}>
          {selected ? (
            <MessageDetail
              key={selected.id}
              msg={selected}
              emailEnabled={emailEnabled}
              onBack={() => select(null)}
              onDelete={() => setConfirmDelete([selected.id])}
            />
          ) : (
            <div className="grid h-full min-h-[320px] place-items-center rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center">
              <div>
                <MailOpen className="mx-auto h-10 w-10 text-text/25" />
                <p className="mt-3 font-semibold text-ink">Select a message to read it</p>
                <p className="mt-1 text-sm text-text/55">
                  You can reply, add private notes, and track its progress.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => (confirmDelete ? doDelete(confirmDelete) : false)}
        title={
          confirmDelete && confirmDelete.length > 1
            ? `Delete ${confirmDelete.length} messages?`
            : "Delete this message?"
        }
        message="Deleted messages can't be recovered. Consider marking it Resolved instead if you may need it later."
      />
    </AdminShell>
  );
}

function BulkBtn({
  onClick,
  icon: Icon,
  label,
  danger,
}: {
  onClick: () => void;
  icon: typeof Mail;
  label: string;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
        danger
          ? "text-destructive hover:bg-destructive/10"
          : "text-text/70 hover:bg-card hover:text-ink"
      }`}
    >
      <Icon style={{ width: 13, height: 13 }} /> {label}
    </button>
  );
}

/* --------------------------------------------------------------------- */

function MessageDetail({
  msg,
  emailEnabled,
  onBack,
  onDelete,
}: {
  msg: ContactSubmission;
  emailEnabled: boolean | null;
  onBack: () => void;
  onDelete: () => void;
}) {
  const firstName = msg.name.split(" ")[0];
  const [replyOpen, setReplyOpen] = useState(false);
  const [reply, setReply] = useState(
    `Hi ${firstName},\n\nThank you for getting in touch with Nirmala Foundation.\n\n`,
  );
  const [sending, setSending] = useState<false | "email" | "manual">(false);
  const [notes, setNotes] = useState(msg.notes ?? "");
  const [savingNotes, setSavingNotes] = useState(false);
  const notesDirty = notes !== (msg.notes ?? "");
  const wa = whatsappNumber(msg.phone);
  const replies = msg.replies?.length
    ? msg.replies
    : msg.replyMessage
      ? [
          {
            message: msg.replyMessage,
            sentAt: msg.repliedAt ?? msg.updatedAt,
            by: "",
            delivery: "sent" as const,
          },
        ]
      : [];

  const mailto = `mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}&body=${encodeURIComponent(
    `${reply}\n\n---\nOn ${fmtDate(msg.createdAt, true)}, ${msg.name} wrote:\n${msg.message}`,
  )}`;

  const send = async (manual: boolean) => {
    setSending(manual ? "manual" : "email");
    try {
      const r = await replyToSubmission(msg.id, reply.trim(), manual);
      if (r.delivery === "sent") toast.success(`Reply emailed to ${msg.email}`);
      else if (r.delivery === "manual") toast.success("Marked as replied");
      else
        toast.info(
          "Reply saved — but email isn't set up on the server, so it was NOT sent. Use “Open in email app”.",
        );
      setReplyOpen(false);
    } catch (e) {
      toast.error(messageOf(e, "Could not send the reply"));
    } finally {
      setSending(false);
    }
  };

  const setStatus = async (status: LeadStatus) => {
    try {
      await updateSubmission(msg.id, { status });
      toast.success(`Marked as ${STATUS[status].label.toLowerCase()}`);
    } catch (e) {
      toast.error(`Could not update status: ${messageOf(e)}`);
    }
  };

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${what} copied`);
    } catch {
      toast.error("Copy failed — select the text and copy it manually.");
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card soft-shadow">
      {/* Header */}
      <div className="border-b border-border px-5 py-4 md:px-6">
        <button
          type="button"
          onClick={onBack}
          className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary lg:hidden"
        >
          <ArrowLeft style={{ width: 15, height: 15 }} /> All messages
        </button>
        <div className="flex flex-wrap items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-base font-bold text-white">
            {msg.name[0]?.toUpperCase() ?? "?"}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-semibold leading-snug text-ink">
              {msg.subject}
            </h2>
            <p className="text-sm text-text/65">
              <span className="font-semibold text-ink">{msg.name}</span> ·{" "}
              {fmtDate(msg.createdAt, true)}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <IconBtn
              label={msg.starred ? "Unstar" : "Star"}
              onClick={() =>
                updateSubmission(msg.id, { starred: !msg.starred }).catch((e) =>
                  toast.error(messageOf(e)),
                )
              }
            >
              <Star
                className={msg.starred ? "fill-accent text-accent" : ""}
                style={{ width: 17, height: 17 }}
              />
            </IconBtn>
            <IconBtn
              label="Mark as unread"
              onClick={() => {
                markSubmissionRead(msg.id, false)
                  .then(() => {
                    toast.success("Marked as unread");
                    onBack();
                  })
                  .catch((e) => toast.error(messageOf(e)));
              }}
            >
              <Mail style={{ width: 17, height: 17 }} />
            </IconBtn>
            <IconBtn label="Delete message" onClick={onDelete} danger>
              <Trash2 style={{ width: 17, height: 17 }} />
            </IconBtn>
          </div>
        </div>

        {/* Contact strip */}
        <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <ContactRow
            icon={Mail}
            value={msg.email}
            href={`mailto:${msg.email}`}
            onCopy={() => copy(msg.email, "Email address")}
          />
          <ContactRow
            icon={Phone}
            value={msg.phone || "No phone given"}
            href={msg.phone ? `tel:${msg.phone.replace(/\s/g, "")}` : undefined}
            onCopy={msg.phone ? () => copy(msg.phone, "Phone number") : undefined}
          />
        </div>

        {/* Status */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-text/50">
            Status
          </span>
          <div
            className="inline-flex rounded-lg border border-border p-0.5"
            role="radiogroup"
            aria-label="Status"
          >
            {(Object.keys(STATUS) as LeadStatus[]).map((k) => {
              const on = (msg.status ?? "new") === k;
              return (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => !on && setStatus(k)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${on ? STATUS[k].cls : "text-text/60 hover:bg-muted"}`}
                >
                  {STATUS[k].label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-6 px-5 py-5 md:px-6">
        {/* Message body */}
        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-text/50">
            Message
          </div>
          <p
            className="whitespace-pre-wrap break-words rounded-xl bg-muted/40 p-4 text-[15px] leading-relaxed text-ink"
            data-testid="message-body"
          >
            {msg.message}
          </p>
        </div>

        {/* Reply history */}
        {replies.length > 0 && (
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-text/50">
              Your replies
            </div>
            <ul className="space-y-2">
              {replies.map((r, i) => (
                <li key={i} className="rounded-xl border border-primary/15 bg-primary-pale/25 p-4">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-text/55">
                    <CornerUpLeft style={{ width: 12, height: 12 }} />
                    {r.by && <span className="font-semibold text-ink">{r.by}</span>}
                    <span>{fmtDate(r.sentAt, true)}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        r.delivery === "sent"
                          ? "bg-green-light text-green"
                          : r.delivery === "manual"
                            ? "bg-muted text-text/60"
                            : "bg-accent-light text-accent"
                      }`}
                    >
                      {r.delivery === "sent"
                        ? "Emailed"
                        : r.delivery === "manual"
                          ? "Replied outside the app"
                          : "Not emailed"}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-text/80">{r.message}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Reply composer */}
        {replyOpen ? (
          <div className="rounded-xl border border-primary/25 bg-card p-4 ring-1 ring-primary/10">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-ink">Reply to {msg.email}</span>
              <button
                type="button"
                onClick={() => setReplyOpen(false)}
                className="text-xs font-semibold text-text/55 hover:text-ink"
              >
                Cancel
              </button>
            </div>
            {emailEnabled === false && (
              <div className="mb-3 flex items-start gap-2 rounded-lg border border-accent/30 bg-accent-light/40 px-3 py-2.5 text-xs text-text/80">
                <AlertTriangle
                  className="mt-0.5 shrink-0 text-accent"
                  style={{ width: 14, height: 14 }}
                />
                <span>
                  Email sending isn't set up on the server yet, so <strong>Send email</strong> can't
                  deliver this. Use <strong>Open in email app</strong> to send it from your own
                  mailbox instead.
                </span>
              </div>
            )}
            <TextArea
              rows={8}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              aria-label="Reply message"
              autoFocus
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Btn
                onClick={() => send(false)}
                busy={sending === "email"}
                disabled={!!sending || reply.trim().length < 2 || emailEnabled === false}
              >
                {sending !== "email" && <Send style={{ width: 15, height: 15 }} />} Send email
              </Btn>
              <a
                href={mailto}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-semibold text-text/80 hover:bg-muted"
              >
                <ExternalLink style={{ width: 15, height: 15 }} /> Open in email app
              </a>
              <Btn
                variant="ghost"
                onClick={() => send(true)}
                busy={sending === "manual"}
                disabled={!!sending || reply.trim().length < 2}
              >
                <MailCheck style={{ width: 15, height: 15 }} /> I've replied — mark as replied
              </Btn>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Btn onClick={() => setReplyOpen(true)}>
              <CornerUpLeft style={{ width: 15, height: 15 }} /> Reply
            </Btn>
            {wa && (
              <a
                href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi ${firstName}, this is Nirmala Foundation replying to your message.`)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-semibold text-text/80 hover:bg-muted"
              >
                <MessageCircle style={{ width: 15, height: 15 }} /> WhatsApp
              </a>
            )}
            {msg.phone && (
              <a
                href={`tel:${msg.phone.replace(/\s/g, "")}`}
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-semibold text-text/80 hover:bg-muted"
              >
                <Phone style={{ width: 15, height: 15 }} /> Call
              </a>
            )}
            {msg.status !== "resolved" && (
              <Btn variant="soft" onClick={() => setStatus("resolved")}>
                <CheckCircle2 style={{ width: 15, height: 15 }} /> Mark resolved
              </Btn>
            )}
          </div>
        )}

        {/* Private notes */}
        <div className="rounded-xl border border-dashed border-border bg-muted/20 p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text/50">
            <StickyNote style={{ width: 13, height: 13 }} /> Private notes
            <span className="font-normal normal-case tracking-normal text-text/40">
              — only your team sees these
            </span>
          </div>
          <TextArea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Called on Monday, sending volunteer form…"
            aria-label="Private notes"
          />
          {notesDirty && (
            <div className="mt-2 flex gap-2">
              <Btn
                busy={savingNotes}
                onClick={async () => {
                  setSavingNotes(true);
                  try {
                    await updateSubmission(msg.id, { notes });
                    toast.success("Notes saved");
                  } catch (e) {
                    toast.error(`Could not save notes: ${messageOf(e)}`);
                  } finally {
                    setSavingNotes(false);
                  }
                }}
              >
                Save notes
              </Btn>
              <Btn variant="ghost" onClick={() => setNotes(msg.notes ?? "")}>
                Discard
              </Btn>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function IconBtn({
  label,
  onClick,
  children,
  danger,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`grid h-9 w-9 place-items-center rounded-lg text-text/55 transition-colors ${
        danger ? "hover:bg-destructive/10 hover:text-destructive" : "hover:bg-muted hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function ContactRow({
  icon: Icon,
  value,
  href,
  onCopy,
}: {
  icon: typeof Mail;
  value: string;
  href?: string;
  onCopy?: () => void;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-lg bg-muted/40 px-3 py-2">
      <Icon className="shrink-0 text-primary" style={{ width: 15, height: 15 }} />
      {href ? (
        <a
          href={href}
          className="min-w-0 flex-1 truncate font-medium text-ink hover:text-primary hover:underline"
        >
          {value}
        </a>
      ) : (
        <span className="min-w-0 flex-1 truncate text-text/50">{value}</span>
      )}
      {onCopy && (
        <button
          type="button"
          onClick={onCopy}
          aria-label={`Copy ${value}`}
          title="Copy"
          className="grid h-7 w-7 shrink-0 place-items-center rounded text-text/45 hover:bg-card hover:text-ink"
        >
          <Copy style={{ width: 13, height: 13 }} />
        </button>
      )}
    </div>
  );
}
