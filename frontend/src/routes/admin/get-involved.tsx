import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, Pencil, ChevronUp, ChevronDown, HeartHandshake } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Empty, RemoveBtn } from "@/components/admin/AdminCard";
import {
  AdminModal,
  Btn,
  ConfirmDialog,
  Field,
  TextArea,
  TextInput,
} from "@/components/admin/AdminModal";
import { useEditor } from "@/components/admin/useEditor";
import { useHomeContent, type InvolveWay } from "@/lib/admin/context";

export const Route = createFileRoute("/admin/get-involved")({
  component: GetInvolvedAdminPage,
});

type Draft = Omit<InvolveWay, "id">;
const empty = (): Draft => ({ icon: "🙌", title: "", text: "", cta: "" });
const ICONS = ["🙌", "💜", "🤝", "📣", "🎓", "💼", "🌱", "✍️", "🏃", "🎁"];

function GetInvolvedAdminPage() {
  const store = useHomeContent();
  const items = store.content.getInvolved ?? [];
  const ed = useEditor(empty);
  const [del, setDel] = useState<InvolveWay | null>(null);
  const hidden = store.content.homeLayout?.hidden?.includes("newsletter");

  const save = () =>
    ed.save((d, id) => {
      const data = { ...d, title: d.title.trim(), cta: d.cta.trim() || "Learn more" };
      return id ? store.updateInvolve(id, data) : store.addInvolve(data);
    });

  const goesTo = ed.data.title.toLowerCase().includes("donate")
    ? "the Donate page"
    : "the Contact page";

  return (
    <AdminShell
      title="Get involved"
      subtitle="The “Find your way to help” cards on the home page."
      actions={
        <Btn onClick={() => ed.openNew()}>
          <Plus style={{ width: 16, height: 16 }} /> Add option
        </Btn>
      }
    >
      {hidden && (
        <div className="mb-4 rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-ink">
          This section is currently hidden on the home page.{" "}
          <Link to="/admin/home" className="font-semibold text-primary underline">
            Show it in Home page → Page sections
          </Link>
        </div>
      )}
      {items.length === 0 ? (
        <Empty
          icon={HeartHandshake}
          title="No options yet"
          text="Add ways people can help — volunteer, donate, partner, spread the word. With no options, the section is hidden."
          action={
            <Btn onClick={() => ed.openNew()}>
              <Plus style={{ width: 16, height: 16 }} /> Add option
            </Btn>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((w, i) => (
            <div
              key={w.id}
              data-testid="involve-card"
              className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5 soft-shadow"
            >
              <div
                className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary-pale text-2xl"
                aria-hidden
              >
                {w.icon}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-lg font-semibold text-ink">{w.title}</h3>
                <p className="mt-1 text-sm text-text/65">{w.text}</p>
                {w.cta && (
                  <div className="mt-2 inline-flex rounded-full bg-muted px-3 py-1 text-xs font-semibold text-text/70">
                    {w.cta} →
                  </div>
                )}
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="flex gap-0.5">
                  <MoveBtn
                    dir="up"
                    disabled={i === 0}
                    onClick={() => store.move("getInvolved", w.id, -1)}
                  />
                  <MoveBtn
                    dir="down"
                    disabled={i === items.length - 1}
                    onClick={() => store.move("getInvolved", w.id, 1)}
                  />
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      ed.openEdit(w.id, { icon: w.icon, title: w.title, text: w.text, cta: w.cta })
                    }
                    aria-label={`Edit ${w.title}`}
                    title="Edit"
                    className="grid h-9 w-9 place-items-center rounded-lg text-text/60 hover:bg-primary-pale hover:text-primary"
                  >
                    <Pencil style={{ width: 16, height: 16 }} />
                  </button>
                  <RemoveBtn label={`Delete ${w.title}`} onClick={() => setDel(w)} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <AdminModal
        open={ed.open}
        onClose={ed.close}
        dirty={ed.dirty}
        title={ed.isNew ? "Add option" : "Edit option"}
        footer={
          <>
            <Btn variant="secondary" onClick={ed.close}>
              Cancel
            </Btn>
            <Btn onClick={save} busy={ed.saving} disabled={!ed.data.title.trim()}>
              {ed.isNew ? "Add option" : "Save changes"}
            </Btn>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Title" required>
            <TextInput
              value={ed.data.title}
              onChange={(e) => ed.set({ title: e.target.value })}
              placeholder="Volunteer"
            />
          </Field>
          <Field label="Description">
            <TextArea
              rows={3}
              value={ed.data.text}
              onChange={(e) => ed.set({ text: e.target.value })}
              placeholder="Give your time and skills at our events and programmes."
            />
          </Field>
          <Field
            label="Button text"
            hint={`Clicking the card opens ${goesTo}. (Titles containing “donate” open the Donate page.)`}
          >
            <TextInput
              value={ed.data.cta}
              onChange={(e) => ed.set({ cta: e.target.value })}
              placeholder="Become a volunteer"
            />
          </Field>
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-ink">Icon</span>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="radiogroup"
              aria-label="Icon"
            >
              {ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  role="radio"
                  aria-checked={ed.data.icon === ic}
                  onClick={() => ed.set({ icon: ic })}
                  className={`grid h-10 w-10 place-items-center rounded-lg border text-xl transition-colors ${ed.data.icon === ic ? "border-primary bg-primary-pale" : "border-border hover:bg-muted"}`}
                >
                  {ic}
                </button>
              ))}
              <TextInput
                aria-label="Custom icon (any emoji)"
                value={ed.data.icon}
                onChange={(e) => ed.set({ icon: e.target.value })}
                className="!w-16 text-center text-lg"
                maxLength={4}
              />
            </div>
          </div>
        </div>
      </AdminModal>

      <ConfirmDialog
        open={del !== null}
        onClose={() => setDel(null)}
        onConfirm={() => (del ? store.removeInvolve(del.id) : true)}
        title="Delete option?"
        message={<>“{del?.title}” will be removed from the home page. This can't be undone.</>}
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
      aria-label={dir === "up" ? "Move earlier" : "Move later"}
      title={dir === "up" ? "Move earlier" : "Move later"}
      className="grid h-8 w-8 place-items-center rounded-lg text-text/50 transition-colors hover:bg-muted hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent"
    >
      <Icon style={{ width: 16, height: 16 }} />
    </button>
  );
}
