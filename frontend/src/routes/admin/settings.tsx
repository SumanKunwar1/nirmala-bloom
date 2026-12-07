import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Settings as SettingsIcon,
  Search,
  PanelBottom,
  Plus,
  X,
  UserCircle,
  Users,
  KeyRound,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Card, Empty, SaveBar, TabBar, useDraft } from "@/components/admin/AdminCard";
import {
  AdminModal,
  Btn,
  ConfirmDialog,
  Field,
  Select,
  TextInput,
  TextArea,
} from "@/components/admin/AdminModal";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { toast } from "@/components/admin/Toast";
import { http, messageOf } from "@/lib/api";
import {
  useAuth,
  useHomeContent,
  type AuthUser,
  type FooterContent,
  type SiteSettings,
} from "@/lib/admin/context";

type Tab = "general" | "seo" | "footer" | "account" | "team";

export const Route = createFileRoute("/admin/settings")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } =>
    ["general", "seo", "footer", "account", "team"].includes(String(s.tab))
      ? { tab: s.tab as Tab }
      : {},
  component: SettingsAdminPage,
});

const MIN_PASSWORD = 8;

function SettingsAdminPage() {
  const store = useHomeContent();
  const { user } = useAuth();
  const { tab: initial } = Route.useSearch();
  const [tab, setTab] = useState<Tab>(initial ?? "general");
  const site = useDraft<SiteSettings>(store.content.settings);
  const footer = useDraft<FooterContent>(store.content.footer);
  const [saving, setSaving] = useState(false);
  const isAdmin = user?.role === "admin";

  const save = async () => {
    setSaving(true);
    let ok = true;
    if (site.dirty) {
      ok = (await store.saveSection("settings", site.draft)) && ok;
      if (ok) site.markSaved();
    }
    if (footer.dirty) {
      const ok2 = await store.saveSection("footer", footer.draft);
      if (ok2) footer.markSaved();
      ok = ok && ok2;
    }
    setSaving(false);
  };

  const s = site.draft;
  const f = footer.draft;

  return (
    <AdminShell
      title="Settings"
      subtitle="Site-wide details, search appearance, footer, and who can sign in."
    >
      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { key: "general", label: "General", icon: SettingsIcon },
          { key: "seo", label: "Search & sharing", icon: Search },
          { key: "footer", label: "Footer", icon: PanelBottom },
          { key: "account", label: "My account", icon: UserCircle },
          ...(isAdmin ? [{ key: "team" as const, label: "Team access", icon: Users }] : []),
        ]}
      />

      {tab === "general" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Organisation">
            <Field label="Organisation name" hint="Used in receipts and page titles.">
              <TextInput
                value={s.siteName}
                onChange={(e) => site.set({ siteName: e.target.value })}
              />
            </Field>
          </Card>
          <Card
            title="Logo"
            subtitle="Shown in the website header and footer. A square PNG with a transparent background works best."
          >
            <ImagePicker value={s.logo} onChange={(v) => site.set({ logo: v })} aspect="1 / 1" />
          </Card>
        </div>
      )}

      {tab === "seo" && (
        <Card
          title="How the home page looks on Google and social media"
          subtitle="Programs, campaigns and stories have their own settings on their edit screens."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <Field label="Page title" hint={<Counter n={(s.seoTitle || "").length} ideal={60} />}>
                <TextInput
                  value={s.seoTitle}
                  onChange={(e) => site.set({ seoTitle: e.target.value })}
                />
              </Field>
              <Field
                label="Description"
                hint={<Counter n={(s.seoDescription || "").length} ideal={155} />}
              >
                <TextArea
                  rows={3}
                  value={s.seoDescription}
                  onChange={(e) => site.set({ seoDescription: e.target.value })}
                />
              </Field>
              <Field
                label="Keywords"
                hint="Comma-separated. Optional — search engines give these little weight."
              >
                <TextInput
                  value={s.seoKeywords}
                  onChange={(e) => site.set({ seoKeywords: e.target.value })}
                />
              </Field>
            </div>
            <div>
              <div className="mb-1.5 text-sm font-semibold text-ink">Google preview</div>
              <div className="rounded-xl border border-border bg-card p-4">
                <div className="text-xs text-green">nirmalafoundation.org.np</div>
                <div className="mt-0.5 truncate text-lg" style={{ color: "#1a0dab" }}>
                  {s.seoTitle || s.siteName}
                </div>
                <div className="mt-0.5 line-clamp-2 text-sm text-text/70">
                  {s.seoDescription || s.description}
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {tab === "footer" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Footer text">
            <div className="space-y-4">
              <Field label="About text" hint="A sentence or two under the logo.">
                <TextArea
                  rows={3}
                  value={f.aboutText}
                  onChange={(e) => footer.set({ aboutText: e.target.value })}
                />
              </Field>
              <Field label="Copyright line">
                <TextInput
                  value={f.copyright}
                  onChange={(e) => footer.set({ copyright: e.target.value })}
                />
              </Field>
            </div>
          </Card>

          <Card title="Newsletter sign-up box">
            <div className="space-y-4">
              <Field label="Heading">
                <TextInput
                  value={f.newsletterHeading}
                  onChange={(e) => footer.set({ newsletterHeading: e.target.value })}
                />
              </Field>
              <Field label="Text">
                <TextArea
                  rows={3}
                  value={f.newsletterText}
                  onChange={(e) => footer.set({ newsletterText: e.target.value })}
                />
              </Field>
            </div>
          </Card>

          <div className="lg:col-span-2">
            <Card
              title="Footer links"
              subtitle="Privacy policy, terms and similar pages."
              action={
                <Btn
                  variant="soft"
                  onClick={() =>
                    footer.set({
                      legalLinks: [
                        ...f.legalLinks,
                        { id: `l_${Date.now().toString(36)}`, label: "", url: "" },
                      ],
                    })
                  }
                >
                  <Plus style={{ width: 15, height: 15 }} /> Add link
                </Btn>
              }
            >
              {f.legalLinks.length === 0 ? (
                <Empty text="No footer links yet." />
              ) : (
                <div className="space-y-2">
                  {f.legalLinks.map((l, i) => (
                    <div key={l.id} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <TextInput
                        className="sm:max-w-[14rem]"
                        value={l.label}
                        aria-label="Link text"
                        onChange={(e) =>
                          footer.set({
                            legalLinks: f.legalLinks.map((x, idx) =>
                              idx === i ? { ...x, label: e.target.value } : x,
                            ),
                          })
                        }
                        placeholder="Link text, e.g. Privacy Policy"
                      />
                      <div className="flex flex-1 gap-2">
                        <TextInput
                          value={l.url}
                          aria-label="Link address"
                          onChange={(e) =>
                            footer.set({
                              legalLinks: f.legalLinks.map((x, idx) =>
                                idx === i ? { ...x, url: e.target.value } : x,
                              ),
                            })
                          }
                          placeholder="https://… or /privacy"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            footer.set({ legalLinks: f.legalLinks.filter((_, idx) => idx !== i) })
                          }
                          aria-label="Remove link"
                          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-text/50 hover:bg-destructive/10 hover:text-destructive"
                        >
                          <X style={{ width: 16, height: 16 }} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {tab === "account" && <AccountTab />}
      {tab === "team" && isAdmin && <TeamTab />}

      <SaveBar
        dirty={site.dirty || footer.dirty}
        saving={saving}
        onSave={save}
        onDiscard={() => {
          site.reset();
          footer.reset();
        }}
      />
    </AdminShell>
  );
}

function Counter({ n, ideal }: { n: number; ideal: number }) {
  return (
    <span className={n > ideal ? "text-accent" : ""}>
      {n} characters · about {ideal} is ideal{n > ideal ? " — Google may cut the rest off" : ""}
    </span>
  );
}

/* ----------------------------- My account ----------------------------- */

function AccountTab() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [savingPw, setSavingPw] = useState(false);

  const profileDirty = name !== user?.name || email !== user?.email;
  const pwError =
    pw.next && pw.next.length < MIN_PASSWORD
      ? `Use at least ${MIN_PASSWORD} characters.`
      : pw.confirm && pw.next !== pw.confirm
        ? "The two new passwords don't match."
        : null;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Your profile">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingProfile(true);
            try {
              const u = await http.patch<AuthUser>("/auth/me", {
                name: name.trim(),
                email: email.trim(),
              });
              setUser(u);
              toast.success("Profile updated");
            } catch (err) {
              toast.error(`Could not update profile: ${messageOf(err)}`);
            } finally {
              setSavingProfile(false);
            }
          }}
        >
          <Field label="Your name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
          <Field label="Sign-in email">
            <TextInput
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Field>
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-text/55">
              <ShieldCheck style={{ width: 14, height: 14 }} /> Role:{" "}
              <strong className="capitalize text-ink">{user?.role}</strong>
            </span>
            <Btn type="submit" busy={savingProfile} disabled={!profileDirty || !name.trim()}>
              Save profile
            </Btn>
          </div>
        </form>
      </Card>

      <Card
        title="Change password"
        subtitle={`At least ${MIN_PASSWORD} characters. A short sentence is easy to remember and hard to guess.`}
      >
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (pwError) return;
            setSavingPw(true);
            try {
              await http.patch("/auth/password", {
                currentPassword: pw.current,
                newPassword: pw.next,
              });
              toast.success("Password changed");
              setPw({ current: "", next: "", confirm: "" });
            } catch (err) {
              toast.error(messageOf(err, "Could not change password"));
            } finally {
              setSavingPw(false);
            }
          }}
        >
          <Field label="Current password">
            <TextInput
              type="password"
              autoComplete="current-password"
              value={pw.current}
              onChange={(e) => setPw({ ...pw, current: e.target.value })}
              required
            />
          </Field>
          <Field label="New password">
            <TextInput
              type="password"
              autoComplete="new-password"
              value={pw.next}
              onChange={(e) => setPw({ ...pw, next: e.target.value })}
              required
            />
          </Field>
          <Field label="Type the new password again" error={pwError}>
            <TextInput
              type="password"
              autoComplete="new-password"
              value={pw.confirm}
              onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
              required
            />
          </Field>
          <div className="flex justify-end">
            <Btn
              type="submit"
              busy={savingPw}
              disabled={!pw.current || !pw.next || !pw.confirm || !!pwError}
            >
              <KeyRound style={{ width: 15, height: 15 }} /> Change password
            </Btn>
          </div>
        </form>
      </Card>
    </div>
  );
}

