import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Images,
  BarChart3,
  Quote,
  Plus,
  Pencil,
  ChevronUp,
  ChevronDown,
  LayoutList,
  ExternalLink,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Card, Empty, RemoveBtn, SaveBar, TabBar, useDraft } from "@/components/admin/AdminCard";
import {
  AdminModal,
  Btn,
  ConfirmDialog,
  Field,
  Switch,
  TextInput,
  TextArea,
  MissingHint,
} from "@/components/admin/AdminModal";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { useEditor } from "@/components/admin/useEditor";
import {
  HOME_SECTIONS,
  useHomeContent,
  type HeroSlide,
  type HomeLayout,
  type ImpactStat,
  type Testimonial,
} from "@/lib/admin/context";

export const Route = createFileRoute("/admin/home")({
  component: HomeAdminPage,
});

type TabKey = "sections" | "heroSlides" | "impactStats" | "testimonials";
type ListKey = Exclude<TabKey, "sections">;

const LIST_TABS: Record<ListKey, { singular: string; icon: typeof Images; blurb: string }> = {
  heroSlides: {
    singular: "slide",
    icon: Images,
    blurb: "The large rotating banner at the top of the home page.",
  },
  impactStats: {
    singular: "counter",
    icon: BarChart3,
    blurb: "Big animated numbers, e.g. “500+ children reached”.",
  },
  testimonials: {
    singular: "testimonial",
    icon: Quote,
    blurb: "Short quotes from people you've worked with.",
  },
};

type SlideDraft = Omit<HeroSlide, "id" | "createdAt" | "updatedAt">;
type StatDraft = { label: string; value: string; suffix: string };
type QuoteDraft = Omit<Testimonial, "id" | "createdAt" | "updatedAt">;

const emptySlide = (): SlideDraft => ({ eyebrow: "", title: "", text: "", image: "" });
const emptyStat = (): StatDraft => ({ label: "", value: "", suffix: "+" });
const emptyQuote = (): QuoteDraft => ({ quote: "", name: "", role: "" });

