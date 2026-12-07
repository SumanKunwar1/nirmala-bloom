import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Plus,
  Pencil,
  FileText,
  ExternalLink,
  AlertCircle,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Empty, RemoveBtn, Segmented } from "@/components/admin/AdminCard";
import {
  AdminModal,
  Btn,
  ConfirmDialog,
  Field,
  Select,
  TextArea,
  TextInput,
} from "@/components/admin/AdminModal";
import { useEditor } from "@/components/admin/useEditor";
import { useHomeContent, type Resource } from "@/lib/admin/context";

export const Route = createFileRoute("/admin/resources")({
  component: ResourcesAdminPage,
});

/** Must match the filter tabs on the public Resources page. */
const CATEGORIES = ["Annual Reports", "Research", "Policy Briefs", "Guides"];
const CAT_COLOR: Record<string, string> = {
  "Annual Reports": "#5B2C86",
  Research: "#D9732B",
  "Policy Briefs": "#2D7A4F",
  Guides: "#0891B2",
};

type Draft = Omit<Resource, "id">;
const empty = (): Draft => ({
  title: "",
  category: CATEGORIES[0],
  year: String(new Date().getFullYear()),
  desc: "",
  url: "",
});

const hasLink = (url: string) => Boolean(url && url !== "#");
const isUrl = (v: string) => !v || v === "#" || /^https?:\/\/\S+\.\S+/i.test(v.trim());

function ResourcesAdminPage() {
  const store = useHomeContent();
  const resources = useMemo(() => store.content.resources ?? [], [store.content.resources]);
  const ed = useEditor(empty);
  const [del, setDel] = useState<Resource | null>(null);
  const [cat, setCat] = useState<string>("All");

  const shown = useMemo(
    () => (cat === "All" ? resources : resources.filter((r) => r.category === cat)),
    [resources, cat],
  );
  const missingLinks = resources.filter((r) => !hasLink(r.url)).length;

  const urlError = isUrl(ed.data.url) ? null : "Enter a full web address starting with https://";
  const canSave = ed.data.title.trim().length > 0 && !urlError;

  const save = () =>
    ed.save((d, id) => {
      const data = { ...d, title: d.title.trim(), url: d.url.trim() };
      return id ? store.updateResource(id, data) : store.addResource(data);
    });

  return (
    <AdminShell
      title="Resources"
      subtitle="Reports, research, policy briefs and guides on the Resources page."
      actions={
        <Btn onClick={() => ed.openNew()}>
          <Plus style={{ width: 16, height: 16 }} /> Add resource
        </Btn>
      }
    >
      {missingLinks > 0 && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-ink">
          <AlertCircle className="mt-0.5 shrink-0 text-accent" style={{ width: 16, height: 16 }} />
          <span>
            {missingLinks} resource{missingLinks === 1 ? " has" : "s have"} no download link yet —
            visitors will see “Coming soon”.
          </span>
        </div>
      )}
      {resources.length > 0 && (
        <div className="mb-4 overflow-x-auto">
          <Segmented
            value={cat}
            onChange={setCat}
            label="Filter by category"
            options={["All", ...CATEGORIES].map((c) => ({
              key: c,
              label: c,
              count:
                c === "All" ? resources.length : resources.filter((r) => r.category === c).length,
            }))}
          />
        </div>
      )}
      {resources.length === 0 ? (
        <Empty
          icon={FileText}
          title="No resources yet"
          text="Add a report or guide with a link to the PDF (e.g. a Google Drive or Dropbox share link)."
          action={
            <Btn onClick={() => ed.openNew()}>
              <Plus style={{ width: 16, height: 16 }} /> Add resource
            </Btn>
          }
        />
      ) : shown.length === 0 ? (
        <Empty text="Nothing in this category yet." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {shown.map((r) => {
            const color = CAT_COLOR[r.category] ?? "#5B2C86";
            const i = resources.findIndex((x) => x.id === r.id);
            return (
              <div
                key={r.id}
                data-testid="resource-card"
                className="flex gap-4 rounded-2xl border border-border bg-card p-5 soft-shadow"
              >
                <div
                  className="grid h-16 w-12 shrink-0 place-items-center rounded-xl text-white"
                  style={{ background: `linear-gradient(135deg, ${color}, ${color}AA)` }}
                >
                  <FileText style={{ width: 20, height: 20 }} />
                </div>
                <div className="min-w-0 flex-1">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color }}
                  >
                    {r.category} · {r.year}
                  </span>
                  <h3 className="font-display text-base font-semibold text-ink">{r.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-text/65">{r.desc}</p>
                  {hasLink(r.url) ? (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
                    >
                      <ExternalLink style={{ width: 12, height: 12 }} /> Test link
                    </a>
                  ) : (
                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                      <AlertCircle style={{ width: 12, height: 12 }} /> No link yet
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      ed.openEdit(r.id, {
                        title: r.title,
                        category: r.category,
                        year: r.year,
                        desc: r.desc,
                        url: r.url === "#" ? "" : r.url,
                      })
                    }
                    aria-label={`Edit ${r.title}`}
                    title="Edit"
                    className="grid h-9 w-9 place-items-center rounded-lg text-text/60 hover:bg-primary-pale hover:text-primary"
                  >
                    <Pencil style={{ width: 16, height: 16 }} />
                  </button>
                  {cat === "All" && (
                    <>
                      <MoveBtn
                        dir="up"
                        disabled={i === 0}
                        onClick={() => store.move("resources", r.id, -1)}
                      />
                      <MoveBtn
                        dir="down"
                        disabled={i === resources.length - 1}
                        onClick={() => store.move("resources", r.id, 1)}
                      />
                    </>
                  )}
                  <RemoveBtn label={`Delete ${r.title}`} onClick={() => setDel(r)} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AdminModal
        open={ed.open}
        onClose={ed.close}
        dirty={ed.dirty}
        title={ed.isNew ? "Add resource" : "Edit resource"}
        footer={
          <>
            <Btn variant="secondary" onClick={ed.close}>
              Cancel
            </Btn>
            <Btn onClick={save} busy={ed.saving} disabled={!canSave}>
              {ed.isNew ? "Add resource" : "Save changes"}
            </Btn>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Title" required>
            <TextInput
              value={ed.data.title}
              onChange={(e) => ed.set({ title: e.target.value })}
              placeholder="Annual Report 2025"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category">
              <Select
                value={ed.data.category}
                onChange={(e) => ed.set({ category: e.target.value })}
              >
                {[...new Set([...CATEGORIES, ed.data.category])].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label="Year">
              <TextInput
                inputMode="numeric"
                value={ed.data.year}
                onChange={(e) => ed.set({ year: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Short description">
            <TextArea
              rows={3}
              value={ed.data.desc}
              onChange={(e) => ed.set({ desc: e.target.value })}
              placeholder="One or two sentences about what's inside."
            />
          </Field>
          <Field
            label="Download link"
            error={urlError}
            hint="Upload the PDF to Google Drive, Dropbox or your website, set it to “anyone with the link”, and paste the link here. Leave empty to show “Coming soon”."
          >
            <TextInput
              type="url"
              value={ed.data.url}
              onChange={(e) => ed.set({ url: e.target.value })}
              placeholder="https://…"
            />
          </Field>
        </div>
      </AdminModal>

      <ConfirmDialog
        open={del !== null}
        onClose={() => setDel(null)}
        onConfirm={() => (del ? store.removeResource(del.id) : true)}
        title="Delete resource?"
        message={<>“{del?.title}” will be removed from the website. This can't be undone.</>}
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
