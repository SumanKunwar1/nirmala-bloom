import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail, Phone, MapPin, Clock, Inbox, ArrowRight } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Card, SaveBar, useDraft } from "@/components/admin/AdminCard";
import { Field, TextInput, TextArea } from "@/components/admin/AdminModal";
import { useHomeContent, type ContactInfo } from "@/lib/admin/context";
import { useUnreadCount } from "@/lib/admin/inbox";

export const Route = createFileRoute("/admin/contact")({
  component: ContactAdminPage,
});

const isEmail = (v: string) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const isUrl = (v: string) => !v || /^https?:\/\/\S+$/i.test(v.trim());

function ContactAdminPage() {
  const store = useHomeContent();
  const { draft, dirty, set, reset, markSaved } = useDraft<ContactInfo>(store.content.contactInfo);
  const [saving, setSaving] = useState(false);
  const unread = useUnreadCount();

  const errors = {
    email: isEmail(draft.email) ? null : "That doesn't look like an email address.",
    whatsapp: /^\d*$/.test(draft.whatsapp)
      ? null
      : "Digits only — no spaces, + or dashes. Example: 9779812345678",
    facebook: isUrl(draft.facebook) ? null : "Paste the full link, starting with https://",
    instagram: isUrl(draft.instagram) ? null : "Paste the full link, starting with https://",
    youtube: isUrl(draft.youtube) ? null : "Paste the full link, starting with https://",
    linkedin: isUrl(draft.linkedin) ? null : "Paste the full link, starting with https://",
    mapEmbed: isUrl(draft.mapEmbed)
      ? null
      : "Paste only the map link (src), starting with https://",
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const save = async () => {
    if (hasErrors) return;
    setSaving(true);
    const ok = await store.saveSection("contactInfo", draft);
    setSaving(false);
    if (ok) markSaved();
  };

  return (
    <AdminShell
      title="Contact details"
      subtitle="Phone, email, address and social links shown across the website."
      help={
        <>
          These details appear on the Contact page, in the footer and on the WhatsApp button.
          Messages people send you arrive in{" "}
          <Link to="/admin/messages" className="font-semibold text-primary underline">
            Messages
          </Link>
          .
        </>
      }
    >
      {unread > 0 && (
        <Link
          to="/admin/messages"
          className="mb-6 flex items-center gap-3 rounded-xl border border-accent/30 bg-accent-light/40 px-4 py-3 text-sm font-semibold text-ink hover:bg-accent-light/60"
        >
          <Inbox className="text-accent" style={{ width: 18, height: 18 }} />
          You have {unread} unread message{unread === 1 ? "" : "s"}
          <ArrowRight className="ml-auto" style={{ width: 15, height: 15 }} />
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="How people reach you">
          <div className="space-y-4">
            <Field label="Address">
              <TextInput
                value={draft.address}
                onChange={(e) => set({ address: e.target.value })}
                placeholder="Kathmandu, Nepal"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone">
                <TextInput
                  value={draft.phone}
                  onChange={(e) => set({ phone: e.target.value })}
                  placeholder="+977 98…"
                />
              </Field>
              <Field
                label="WhatsApp number"
                hint="Digits only, with country code — e.g. 9779812345678"
                error={errors.whatsapp}
              >
                <TextInput
                  inputMode="numeric"
                  value={draft.whatsapp}
                  onChange={(e) => set({ whatsapp: e.target.value.trim() })}
                />
              </Field>
            </div>
            <Field label="Email" error={errors.email}>
              <TextInput
                type="email"
                value={draft.email}
                onChange={(e) => set({ email: e.target.value })}
              />
            </Field>
            <Field label="Office hours">
              <TextInput
                value={draft.hours}
                onChange={(e) => set({ hours: e.target.value })}
                placeholder="Sun–Fri, 10:00 AM – 5:00 PM"
              />
            </Field>
            <Field
              label="Map link"
              error={errors.mapEmbed}
              hint='In Google Maps: Share → Embed a map → copy only the link inside src="…".'
            >
              <TextArea
                rows={2}
                value={draft.mapEmbed}
                onChange={(e) => set({ mapEmbed: e.target.value.trim() })}
              />
            </Field>
          </div>
        </Card>

        <div className="space-y-6">
          <Card title="Social media" subtitle="Leave a box empty to hide that icon.">
            <div className="space-y-4">
              {(["facebook", "instagram", "youtube", "linkedin"] as const).map((k) => (
                <Field key={k} label={k[0].toUpperCase() + k.slice(1)} error={errors[k]}>
                  <TextInput
                    type="url"
                    value={draft[k]}
                    onChange={(e) => set({ [k]: e.target.value.trim() })}
                    placeholder={`https://${k}.com/…`}
                  />
                </Field>
              ))}
            </div>
          </Card>

          <Card title="Preview" subtitle="How the details read on the website.">
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-primary" /> {draft.phone || "—"}
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-primary" /> {draft.email || "—"}
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 shrink-0 text-primary" /> {draft.address || "—"}
              </div>
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 shrink-0 text-primary" /> {draft.hours || "—"}
              </div>
            </div>
          </Card>
        </div>
      </div>

      <SaveBar
        dirty={dirty}
        saving={saving}
        onSave={save}
        onDiscard={reset}
        canSave={!hasErrors}
        message={hasErrors ? "Fix the highlighted fields to save" : "You have unsaved changes"}
      />
    </AdminShell>
  );
}