/* ----------------------------- Team access ----------------------------- */

type TeamUser = AuthUser & { active: boolean; createdAt: string; lastLoginAt: string | null };

function TeamTab() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<TeamUser[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "editor" as "admin" | "editor",
  });
  const [busy, setBusy] = useState(false);
  const [resetFor, setResetFor] = useState<TeamUser | null>(null);
  const [newPw, setNewPw] = useState("");
  const [delUser, setDelUser] = useState<TeamUser | null>(null);

  const load = () =>
    http
      .get<TeamUser[]>("/auth/users")
      .then(setUsers)
      .catch((e) => toast.error(`Could not load team: ${messageOf(e)}`));

  useEffect(() => {
    load();
  }, []);

  const patch = async (u: TeamUser, body: Record<string, unknown>, success: string) => {
    try {
      const next = await http.patch<TeamUser>(`/auth/users/${u.id}`, body);
      setUsers((list) => list?.map((x) => (x.id === u.id ? next : x)) ?? null);
      toast.success(success);
      return true;
    } catch (e) {
      toast.error(messageOf(e));
      return false;
    }
  };

  const formError =
    form.password && form.password.length < MIN_PASSWORD
      ? `Use at least ${MIN_PASSWORD} characters.`
      : null;

  return (
    <>
      <Card
        title="People who can sign in"
        subtitle="Editors can change website content and answer messages. Admins can also manage this list."
        action={
          <Btn
            onClick={() => {
              setForm({ name: "", email: "", password: "", role: "editor" });
              setAdding(true);
            }}
          >
            <Plus style={{ width: 15, height: 15 }} /> Add person
          </Btn>
        }
      >
        {!users ? (
          <div className="h-24 animate-pulse rounded-lg bg-muted" />
        ) : (
          <div className="divide-y divide-border">
            {users.map((u) => {
              const isMe = u.id === me?.id;
              return (
                <div key={u.id} className="flex flex-wrap items-center gap-3 py-3.5">
                  <div
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white ${
                      u.active ? "bg-primary" : "bg-text/30"
                    }`}
                  >
                    {u.name[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-semibold text-ink">
                      <span className="truncate">{u.name}</span>
                      {isMe && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-semibold text-text/60">
                          You
                        </span>
                      )}
                      {!u.active && (
                        <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[10.5px] font-semibold text-destructive">
                          Disabled
                        </span>
                      )}
                    </div>
                    <div className="truncate text-xs text-text/55">
                      {u.email} ·{" "}
                      {u.lastLoginAt
                        ? `last signed in ${new Date(u.lastLoginAt).toLocaleDateString()}`
                        : "never signed in"}
                    </div>
                  </div>
                  <Select
                    value={u.role}
                    aria-label={`Role for ${u.name}`}
                    disabled={isMe}
                    onChange={(e) =>
                      patch(
                        u,
                        { role: e.target.value },
                        `${u.name} is now ${e.target.value === "admin" ? "an admin" : "an editor"}`,
                      )
                    }
                    className="!w-auto"
                  >
                    <option value="editor">Editor</option>
                    <option value="admin">Admin</option>
                  </Select>
                  {!isMe && (
                    <div className="flex items-center gap-1">
                      <Btn
                        variant="ghost"
                        onClick={() => {
                          setNewPw("");
                          setResetFor(u);
                        }}
                      >
                        <KeyRound style={{ width: 14, height: 14 }} /> Reset password
                      </Btn>
                      <Btn
                        variant="ghost"
                        onClick={() =>
                          patch(
                            u,
                            { active: !u.active },
                            u.active
                              ? `${u.name} can no longer sign in`
                              : `${u.name} can sign in again`,
                          )
                        }
                      >
                        {u.active ? "Disable" : "Enable"}
                      </Btn>
                      <button
                        type="button"
                        aria-label={`Delete ${u.name}`}
                        onClick={() => setDelUser(u)}
                        className="grid h-9 w-9 place-items-center rounded-lg text-text/50 hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 style={{ width: 15, height: 15 }} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <AdminModal
        open={adding}
        onClose={() => setAdding(false)}
        title="Add a person"
        description="They sign in at /admin with this email and password. Share the password with them privately."
        dirty={!!(form.name || form.email || form.password)}
        footer={
          <>
            <Btn variant="secondary" onClick={() => setAdding(false)}>
              Cancel
            </Btn>
            <Btn
              busy={busy}
              disabled={!form.name.trim() || !form.email.trim() || !form.password || !!formError}
              onClick={async () => {
                setBusy(true);
                try {
                  await http.post("/auth/register", form);
                  toast.success(`${form.name} can now sign in`);
                  setAdding(false);
                  load();
                } catch (e) {
                  toast.error(`Could not add: ${messageOf(e)}`);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Add person
            </Btn>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Full name" required>
            <TextInput
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Email" required>
            <TextInput
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>
          <Field
            label="Temporary password"
            required
            error={formError}
            hint={`At least ${MIN_PASSWORD} characters. They can change it in My account.`}
          >
            <TextInput
              type="text"
              autoComplete="off"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </Field>
          <Field label="Role">
            <Select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as "admin" | "editor" })}
            >
              <option value="editor">Editor — content and messages</option>
              <option value="admin">Admin — everything, including team access</option>
            </Select>
          </Field>
        </div>
      </AdminModal>

      <AdminModal
        open={resetFor !== null}
        onClose={() => setResetFor(null)}
        title={`New password for ${resetFor?.name ?? ""}`}
        description="Their old password stops working immediately. Share the new one with them privately."
        footer={
          <>
            <Btn variant="secondary" onClick={() => setResetFor(null)}>
              Cancel
            </Btn>
            <Btn
              disabled={newPw.length < MIN_PASSWORD}
              onClick={async () => {
                if (
                  resetFor &&
                  (await patch(
                    resetFor,
                    { password: newPw },
                    `Password reset for ${resetFor.name}`,
                  ))
                )
                  setResetFor(null);
              }}
            >
              Set password
            </Btn>
          </>
        }
      >
        <Field label="New password" hint={`At least ${MIN_PASSWORD} characters.`}>
          <TextInput
            type="text"
            autoComplete="off"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
          />
        </Field>
      </AdminModal>

      <ConfirmDialog
        open={delUser !== null}
        onClose={() => setDelUser(null)}
        title={`Remove ${delUser?.name ?? ""}?`}
        message="They will no longer be able to sign in. Tip: use Disable instead if they might come back."
        confirmLabel="Remove"
        onConfirm={async () => {
          if (!delUser) return false;
          try {
            await http.delete(`/auth/users/${delUser.id}`);
            setUsers((l) => l?.filter((x) => x.id !== delUser.id) ?? null);
            toast.success(`${delUser.name} removed`);
            return true;
          } catch (e) {
            toast.error(messageOf(e));
            return false;
          }
        }}
      />
    </>
  );
}