function HomeAdminPage() {
  const store = useHomeContent();
  const { content } = store;
  const [tab, setTab] = useState<TabKey>("sections");
  const [confirm, setConfirm] = useState<{ key: ListKey; id: string; label: string } | null>(null);

  const slide = useEditor(emptySlide);
  const stat = useEditor(emptyStat);
  const quote = useEditor(emptyQuote);

  const layout = useDraft<HomeLayout>(content.homeLayout);
  const [savingLayout, setSavingLayout] = useState(false);
  const hidden = new Set(layout.draft.hidden ?? []);

  const openAdd = () => {
    if (tab === "heroSlides") slide.openNew();
    else if (tab === "impactStats") stat.openNew();
    else if (tab === "testimonials") quote.openNew();
  };

  const remove = (key: ListKey, id: string) =>
    key === "heroSlides"
      ? store.removeHeroSlide(id)
      : key === "impactStats"
        ? store.removeImpactStat(id)
        : store.removeTestimonial(id);

  const listTab = tab === "sections" ? null : LIST_TABS[tab];
  const items =
    tab === "sections" ? [] : (content[tab] as (HeroSlide | ImpactStat | Testimonial)[]);

  return (
    <AdminShell
      title="Home page"
      subtitle="Choose what appears on the home page and edit its banner, numbers and quotes."
      actions={
        listTab ? (
          <Btn onClick={openAdd}>
            <Plus style={{ width: 16, height: 16 }} /> Add {listTab.singular}
          </Btn>
        ) : (
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white md:hidden"
          >
            <ExternalLink style={{ width: 15, height: 15 }} /> View home page
          </a>
        )
      }
    >
      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { key: "sections", label: "Page sections", icon: LayoutList },
          {
            key: "heroSlides",
            label: "Hero slides",
            icon: Images,
            count: content.heroSlides.length,
          },
          {
            key: "impactStats",
            label: "Impact counters",
            icon: BarChart3,
            count: content.impactStats.length,
          },
          {
            key: "testimonials",
            label: "Testimonials",
            icon: Quote,
            count: content.testimonials.length,
          },
        ]}
      />

      {tab === "sections" && (
        <>
          <Card
            title="Sections on the home page"
            subtitle="Switch a section off to hide it from visitors. Nothing is deleted — switch it back on any time."
          >
            <ul className="divide-y divide-border">
              {HOME_SECTIONS.map((s, i) => (
                <li key={s.key} className="flex items-center gap-4 py-3.5">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold text-text/55">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Switch
                      checked={!hidden.has(s.key)}
                      onChange={(on) =>
                        layout.set({
                          hidden: on
                            ? layout.draft.hidden.filter((k) => k !== s.key)
                            : [...layout.draft.hidden, s.key],
                        })
                      }
                      label={s.label}
                      description={s.hint}
                    />
                  </div>
                  <span
                    className={`hidden shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold sm:inline ${
                      hidden.has(s.key) ? "bg-muted text-text/55" : "bg-green-light text-green"
                    }`}
                  >
                    {hidden.has(s.key) ? "Hidden" : "Showing"}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
          <SaveBar
            dirty={layout.dirty}
            saving={savingLayout}
            onDiscard={layout.reset}
            onSave={async () => {
              setSavingLayout(true);
              const ok = await store.saveSection("homeLayout", layout.draft);
              setSavingLayout(false);
              if (ok) layout.markSaved();
            }}
          />
        </>
      )}

      {listTab && tab !== "sections" && (
        <>
          <p className="mb-4 text-sm text-text/60">
            {listTab.blurb} Use the arrows to change the order.
          </p>
          {items.length === 0 ? (
            <Empty
              icon={listTab.icon}
              title={`No ${listTab.singular}s yet`}
              text={`Add your first ${listTab.singular} to show it on the home page.`}
              action={
                <Btn onClick={openAdd}>
                  <Plus style={{ width: 16, height: 16 }} /> Add {listTab.singular}
                </Btn>
              }
            />
          ) : (
            <div className="space-y-3">
              {items.map((item, i) => (
                <div
                  key={item.id}
                  data-testid="list-row"
                  className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 soft-shadow transition-shadow hover:soft-shadow-lg sm:gap-4"
                >
                  <div className="flex flex-col gap-0.5 pt-0.5">
                    <MoveBtn
                      dir="up"
                      disabled={i === 0}
                      onClick={() => store.move(tab, item.id, -1)}
                    />
                    <MoveBtn
                      dir="down"
                      disabled={i === items.length - 1}
                      onClick={() => store.move(tab, item.id, 1)}
                    />
                  </div>
                  <div className="min-w-0 flex-1">{renderRow(tab, item)}</div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (tab === "heroSlides") slide.openEdit(item.id, item as HeroSlide);
                        else if (tab === "impactStats") {
                          const s = item as ImpactStat;
                          stat.openEdit(s.id, {
                            label: s.label,
                            value: String(s.value),
                            suffix: s.suffix,
                          });
                        } else quote.openEdit(item.id, item as Testimonial);
                      }}
                      aria-label="Edit"
                      title="Edit"
                      className="grid h-9 w-9 place-items-center rounded-lg text-text/60 transition-colors hover:bg-primary-pale hover:text-primary"
                    >
                      <Pencil style={{ width: 16, height: 16 }} />
                    </button>
                    <RemoveBtn
                      onClick={() => setConfirm({ key: tab, id: item.id, label: listTab.singular })}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Hero slide */}
      <AdminModal
        open={slide.open}
        onClose={slide.close}
        dirty={slide.dirty}
        title={slide.isNew ? "Add hero slide" : "Edit hero slide"}
        maxWidth="max-w-2xl"
        footer={
          <>
            <MissingHint
              items={[
                !slide.data.image && "Background image",
                !slide.data.title.trim() && "Headline",
              ]}
            />
            <Btn variant="secondary" onClick={slide.close}>
              Cancel
            </Btn>
            <Btn
              busy={slide.saving}
              disabled={!slide.data.title.trim() || !slide.data.image}
              onClick={() =>
                slide.save((d, id) => (id ? store.updateHeroSlide(id, d) : store.addHeroSlide(d)))
              }
            >
              {slide.isNew ? "Add slide" : "Save changes"}
            </Btn>
          </>
        }
      >
        <div className="space-y-4">
          <Field
            label="Background image"
            required
            hint="Wide landscape photos work best (at least 1600px wide)."
          >
            <ImagePicker
              value={slide.data.image}
              onChange={(v) => slide.set({ image: v })}
              aspect="16 / 9"
            />
          </Field>
          <Field label="Small label above the headline" hint="Optional, e.g. “Adaptive Sports”.">
            <TextInput
              value={slide.data.eyebrow}
              onChange={(e) => slide.set({ eyebrow: e.target.value })}
            />
          </Field>
          <Field label="Headline" required>
            <TextInput
              value={slide.data.title}
              onChange={(e) => slide.set({ title: e.target.value })}
              placeholder="Every person deserves a place to play."
            />
          </Field>
          <Field label="Supporting sentence">
            <TextArea
              rows={3}
              value={slide.data.text}
              onChange={(e) => slide.set({ text: e.target.value })}
            />
          </Field>
        </div>
      </AdminModal>

      {/* Impact counter */}
      <AdminModal
        open={stat.open}
        onClose={stat.close}
        dirty={stat.dirty}
        title={stat.isNew ? "Add impact counter" : "Edit impact counter"}
        footer={
          <>
            <Btn variant="secondary" onClick={stat.close}>
              Cancel
            </Btn>
            <Btn
              busy={stat.saving}
              disabled={
                !stat.data.label.trim() ||
                stat.data.value === "" ||
                Number.isNaN(Number(stat.data.value))
              }
              onClick={() =>
                stat.save((d, id) => {
                  const data = {
                    label: d.label.trim(),
                    value: Number(d.value) || 0,
                    suffix: d.suffix,
                  };
                  return id ? store.updateImpactStat(id, data) : store.addImpactStat(data);
                })
              }
            >
              {stat.isNew ? "Add counter" : "Save changes"}
            </Btn>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="What it counts" required>
            <TextInput
              value={stat.data.label}
              onChange={(e) => stat.set({ label: e.target.value })}
              placeholder="Children reached"
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Number" required hint="Digits only.">
              <TextInput
                type="number"
                min={0}
                inputMode="numeric"
                value={stat.data.value}
                onChange={(e) => stat.set({ value: e.target.value })}
                placeholder="500"
              />
            </Field>
            <Field label="After the number" hint='e.g. "+" or "%"'>
              <TextInput
                value={stat.data.suffix}
                onChange={(e) => stat.set({ suffix: e.target.value })}
              />
            </Field>
          </div>
          <div className="rounded-lg border border-border bg-muted/40 p-4 text-center">
            <div className="text-xs uppercase tracking-wider text-text/50">Preview</div>
            <div className="mt-1 font-mono-stat text-3xl font-bold text-primary">
              {stat.data.value || "0"}
              {stat.data.suffix}
            </div>
            <div className="text-xs uppercase tracking-wider text-text/60">
              {stat.data.label || "Label"}
            </div>
          </div>
        </div>
      </AdminModal>

      {/* Testimonial */}
      <AdminModal
        open={quote.open}
        onClose={quote.close}
        dirty={quote.dirty}
        title={quote.isNew ? "Add testimonial" : "Edit testimonial"}
        footer={
          <>
            <Btn variant="secondary" onClick={quote.close}>
              Cancel
            </Btn>
            <Btn
              busy={quote.saving}
              disabled={!quote.data.quote.trim() || !quote.data.name.trim()}
              onClick={() =>
                quote.save((d, id) =>
                  id ? store.updateTestimonial(id, d) : store.addTestimonial(d),
                )
              }
            >
              {quote.isNew ? "Add testimonial" : "Save changes"}
            </Btn>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Quote" required>
            <TextArea
              rows={4}
              value={quote.data.quote}
              onChange={(e) => quote.set({ quote: e.target.value })}
              placeholder="Nirmala Foundation gave me my first wheelchair…"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" required>
              <TextInput
                value={quote.data.name}
                onChange={(e) => quote.set({ name: e.target.value })}
              />
            </Field>
            <Field label="Who they are" hint="e.g. Athlete, Wheelchair Basketball">
              <TextInput
                value={quote.data.role}
                onChange={(e) => quote.set({ role: e.target.value })}
              />
            </Field>
          </div>
        </div>
      </AdminModal>

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        onConfirm={() => (confirm ? remove(confirm.key, confirm.id) : false)}
        title={`Delete this ${confirm?.label ?? "item"}?`}
        message="It will be removed from the home page. This can't be undone."
      />
    </AdminShell>
  );
}

/* ------------------------- row previews -------------------------- */

function renderRow(tab: ListKey, item: HeroSlide | ImpactStat | Testimonial) {
  if (tab === "heroSlides") {
    const s = item as HeroSlide;
    return (
      <div className="flex items-center gap-4">
        <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-muted">
          {s.image && <img src={s.image} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="min-w-0">
          {s.eyebrow && (
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
              {s.eyebrow}
            </div>
          )}
          <div className="truncate font-display font-semibold text-ink">{s.title}</div>
          <div className="mt-0.5 line-clamp-1 text-sm text-text/60">{s.text}</div>
        </div>
      </div>
    );
  }
  if (tab === "impactStats") {
    const s = item as ImpactStat;
    return (
      <div className="flex items-center gap-4">
        <div className="font-mono-stat text-3xl font-bold text-primary">
          {s.value}
          {s.suffix}
        </div>
        <div className="text-sm font-semibold uppercase tracking-wider text-text/70">{s.label}</div>
      </div>
    );
  }
  const t = item as Testimonial;
  return (
    <div>
      <p className="line-clamp-2 text-sm italic text-text/80">“{t.quote}”</p>
      <div className="mt-1.5 text-sm">
        <span className="font-semibold text-ink">{t.name}</span>
        {t.role && <span className="text-text/55"> — {t.role}</span>}
      </div>
    </div>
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
      className="grid h-7 w-7 place-items-center rounded text-text/50 transition-colors hover:bg-muted hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent"
    >
      <Icon style={{ width: 16, height: 16 }} />
    </button>
  );
}
