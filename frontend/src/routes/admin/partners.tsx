import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Pencil, Star, ExternalLink, Handshake, ChevronUp, ChevronDown } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Empty, RemoveBtn, SearchBox } from "@/components/admin/AdminCard";
import {
  AdminModal,
  Btn,
  ConfirmDialog,
  Field,
  Select,
  Switch,
  TextInput,
} from "@/components/admin/AdminModal";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { useEditor } from "@/components/admin/useEditor";
import { useHomeContent, type PartnerItem } from "@/lib/admin/context";
import { htmlToText } from "@/lib/sanitize";

export const Route = createFileRoute("/admin/partners")({
  component: PartnersAdminPage,
});

const REGIONS = ["International", "National"];
const TYPES = ["Strategic", "Programme", "Corporate", "Community", "Media"];

type Draft = Omit<PartnerItem, "id"> & { areasText: string };
const empty = (): Draft => ({
  name: "",
  tagline: "",
  desc: "",
  region: REGIONS[0],
  type: TYPES[0],
  since: String(new Date().getFullYear()),
  areas: [],
  areasText: "",
  url: "",
  color: "#5B2C86",
  logo: "",
  featured: false,
});

const isUrl = (v: string) => !v || v === "#" || /^https?:\/\/\S+\.\S+/i.test(v.trim());

