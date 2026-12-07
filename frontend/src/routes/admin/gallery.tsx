import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Plus,
  Pencil,
  ArrowLeft,
  Save,
  ImagePlus,
  Trash2,
  Upload,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Star,
  Images,
  Link2,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Card, Empty, RemoveBtn, useUnsavedWarning } from "@/components/admin/AdminCard";
import { AdminModal, Btn, ConfirmDialog, Field, TextInput } from "@/components/admin/AdminModal";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { toast } from "@/components/admin/Toast";
import { useHomeContent, type GalleryAlbum } from "@/lib/admin/context";
import { uploadImageFile } from "@/lib/admin/upload";
import { slugify } from "@/lib/utils";

export const Route = createFileRoute("/admin/gallery")({
  component: GalleryAdminPage,
});

const PRESET_COLORS = ["#5B2C86", "#D9732B", "#2E7D5B", "#1F7A8C", "#9B5DD5", "#E11D48", "#0891B2"];

type Draft = Omit<GalleryAlbum, "id" | "createdAt" | "updatedAt">;
const empty = (): Draft => ({
  title: "",
  slug: "",
  color: PRESET_COLORS[0],
  cover: "",
  images: [],
});

function GalleryAdminPage() {
  const store = useHomeContent();
  const albums = store.content.galleryAlbums ?? [];
  const [view, setView] = useState<"list" | "editor">("list");
  const [id, setId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(empty);
  const [initial, setInitial] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [del, setDel] = useState<GalleryAlbum | null>(null);
  const [saving, setSaving] = useState(false);
  const [askLeave, setAskLeave] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState("");
  const [uploading, setUploading] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const dirty = view === "editor" && JSON.stringify(draft) !== initial;
  useUnsavedWarning(dirty);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const openNew = () => {
    const d = empty();
    setDraft(d);
    setInitial(JSON.stringify(d));
    setId(null);
    setSlugTouched(false);
    setView("editor");
  };
  const openEdit = (a: GalleryAlbum) => {
    const d: Draft = {
      title: a.title,
      slug: a.slug,
      color: a.color,
      cover: a.cover,
      images: [...(a.images ?? [])],
    };
    setDraft(d);
    setInitial(JSON.stringify(d));
    setId(a.id);
    setSlugTouched(true);
    setView("editor");
  };

  const slugTaken = albums.some(
    (a) => a.slug === (draft.slug || slugify(draft.title)) && a.id !== id,
  );

  const save = async () => {
    const clean: Draft = {
      ...draft,
      title: draft.title.trim(),
      slug: draft.slug || slugify(draft.title),
      // No cover chosen? Use the first photo so the album card isn't blank.
      cover: draft.cover || draft.images[0] || "",
    };
    setSaving(true);
    const ok = id ? await store.updateAlbum(id, clean) : await store.addAlbum(clean);
    setSaving(false);
    if (ok) setView("list");
  };

  /** Upload several files; each photo is appended as soon as it's ready. */
  const uploadMany = async (files: FileList | null) => {
    const list = Array.from(files ?? []);
    if (!list.length) return;
    setUploading((n) => n + list.length);
    let added = 0;
    for (const f of list) {
      try {
        const url = await uploadImageFile(f);
        setDraft((d) => ({ ...d, images: [...d.images, url] }));
        added++;
      } catch (e) {
        toast.error(`${f.name}: ${e instanceof Error ? e.message : "upload failed"}`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (fileRef.current) fileRef.current.value = "";
    if (added)
      toast.success(`${added} photo${added === 1 ? "" : "s"} added — click Save to publish them`);
  };

  const movePhoto = (i: number, dir: -1 | 1) =>
    setDraft((d) => {
      const images = [...d.images];
      const j = i + dir;
      if (j < 0 || j >= images.length) return d;
      [images[i], images[j]] = [images[j], images[i]];
      return { ...d, images };
    });

  if (view === "editor") {
    return (
      <AdminShell
        title={id ? "Edit album" : "New album"}
        subtitle={draft.title || "Untitled album"}
        actions={
          <>
            <Btn variant="secondary" onClick={() => (dirty ? setAskLeave(true) : setView("list"))}>
              <ArrowLeft style={{ width: 16, height: 16 }} /> Back
            </Btn>
            <Btn
              onClick={save}
              busy={saving}
              disabled={!draft.title.trim() || slugTaken || uploading > 0}
            >
              {!saving && <Save style={{ width: 16, height: 16 }} />}{" "}
              {id ? "Save changes" : "Create album"}
            </Btn>
          </>
        }
      >
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card
              title={`Photos (${draft.images.length})`}
              subtitle="Select many photos at once. Large photos are resized automatically. Use the arrows to reorder."
              action={
                <div className="flex flex-wrap gap-2">
                  <Btn onClick={() => fileRef.current?.click()} busy={uploading > 0}>
                    {uploading === 0 && <Upload style={{ width: 15, height: 15 }} />}
                    {uploading > 0 ? `Uploading ${uploading}…` : "Upload photos"}
                  </Btn>
                  <Btn
                    variant="ghost"
                    onClick={() => {
                      setLink("");
                      setLinkOpen(true);
                    }}
                  >
                    <Link2 style={{ width: 15, height: 15 }} /> Add by link
                  </Btn>
                  <input
                    ref={fileRef}
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    data-testid="gallery-file-input"
                    onChange={(e) => uploadMany(e.target.files)}
                  />
                </div>
              }
            >
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  uploadMany(e.dataTransfer.files);
                }}
                className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
              >
                {draft.images.map((g, i) => {
                  const isCover = (draft.cover || draft.images[0]) === g;
                  return (
                    <div
                      key={`${g}-${i}`}
                      className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-muted"
                    >
                      <img
                        src={g}
                        alt={`Photo ${i + 1}`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                      {isCover && (
                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                          <Star style={{ width: 10, height: 10 }} /> Cover
                        </span>
                      )}
                      {/* Always visible on touch screens, on hover elsewhere */}
                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-ink/80 to-transparent p-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                        <div className="flex gap-1">
                          <PhotoBtn
                            label="Move left"
                            disabled={i === 0}
                            onClick={() => movePhoto(i, -1)}
                          >
                            <ChevronLeft style={{ width: 14, height: 14 }} />
                          </PhotoBtn>
                          <PhotoBtn
                            label="Move right"
                            disabled={i === draft.images.length - 1}
                            onClick={() => movePhoto(i, 1)}
                          >
                            <ChevronRight style={{ width: 14, height: 14 }} />
                          </PhotoBtn>
                        </div>
                        <div className="flex gap-1">
                          {!isCover && (
                            <PhotoBtn label="Use as cover" onClick={() => set("cover", g)}>
                              <Star style={{ width: 14, height: 14 }} />
                            </PhotoBtn>
                          )}
                          <PhotoBtn
                            label="Remove photo"
                            danger
                            onClick={() =>
                              setDraft((d) => ({
                                ...d,
                                images: d.images.filter((_, idx) => idx !== i),
                                cover: d.cover === g ? "" : d.cover,
                              }))
                            }
                          >
                            <Trash2 style={{ width: 14, height: 14 }} />
                          </PhotoBtn>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {Array.from({ length: uploading }).map((_, i) => (
                  <div
                    key={`up-${i}`}
                    className="grid aspect-square place-items-center rounded-xl border border-border bg-muted/50"
                  >
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-border bg-muted/30 text-text/50 transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <span className="text-center">
                    <ImagePlus className="mx-auto h-7 w-7" />
                    <span className="mt-1.5 block text-xs font-semibold">
                      Upload or drop photos
                    </span>
                  </span>
                </button>
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <Card title="Album details">
              <div className="space-y-4">
                <Field label="Album name" required>
                  <TextInput
                    value={draft.title}
                    onChange={(e) => {
                      const t = e.target.value;
                      setDraft((d) => ({
                        ...d,
                        title: t,
                        slug: slugTouched ? d.slug : slugify(t),
                      }));
                    }}
                    placeholder="e.g. Sports Day 2025"
                  />
                </Field>
                <Field
                  label="Web address"
                  hint={`/gallery/${draft.slug || "…"}`}
                  error={slugTaken ? "Another album already uses this address." : null}
                >
                  <TextInput
                    value={draft.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set("slug", slugify(e.target.value));
                    }}
                  />
                </Field>
                <Field label="Accent colour">
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => set("color", c)}
                        aria-label={`Colour ${c}`}
                        aria-pressed={draft.color.toLowerCase() === c.toLowerCase()}
                        className={`h-8 w-8 rounded-full border-2 ${draft.color.toLowerCase() === c.toLowerCase() ? "border-ink" : "border-white"}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </Field>
              </div>
            </Card>
            <Card
              title="Cover photo"
              subtitle="Shown on the album card. If empty, the first photo is used."
            >
              <ImagePicker value={draft.cover} onChange={(v) => set("cover", v)} aspect="4 / 3" />
            </Card>
          </div>
        </div>

        <AdminModal
          open={linkOpen}
          onClose={() => setLinkOpen(false)}
          title="Add a photo by link"
          footer={
            <>
              <Btn variant="secondary" onClick={() => setLinkOpen(false)}>
                Cancel
              </Btn>
              <Btn
                disabled={!/^https?:\/\//i.test(link.trim())}
                onClick={() => {
                  set("images", [...draft.images, link.trim()]);
                  setLinkOpen(false);
                }}
              >
                Add photo
              </Btn>
            </>
          }
        >
          <Field label="Image link" hint="Must start with https://">
            <TextInput
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://…"
            />
          </Field>
        </AdminModal>

        <ConfirmDialog
          open={askLeave}
          onClose={() => setAskLeave(false)}
          onConfirm={() => setView("list")}
          title="Leave without saving?"
          message="Your changes to this album — including any newly uploaded photos — haven't been saved."
          confirmLabel="Discard changes"
        />
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="Gallery"
      subtitle="Photo albums shown on the Gallery page."
      actions={
        <Btn onClick={openNew}>
          <Plus style={{ width: 16, height: 16 }} /> New album
        </Btn>
      }
    >
      {albums.length === 0 ? (
        <Empty
          icon={Images}
          title="No albums yet"
          text="Create an album, then upload a batch of photos to it."
          action={
            <Btn onClick={openNew}>
              <Plus style={{ width: 15, height: 15 }} /> Create your first album
            </Btn>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map((a, i) => (
            <div
              key={a.id}
              data-testid="album-card"
              className="group overflow-hidden rounded-2xl border border-border bg-card soft-shadow transition-shadow hover:soft-shadow-lg"
            >
              <button
                type="button"
                onClick={() => openEdit(a)}
                className="relative block aspect-[3/2] w-full overflow-hidden bg-muted"
                style={{ backgroundColor: `${a.color}22` }}
              >
                {(a.cover || a.images?.[0]) && (
                  <img src={a.cover || a.images[0]} alt="" className="h-full w-full object-cover" />
                )}
                <span className="absolute bottom-3 left-3 rounded-full bg-ink/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
                  {a.images?.length ?? 0} photo{a.images?.length === 1 ? "" : "s"}
                </span>
              </button>
              <div className="flex items-center justify-between gap-2 p-4">
                <div className="min-w-0">
                  <h3 className="truncate font-display font-semibold text-ink">{a.title}</h3>
                  <div className="text-xs text-text/45">/gallery/{a.slug}</div>
                </div>
                <div className="flex shrink-0 gap-0.5">
                  <button
                    type="button"
                    disabled={i === 0}
                    onClick={() => store.move("galleryAlbums", a.id, -1)}
                    aria-label="Move earlier"
                    title="Move earlier"
                    className="grid h-9 w-9 place-items-center rounded-lg text-text/50 hover:bg-muted disabled:opacity-30"
                  >
                    <ChevronLeft style={{ width: 16, height: 16 }} />
                  </button>
                  <button
                    type="button"
                    disabled={i === albums.length - 1}
                    onClick={() => store.move("galleryAlbums", a.id, 1)}
                    aria-label="Move later"
                    title="Move later"
                    className="grid h-9 w-9 place-items-center rounded-lg text-text/50 hover:bg-muted disabled:opacity-30"
                  >
                    <ChevronRight style={{ width: 16, height: 16 }} />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(a)}
                    aria-label={`Edit ${a.title}`}
                    title="Edit"
                    className="grid h-9 w-9 place-items-center rounded-lg text-text/60 hover:bg-primary-pale hover:text-primary"
                  >
                    <Pencil style={{ width: 16, height: 16 }} />
                  </button>
                  <RemoveBtn onClick={() => setDel(a)} label={`Delete ${a.title}`} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={del !== null}
        onClose={() => setDel(null)}
        onConfirm={() => (del ? store.removeAlbum(del.id) : false)}
        title="Delete this album?"
        message={`“${del?.title ?? ""}” and its ${del?.images?.length ?? 0} photos will be removed from the website.`}
      />
    </AdminShell>
  );
}

function PhotoBtn({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`grid h-7 w-7 place-items-center rounded-md bg-white/90 transition-colors disabled:opacity-30 ${
        danger ? "text-destructive hover:bg-white" : "text-ink hover:bg-white"
      }`}
    >
      {children}
    </button>
  );
}
