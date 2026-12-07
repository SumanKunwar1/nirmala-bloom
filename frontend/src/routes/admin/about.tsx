import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  FileText,
  Users,
  Milestone as MilestoneIcon,
  Plus,
  Pencil,
  ChevronUp,
  ChevronDown,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Card, Empty, RemoveBtn, SaveBar, TabBar, useDraft } from "@/components/admin/AdminCard";
import {
  AdminModal,
  Btn,
  ConfirmDialog,
  Field,
  TextInput,
  TextArea,
} from "@/components/admin/AdminModal";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { useEditor } from "@/components/admin/useEditor";
import {
  useHomeContent,
  type AboutContent,
  type TeamMember,
  type Milestone,
} from "@/lib/admin/context";

export const Route = createFileRoute("/admin/about")({
  component: AboutAdminPage,
});

type Tab = "content" | "team" | "milestones";
type TeamDraft = Omit<TeamMember, "id" | "createdAt" | "updatedAt">;
type MilestoneDraft = Omit<Milestone, "id" | "createdAt" | "updatedAt">;

const emptyMember = (): TeamDraft => ({ name: "", role: "", bio: "", photo: "" });
const emptyMilestone = (): MilestoneDraft => ({ year: "", title: "", desc: "" });

function AboutAdminPage() {
  const store = useHomeContent();
  const team = store.content.team ?? [];
  const milestones = store.content.milestones ?? [];
  const [tab, setTab] = useState<Tab>("content");

  const page = useDraft<AboutContent>(store.content.about);
  const about = page.draft;
  const [savingPage, setSavingPage] = useState(false);

  const member = useEditor(emptyMember);
  const ms = useEditor(emptyMilestone);
  const [teamDel, setTeamDel] = useState<TeamMember | null>(null);
  const [msDel, setMsDel] = useState<Milestone | null>(null);

  const savePage = async () => {
    setSavingPage(true);
    const ok = await store.saveSection("about", {
      ...about,
      founderHonours: about.founderHonours.map((h) => h.trim()).filter(Boolean),
    });
    setSavingPage(false);
    if (ok) page.markSaved();
  };

  return (
    <AdminShell
      title="About page"
      subtitle="Your story, founder, team and milestones."
      actions={
        tab === "team" ? (
          <Btn onClick={() => member.openNew()}>
            <Plus style={{ width: 16, height: 16 }} /> Add team member
          </Btn>
        ) : tab === "milestones" ? (
          <Btn onClick={() => ms.openNew()}>
            <Plus style={{ width: 16, height: 16 }} /> Add milestone
          </Btn>
        ) : undefined
      }
    >
      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { key: "content", label: "Page text", icon: FileText },
          { key: "team", label: "Team", icon: Users, count: team.length },
          { key: "milestones", label: "Milestones", icon: MilestoneIcon, count: milestones.length },
        ]}
      />

      {tab === "content" && (
        <div className="space-y-6">
          <Card title="Top of the page">
            <div className="space-y-4">
              <Field label="Headline">
                <TextInput
                  value={about.heroTitle}
                  onChange={(e) => page.set({ heroTitle: e.target.value })}
                />
              </Field>
              <Field label="Intro sentence">
                <TextArea
                  rows={2}
                  value={about.heroSubtitle}
                  onChange={(e) => page.set({ heroSubtitle: e.target.value })}
                />
              </Field>
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Card
                title="Founder story"
                subtitle="Also used in the founder section of the home page."
              >
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Founder name">
                      <TextInput
                        value={about.founderName}
                        onChange={(e) => page.set({ founderName: e.target.value })}
                      />
                    </Field>
                    <Field label="Role / title">
                      <TextInput
                        value={about.founderRole}
                        onChange={(e) => page.set({ founderRole: e.target.value })}
                      />
                    </Field>
                  </div>
                  <Field label="Story">
                    <RichTextEditor
                      value={about.founderStory}
                      onChange={(v) => page.set({ founderStory: v })}
                      minHeight={220}
                      placeholder="Tell the founder's story…"
                    />
                  </Field>
                </div>
              </Card>

              <Card
                title="Mission, vision & values"
                subtitle="Short statements — one or two sentences each."
              >
                <div className="space-y-4">
                  <Field label="Mission">
                    <TextArea
                      rows={2}
                      value={about.mission}
                      onChange={(e) => page.set({ mission: e.target.value })}
                    />
                  </Field>
                  <Field label="Vision">
                    <TextArea
                      rows={2}
                      value={about.vision}
                      onChange={(e) => page.set({ vision: e.target.value })}
                    />
                  </Field>
                  <Field label="Values">
                    <TextArea
                      rows={2}
                      value={about.values}
                      onChange={(e) => page.set({ values: e.target.value })}
                    />
                  </Field>
                </div>
              </Card>
            </div>

            <div className="space-y-6">
              <Card title="Founder photo">
                <ImagePicker
                  value={about.founderImage}
                  onChange={(v) => page.set({ founderImage: v })}
                  aspect="4 / 5"
                />
              </Card>

              <Card
                title="Honours & achievements"
                action={
                  <Btn
                    variant="soft"
                    onClick={() => page.set({ founderHonours: [...about.founderHonours, ""] })}
                  >
                    <Plus style={{ width: 15, height: 15 }} /> Add
                  </Btn>
                }
              >
                {about.founderHonours.length === 0 ? (
                  <Empty text="No honours listed yet." />
                ) : (
                  <div className="space-y-2">
                    {about.founderHonours.map((h, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <TextInput
                          value={h}
                          aria-label={`Honour ${i + 1}`}
                          placeholder="e.g. UN Women Nepal honoree"
                          onChange={(e) =>
                            page.set({
                              founderHonours: about.founderHonours.map((x, idx) =>
                                idx === i ? e.target.value : x,
                              ),
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            page.set({
                              founderHonours: about.founderHonours.filter((_, idx) => idx !== i),
                            })
                          }
                          aria-label="Remove honour"
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-text/50 hover:bg-destructive/10 hover:text-destructive"
                        >
                          <X style={{ width: 16, height: 16 }} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>

          <SaveBar
            dirty={page.dirty}
            saving={savingPage}
            onSave={savePage}
            onDiscard={page.reset}
          />
        </div>
      )}

      {tab === "team" &&
        (team.length === 0 ? (
          <Empty
            icon={Users}
            title="No team members yet"
            text="Add the people behind the foundation — they appear on the About page."
            action={
              <Btn onClick={() => member.openNew()}>
                <Plus style={{ width: 15, height: 15 }} /> Add team member
              </Btn>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((m, i) => (
              <div
                key={m.id}
                className="flex flex-col rounded-2xl border border-border bg-card p-4 soft-shadow"
              >
                <div className="flex items-center gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-muted">
                    {m.photo && (
                      <img src={m.photo} alt={m.name} className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-display font-semibold text-ink">{m.name}</div>
                    <div className="truncate text-sm text-accent">{m.role}</div>
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 flex-1 text-sm text-text/65">{m.bio}</p>
                <div className="mt-3 flex items-center gap-1 border-t border-border pt-3">
                  <Btn
                    variant="ghost"
                    className="!px-3 !py-1.5 text-primary"
                    onClick={() => member.openEdit(m.id, m)}
                  >
                    <Pencil style={{ width: 14, height: 14 }} /> Edit
                  </Btn>
                  <RemoveBtn onClick={() => setTeamDel(m)} label={`Delete ${m.name}`} />
                  <div className="ml-auto flex gap-0.5">
                    <MoveBtn
                      dir="up"
                      disabled={i === 0}
                      onClick={() => store.move("team", m.id, -1)}
                    />
                    <MoveBtn
                      dir="down"
                      disabled={i === team.length - 1}
                      onClick={() => store.move("team", m.id, 1)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}

      {tab === "milestones" &&
        (milestones.length === 0 ? (
          <Empty
            icon={MilestoneIcon}
            title="No milestones yet"
            text="Key moments in the foundation's history, shown as a timeline."
            action={
              <Btn onClick={() => ms.openNew()}>
                <Plus style={{ width: 15, height: 15 }} /> Add milestone
              </Btn>
            }
          />
        ) : (
          <div className="space-y-3">
            {milestones.map((m, i) => (
              <div
                key={m.id}
                className="flex items-start gap-4 rounded-2xl border border-border bg-card p-4 soft-shadow"
              >
                <div className="flex flex-col gap-0.5 pt-0.5">
                  <MoveBtn
                    dir="up"
                    disabled={i === 0}
                    onClick={() => store.move("milestones", m.id, -1)}
                  />
                  <MoveBtn
                    dir="down"
                    disabled={i === milestones.length - 1}
                    onClick={() => store.move("milestones", m.id, 1)}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-mono-stat text-sm font-semibold text-accent">{m.year}</div>
                  <div className="font-display font-semibold text-ink">{m.title}</div>
                  <div className="mt-0.5 text-sm text-text/65">{m.desc}</div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => ms.openEdit(m.id, m)}
                    aria-label={`Edit ${m.title}`}
                    className="grid h-9 w-9 place-items-center rounded-lg text-text/60 hover:bg-primary-pale hover:text-primary"
                  >
                    <Pencil style={{ width: 16, height: 16 }} />
                  </button>
                  <RemoveBtn onClick={() => setMsDel(m)} label={`Delete ${m.title}`} />
                </div>
              </div>
            ))}
          </div>
        ))}

      {/* Team modal */}
      <AdminModal
        open={member.open}
        onClose={member.close}
        dirty={member.dirty}
        title={member.isNew ? "Add team member" : "Edit team member"}
        footer={
          <>
            <Btn variant="secondary" onClick={member.close}>
              Cancel
            </Btn>
            <Btn
              busy={member.saving}
              disabled={!member.data.name.trim()}
              onClick={() =>
                member.save((d, id) => (id ? store.updateTeam(id, d) : store.addTeam(d)))
              }
            >
              {member.isNew ? "Add member" : "Save changes"}
            </Btn>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Name" required>
            <TextInput
              value={member.data.name}
              onChange={(e) => member.set({ name: e.target.value })}
            />
          </Field>
          <Field label="Role">
            <TextInput
              value={member.data.role}
              onChange={(e) => member.set({ role: e.target.value })}
              placeholder="e.g. Programme Coordinator"
            />
          </Field>
          <Field label="Short bio">
            <TextArea
              rows={3}
              value={member.data.bio}
              onChange={(e) => member.set({ bio: e.target.value })}
            />
          </Field>
          <Field label="Photo">
            <ImagePicker
              value={member.data.photo}
              onChange={(v) => member.set({ photo: v })}
              aspect="1 / 1"
            />
          </Field>
        </div>
      </AdminModal>

      {/* Milestone modal */}
      <AdminModal
        open={ms.open}
        onClose={ms.close}
        dirty={ms.dirty}
        title={ms.isNew ? "Add milestone" : "Edit milestone"}
        footer={
          <>
            <Btn variant="secondary" onClick={ms.close}>
              Cancel
            </Btn>
            <Btn
              busy={ms.saving}
              disabled={!ms.data.title.trim()}
              onClick={() =>
                ms.save((d, id) => (id ? store.updateMilestone(id, d) : store.addMilestone(d)))
              }
            >
              {ms.isNew ? "Add milestone" : "Save changes"}
            </Btn>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Year or date" hint='e.g. "2024" or "Jan 2024"'>
            <TextInput value={ms.data.year} onChange={(e) => ms.set({ year: e.target.value })} />
          </Field>
          <Field label="Title" required>
            <TextInput value={ms.data.title} onChange={(e) => ms.set({ title: e.target.value })} />
          </Field>
          <Field label="Description">
            <TextArea
              rows={3}
              value={ms.data.desc}
              onChange={(e) => ms.set({ desc: e.target.value })}
            />
          </Field>
        </div>
      </AdminModal>

      <ConfirmDialog
        open={teamDel !== null}
        onClose={() => setTeamDel(null)}
        onConfirm={() => (teamDel ? store.removeTeam(teamDel.id) : false)}
        title={`Delete ${teamDel?.name ?? "member"}?`}
        message="They will be removed from the About page. This can't be undone."
      />
      <ConfirmDialog
        open={msDel !== null}
        onClose={() => setMsDel(null)}
        onConfirm={() => (msDel ? store.removeMilestone(msDel.id) : false)}
        title="Delete milestone?"
        message={`“${msDel?.title ?? ""}” will be removed from the timeline. This can't be undone.`}
      />
    </AdminShell>
  );
}

function MoveBtn({
  dir,
  disabled,
  onClick,
}: {
  dir: "up" | "down";
  disabled: boolean;
  onClick: () => void;
}) {
  const Icon = dir === "up" ? ChevronUp : ChevronDown;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`Move ${dir}`}
      title={`Move ${dir}`}
      className="grid h-8 w-8 place-items-center rounded-lg text-text/50 transition-colors hover:bg-muted hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent"
    >
      <Icon style={{ width: 16, height: 16 }} />
    </button>
  );
}
