import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Trash2, Search, X, Eye, EyeOff, AlertCircle } from "lucide-react";
import { Btn } from "./AdminModal";

/** Standard bordered content card used across admin pages. */
export function Card({
  title,
  subtitle,
  action,
  children,
}: {
  title?: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 soft-shadow md:p-6">
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="font-display text-base font-semibold text-ink">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-text/60">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Empty list placeholder — optionally with the action that fills it. */
export function Empty({
  text,
  title,
  action,
  icon: Icon,
}: {
  text: string;
  title?: string;
  action?: ReactNode;
  icon?: typeof Trash2;
}) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
      {Icon && <Icon className="h-10 w-10 text-text/25" />}
      {title && <p className="mt-3 font-semibold text-ink">{title}</p>}
      <p className={`max-w-md text-sm text-text/55 ${title ? "mt-1" : ""}`}>{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function RemoveBtn({ onClick, label = "Delete" }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-text/50 transition-colors hover:bg-destructive/10 hover:text-destructive"
    >
      <Trash2 style={{ width: 16, height: 16 }} />
    </button>
  );
}

/** Small tab bar used at the top of multi-section admin pages. */
export function TabBar<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: T; label: string; icon?: typeof Trash2; count?: number }[];
  active: T;
  onChange: (t: T) => void;
}) {
  return (
    <div
      role="tablist"
      className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 soft-shadow scrollbar-thin"
    >
      {tabs.map((t) => {
        const Icon = t.icon;
        const on = t.key === active;
        return (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.key)}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
              on ? "bg-primary text-white" : "text-text/65 hover:bg-muted"
            }`}
          >
            {Icon && <Icon style={{ width: 16, height: 16 }} />}
            {t.label}
            {typeof t.count === "number" && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                  on ? "bg-white/20 text-white" : "bg-muted text-text/60"
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Search input with a clear button. */
export function SearchBox({
  value,
  onChange,
  placeholder = "Search…",
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text/40"
        style={{ width: 16, height: 16 }}
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full rounded-lg border border-input bg-card py-2.5 pl-9 pr-9 text-sm text-ink outline-none transition-colors placeholder:text-text/40 focus:border-primary focus:ring-2 focus:ring-primary/20 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-text/45 hover:bg-muted hover:text-ink"
        >
          <X style={{ width: 14, height: 14 }} />
        </button>
      )}
    </div>
  );
}

/** Segmented filter ("All · Published · Drafts") with counts. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { key: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex rounded-lg border border-border bg-card p-0.5"
    >
      {options.map((o) => {
        const on = o.key === value;
        return (
          <button
            key={o.key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.key)}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
              on ? "bg-primary text-white" : "text-text/65 hover:bg-muted"
            }`}
          >
            {o.label}
            {typeof o.count === "number" && (
              <span className={`text-xs ${on ? "text-white/75" : "text-text/45"}`}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** "Live" / "Draft" pill. */
export function PublishBadge({ published }: { published: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        published ? "bg-green-light text-green" : "bg-muted text-text/60"
      }`}
    >
      {published ? (
        <Eye style={{ width: 12, height: 12 }} />
      ) : (
        <EyeOff style={{ width: 12, height: 12 }} />
      )}
      {published ? "Live" : "Draft"}
    </span>
  );
}

/** Warn before the browser tab is closed or reloaded with unsaved edits. */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);
}

/**
 * Local editable copy of a saved section. `dirty` turns true on the first
 * change; `reset` throws edits away; the copy re-syncs when the saved value
 * changes underneath it while nothing is being edited.
 */
export function useDraft<T>(saved: T) {
  const [draft, setDraft] = useState<T>(saved);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) setDraft(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  return {
    draft,
    dirty,
    set: (patch: Partial<T>) => {
      setDraft((d) => ({ ...d, ...patch }));
      setDirty(true);
    },
    reset: () => {
      setDraft(saved);
      setDirty(false);
    },
    /** Call after a successful save. */
    markSaved: () => setDirty(false),
  };
}

/**
 * Sticky bar that appears while a form has unsaved changes. Also guards
 * the browser tab against being closed with those changes.
 */
export function SaveBar({
  dirty,
  saving,
  onSave,
  onDiscard,
  message = "You have unsaved changes",
  canSave = true,
}: {
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
  message?: string;
  /** False while the form has validation errors. */
  canSave?: boolean;
}) {
  useUnsavedWarning(dirty);
  return (
    <AnimatePresence>
      {dirty && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          className="sticky bottom-4 z-30 mt-6"
          data-testid="save-bar"
        >
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-primary/25 bg-ink px-4 py-3 text-white shadow-2xl sm:px-5">
            <AlertCircle className="shrink-0 text-accent-light" style={{ width: 18, height: 18 }} />
            <span className="flex-1 text-sm font-medium">{message}</span>
            <Btn
              variant="ghost"
              className="text-white/80 hover:bg-white/10 hover:text-white"
              onClick={onDiscard}
              disabled={saving}
            >
              Discard
            </Btn>
            <Btn
              className="bg-white !text-primary hover:bg-white/90"
              onClick={onSave}
              busy={saving}
              disabled={!canSave}
            >
              Save changes
            </Btn>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