function PartnersAdminPage() {
  const store = useHomeContent();
  const partners = useMemo(() => store.content.partners ?? [], [store.content.partners]);
  const ed = useEditor(empty);
  const [del, setDel] = useState<PartnerItem | null>(null);
  const [q, setQ] = useState("");

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s
      ? partners.filter((p) =>
          `${p.name} ${p.tagline} ${p.type} ${p.region}`.toLowerCase().includes(s),
        )
      : partners;
  }, [partners, q]);

  const urlError = isUrl(ed.data.url) ? null : "Enter a full web address starting with https://";
  const canSave = ed.data.name.trim().length > 0 && !urlError;

  const save = () =>
    ed.save((d, id) => {
      const { areasText, ...rest } = d;
      const data: Omit<PartnerItem, "id"> = {
        ...rest,
        name: rest.name.trim(),
        url: rest.url.trim(),
        areas: areasText
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
      };
      return id ? store.updatePartner(id, data) : store.addPartner(data);
    });

  const openEdit = (p: PartnerItem) => {
    const { id, ...rest } = p;
    ed.openEdit(id, {
      ...rest,
      areas: [...(rest.areas ?? [])],
      areasText: (rest.areas ?? []).join(", "),
    });
  };

  return (
    <AdminShell
      title="Partners"
      subtitle="Organisations and supporters shown on the Partners page."
      actions={
        <Btn onClick={() => ed.openNew()}>
          <Plus style={{ width: 16, height: 16 }} /> Add partner
        </Btn>
      }
    >
      {partners.length > 3 && (
        <div className="mb-4 max-w-sm">
          <SearchBox value={q} onChange={setQ} placeholder="Search partners…" />
        </div>
      )}
      {partners.length === 0 ? (
        <Empty
          icon={Handshake}
          title="No partners yet"
          text="Add the organisations you work with. They appear on the public Partners page."
          action={
            <Btn onClick={() => ed.openNew()}>
              <Plus style={{ width: 16, height: 16 }} /> Add partner
            </Btn>
          }
        />
      ) : shown.length === 0 ? (
        <Empty text={`No partners match "${q}".`} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => {
            const i = partners.findIndex((x) => x.id === p.id);
            return (
              <div
                key={p.id}
                data-testid="partner-card"
                className="flex flex-col rounded-2xl border border-border bg-card p-5 soft-shadow"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl text-white"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.logo ? (
                      <img src={p.logo} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-sm font-bold">{p.name.slice(0, 2).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate font-display font-semibold text-ink">{p.name}</h3>
                      {p.featured && (
                        <Star
                          aria-label="Featured"
                          style={{ width: 14, height: 14 }}
                          className="shrink-0 fill-accent text-accent"
                        />
                      )}
                    </div>
                    <div className="truncate text-xs text-text/55">{p.tagline}</div>
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 flex-1 text-sm text-text/65">
                  {htmlToText(p.desc)}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge>{p.region}</Badge>
                  <Badge>{p.type}</Badge>
                  {p.since && <Badge>Since {p.since}</Badge>}
                </div>
                <div className="mt-3 flex items-center gap-1 border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-primary hover:bg-primary-pale"
                  >
                    <Pencil style={{ width: 14, height: 14 }} /> Edit
                  </button>
                  {p.url && p.url !== "#" && (
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${p.name} website`}
                      title="Open website"
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-text/50 hover:text-teal"
                    >
                      <ExternalLink style={{ width: 14, height: 14 }} />
                    </a>
                  )}
                  <div className="ml-auto flex items-center gap-0.5">
                    {!q && (
                      <>
                        <MoveBtn
                          dir="up"
                          disabled={i === 0}
                          onClick={() => store.move("partners", p.id, -1)}
                        />
                        <MoveBtn
                          dir="down"
                          disabled={i === partners.length - 1}
                          onClick={() => store.move("partners", p.id, 1)}
                        />
                      </>
                    )}
                    <RemoveBtn label={`Delete ${p.name}`} onClick={() => setDel(p)} />
                  </div>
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
        title={ed.isNew ? "Add partner" : "Edit partner"}
        maxWidth="max-w-2xl"
        footer={
          <>
            <Btn variant="secondary" onClick={ed.close}>
              Cancel
            </Btn>
            <Btn onClick={save} busy={ed.saving} disabled={!canSave}>
              {ed.isNew ? "Add partner" : "Save changes"}
            </Btn>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" required>
              <TextInput
                value={ed.data.name}
                onChange={(e) => ed.set({ name: e.target.value })}
                placeholder="Organisation name"
              />
            </Field>
            <Field label="Short tagline">
              <TextInput
                value={ed.data.tagline}
                onChange={(e) => ed.set({ tagline: e.target.value })}
                placeholder="e.g. UN agency for gender equality"
              />
            </Field>
          </div>
          <Field label="About this partnership">
            <RichTextEditor
              simple
              value={ed.data.desc}
              onChange={(v) => ed.set({ desc: v })}
              placeholder="What do you do together?"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Region">
              <Select value={ed.data.region} onChange={(e) => ed.set({ region: e.target.value })}>
                {REGIONS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </Select>
            </Field>
            <Field label="Type">
              <Select value={ed.data.type} onChange={(e) => ed.set({ type: e.target.value })}>
                {[...new Set([...TYPES, ed.data.type])].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </Select>
            </Field>
            <Field label="Partner since">
              <TextInput
                inputMode="numeric"
                value={ed.data.since}
                onChange={(e) => ed.set({ since: e.target.value })}
                placeholder="2024"
              />
            </Field>
          </div>
          <Field label="Focus areas" hint="Separate with commas, e.g. Gender, Advocacy, Research">
            <TextInput
              value={ed.data.areasText}
              onChange={(e) => ed.set({ areasText: e.target.value })}
            />
          </Field>
          <Field label="Website" error={urlError}>
            <TextInput
              type="url"
              value={ed.data.url}
              onChange={(e) => ed.set({ url: e.target.value })}
              placeholder="https://…"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Brand colour" hint="Used behind the initials when there's no logo">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={ed.data.color}
                  onChange={(e) => ed.set({ color: e.target.value })}
                  className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-border"
                  aria-label="Pick colour"
                />
                <TextInput
                  value={ed.data.color}
                  onChange={(e) => ed.set({ color: e.target.value })}
                  aria-label="Colour code"
                />
              </div>
            </Field>
            <div className="pt-7">
              <Switch
                checked={ed.data.featured}
                onChange={(v) => ed.set({ featured: v })}
                label="Featured partner"
                description="Shown in the large spotlight at the top"
              />
            </div>
          </div>
          <Field label="Logo">
            <ImagePicker
              value={ed.data.logo}
              onChange={(v) => ed.set({ logo: v })}
              aspect="1 / 1"
            />
          </Field>
        </div>
      </AdminModal>

      <ConfirmDialog
        open={del !== null}
        onClose={() => setDel(null)}
        onConfirm={() => (del ? store.removePartner(del.id) : true)}
        title="Delete partner?"
        message={<>“{del?.name}” will be removed from the website. This can't be undone.</>}
      />
    </AdminShell>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-text/60">
      {children}
    </span>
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
