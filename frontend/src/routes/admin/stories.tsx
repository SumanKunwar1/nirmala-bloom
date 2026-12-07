import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Pencil, Newspaper, ExternalLink } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Empty, PublishBadge, RemoveBtn, SearchBox, Segmented } from "@/components/admin/AdminCard";
import {
  AdminModal,
  Btn,
  ConfirmDialog,
  Field,
  Switch,
  TextInput,
  TextArea,
} from "@/components/admin/AdminModal";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { useEditor } from "@/components/admin/useEditor";
import { useHomeContent, type Story } from "@/lib/admin/context";
import { htmlToText } from "@/lib/sanitize";
import { slugify } from "@/lib/utils";

export const Route = createFileRoute("/admin/stories")({
  component: StoriesAdminPage,
});

const DEFAULT_CATEGORIES = ["News", "Events", "Stories", "Press"];

type Draft = Omit<Story, "id" | "createdAt" | "updatedAt">;

const today = () =>
  new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

const empty = (): Draft => ({
  title: "",
  slug: "",
  category: DEFAULT_CATEGORIES[0],
  date: today(),
  excerpt: "",
  readTime: "",
  image: "",
  body: "",
  published: false,
});

/** "December 8, 2025" ⇄ "2025-12-08" for the date picker. */
function toIso(display: string) {
  const t = Date.parse(display);
  if (Number.isNaN(t)) return "";
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function fromIso(iso: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function readTimeOf(html: string) {
  const words = htmlToText(html).split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min`;
}

type Filter = "all" | "live" | "draft";

function StoriesAdminPage() {
  const store = useHomeContent();
  const stories = useMemo(() => store.content.stories ?? [], [store.content.stories]);
  const ed = useEditor(empty);
  const [slugTouched, setSlugTouched] = useState(false);
  const [del, setDel] = useState<Story | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [toggling, setToggling] = useState<string | null>(null);

  const categories = useMemo(
    () =>
      Array.from(
        new Set([...DEFAULT_CATEGORIES, ...stories.map((s) => s.category).filter(Boolean)]),
      ),
    [stories],
  );

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return stories.filter((s) => {
      if (filter === "live" && !s.published) return false;
      if (filter === "draft" && s.published) return false;
      return !needle || `${s.title} ${s.excerpt} ${s.category}`.toLowerCase().includes(needle);
    });
  }, [stories, q, filter]);

  const slugTaken = stories.some((s) => s.slug === ed.data.slug && s.id !== ed.id);

  const openNew = () => {
    setSlugTouched(false);
    ed.openNew();
  };
  const openEdit = (s: Story) => {
    setSlugTouched(true);
    ed.openEdit(s.id, s);
  };

  const save = (publish?: boolean) =>
    ed.save((d, id) => {
      const data: Draft = {
        ...d,
        title: d.title.trim(),
        slug: d.slug || slugify(d.title),
        excerpt: d.excerpt.trim() || htmlToText(d.body).slice(0, 180),
        readTime: d.readTime.trim() || readTimeOf(d.body),
        published: publish ?? d.published,
      };
      return id ? store.updateStory(id, data) : store.addStory(data);
    });

  const live = stories.filter((s) => s.published).length;

  return (
    <AdminShell
      title="News & stories"
      subtitle="Write updates, event reports and stories from the field."
      actions={
        <Btn onClick={openNew}>
          <Plus style={{ width: 16, height: 16 }} /> Write a story
        </Btn>
      }
    >
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBox
          value={q}
          onChange={setQ}
          placeholder="Search stories…"
          className="sm:max-w-xs sm:flex-1"
        />
        <Segmented
          label="Filter stories"
          value={filter}
          onChange={setFilter}
          options={[
            { key: "all", label: "All", count: stories.length },
            { key: "live", label: "Live", count: live },
            { key: "draft", label: "Drafts", count: stories.length - live },
          ]}
        />
      </div>

      {stories.length === 0 ? (
        <Empty
          icon={Newspaper}
          title="No stories yet"
          text="Stories appear on the News page and the three newest show on the home page."
          action={
            <Btn onClick={openNew}>
              <Plus style={{ width: 15, height: 15 }} /> Write your first story
            </Btn>
          }
        />
      ) : visible.length === 0 ? (
        <Empty text="No stories match your search." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((s) => (
            <div
              key={s.id}
              data-testid="story-card"
              className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card soft-shadow transition-shadow hover:soft-shadow-lg"
            >
              <button
                type="button"
                onClick={() => openEdit(s)}
                className="relative block aspect-[16/9] overflow-hidden bg-muted text-left"
              >
                {s.image ? (
                  <img
                    src={s.image}
                    alt=""
                    className="h-full w-full object-cover transition-transform group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="grid h-full place-items-center text-text/30">
                    <Newspaper className="h-8 w-8" />
                  </div>
                )}
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-primary backdrop-blur">
                  {s.category}
                </span>
                <span className="absolute right-3 top-3">
                  <PublishBadge published={s.published} />
                </span>
              </button>
              <div className="flex flex-1 flex-col p-4">
                <div className="text-xs text-text/50">
                  {[s.date, s.readTime].filter(Boolean).join(" · ")}
                </div>
                <h3 className="mt-1 font-display text-base font-semibold leading-snug text-ink">
                  {s.title}
                </h3>
                <p className="mt-1 line-clamp-2 flex-1 text-sm text-text/65">{s.excerpt}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                  <Switch
                    checked={s.published}
                    disabled={toggling === s.id}
                    onChange={async (v) => {
                      setToggling(s.id);
                      await store.setPublished("stories", s.id, v);
                      setToggling(null);
                    }}
                    label={s.published ? "Live" : "Draft"}
                  />
                  <div className="ml-auto flex items-center gap-0.5">
                    {s.published && (
                      <a
                        href={`/news/${s.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`View “${s.title}” on the website`}
                        title="View on website"
                        className="grid h-9 w-9 place-items-center rounded-lg text-text/50 hover:bg-muted hover:text-ink"
                      >
                        <ExternalLink style={{ width: 15, height: 15 }} />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(s)}
                      aria-label={`Edit “${s.title}”`}
                      title="Edit"
                      className="grid h-9 w-9 place-items-center rounded-lg text-text/60 hover:bg-primary-pale hover:text-primary"
                    >
                      <Pencil style={{ width: 15, height: 15 }} />
                    </button>
                    <RemoveBtn onClick={() => setDel(s)} label={`Delete “${s.title}”`} />
                  </div>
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
        title={ed.isNew ? "Write a story" : "Edit story"}
        description={
          ed.data.published
            ? "This story is live on the website."
            : "Drafts are only visible here until you publish them."
        }
        maxWidth="max-w-3xl"
        footer={
          <>
            <Btn variant="secondary" onClick={ed.close} className="mr-auto">
              Cancel
            </Btn>
            {ed.data.published ? (
              <>
                <Btn
                  variant="secondary"
                  disabled={ed.saving || !ed.data.title.trim() || slugTaken}
                  onClick={() => save(false)}
                >
                  Unpublish
                </Btn>
                <Btn
                  busy={ed.saving}
                  disabled={!ed.data.title.trim() || slugTaken}
                  onClick={() => save()}
                >
                  Save changes
                </Btn>
              </>
            ) : (
              <>
                <Btn
                  variant="secondary"
                  disabled={ed.saving || !ed.data.title.trim() || slugTaken}
                  onClick={() => save(false)}
                >
                  Save draft
                </Btn>
                <Btn
                  busy={ed.saving}
                  disabled={!ed.data.title.trim() || slugTaken}
                  onClick={() => save(true)}
                >
                  Publish
                </Btn>
              </>
            )}
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Title" required>
            <TextInput
              value={ed.data.title}
              onChange={(e) => {
                const title = e.target.value;
                ed.set(slugTouched ? { title } : { title, slug: slugify(title) });
              }}
              placeholder="e.g. 40 children join our first inclusive sports camp"
            />
          </Field>
          <Field label="Cover image">
            <ImagePicker
              value={ed.data.image}
              onChange={(v) => ed.set({ image: v })}
              aspect="16 / 9"
            />
          </Field>
          <Field label="Story">
            <RichTextEditor
              value={ed.data.body}
              onChange={(v) => ed.set({ body: v })}
              minHeight={260}
              placeholder="Write the full story here…"
            />
          </Field>
          <Field
            label="Short summary"
            hint="Shown on story cards. Leave empty to use the first lines of the story."
          >
            <TextArea
              rows={2}
              value={ed.data.excerpt}
              onChange={(e) => ed.set({ excerpt: e.target.value })}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Category" hint="Pick one or type a new one.">
              <TextInput
                list="story-categories"
                value={ed.data.category}
                onChange={(e) => ed.set({ category: e.target.value })}
              />
            </Field>
            <Field label="Date">
              <TextInput
                type="date"
                value={toIso(ed.data.date)}
                onChange={(e) => ed.set({ date: fromIso(e.target.value) })}
              />
            </Field>
            <Field label="Reading time" hint="Leave empty to calculate it.">
              <TextInput
                value={ed.data.readTime}
                onChange={(e) => ed.set({ readTime: e.target.value })}
                placeholder={readTimeOf(ed.data.body)}
              />
            </Field>
          </div>
          <datalist id="story-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <Field
            label="Web address"
            error={
              slugTaken ? "Another story already uses this address — change it slightly." : null
            }
            hint={`nirmalafoundation.org.np/news/${ed.data.slug || slugify(ed.data.title) || "…"}`}
          >
            <TextInput
              value={ed.data.slug}
              onChange={(e) => {
                setSlugTouched(true);
                ed.set({ slug: slugify(e.target.value) });
              }}
            />
          </Field>
        </div>
      </AdminModal>

      <ConfirmDialog
        open={del !== null}
        onClose={() => setDel(null)}
        onConfirm={() => (del ? store.removeStory(del.id) : false)}
        title="Delete this story?"
        message={
          <>
            “{del?.title}” will be permanently removed. If you only want to hide it, switch it to{" "}
            <strong>Draft</strong> instead.
          </>
        }
      />
    </AdminShell>
  );
}
