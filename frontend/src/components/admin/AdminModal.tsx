import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, X } from "lucide-react";
import { toast } from "@/components/admin/Toast";
import { messageOf } from "@/lib/api";

/**
 * Brand-styled modal used across the admin panel.
 *
 * `dirty` protects work in progress: closing (Esc, backdrop, ✕, Cancel)
 * asks before throwing unsaved edits away.
 */
export function AdminModal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = "max-w-lg",
  dirty = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: string;
  dirty?: boolean;
}) {
  const [askDiscard, setAskDiscard] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const requestClose = () => {
    if (dirty) setAskDiscard(true);
    else onClose();
  };
  const closeRef = useRef(requestClose);
  closeRef.current = requestClose;

  useEffect(() => {
    if (!open) {
      setAskDiscard(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Move focus into the dialog for keyboard and screen-reader users.
    const t = setTimeout(() => {
      const first = panelRef.current?.querySelector<HTMLElement>(
        "input:not([type=hidden]):not([disabled]), textarea, select, [contenteditable=true]",
      );
      (first ?? panelRef.current)?.focus();
    }, 50);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={requestClose}
            className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
          />
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className={`relative flex max-h-[94vh] w-full ${maxWidth} flex-col overflow-hidden rounded-t-2xl border border-border bg-card shadow-2xl outline-none sm:max-h-[90vh] sm:rounded-2xl`}
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6 sm:py-5">
              <div className="min-w-0">
                <h2 id={titleId} className="font-display text-lg font-semibold text-ink">
                  {title}
                </h2>
                {description && <p className="mt-1 text-sm text-text/70">{description}</p>}
              </div>
              <button
                type="button"
                onClick={requestClose}
                aria-label="Close"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-text/60 transition-colors hover:bg-muted hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 scrollbar-thin sm:px-6">
              {children}
            </div>
            {footer && (
              <div
                className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border bg-muted/40 px-5 py-3.5 sm:gap-3 sm:px-6 sm:py-4"
                // A footer "Cancel" button gets the same "discard changes?"
                // check as Esc / ✕ / clicking outside.
                onClickCapture={(e) => {
                  const btn = (e.target as HTMLElement).closest("button");
                  const isCancel =
                    btn?.hasAttribute("data-modal-cancel") || btn?.textContent?.trim() === "Cancel";
                  if (dirty && isCancel) {
                    e.preventDefault();
                    e.stopPropagation();
                    setAskDiscard(true);
                  }
                }}
              >
                {footer}
              </div>
            )}

            {/* Unsaved-changes guard, layered over the dialog */}
            <AnimatePresence>
              {askDiscard && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-10 grid place-items-center bg-card/80 p-6 backdrop-blur-sm"
                >
                  <div
                    role="alertdialog"
                    aria-label="Discard changes?"
                    className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 text-center shadow-xl"
                  >
                    <h3 className="font-display text-base font-semibold text-ink">
                      Discard your changes?
                    </h3>
                    <p className="mt-1.5 text-sm text-text/65">
                      You have edits that haven't been saved yet.
                    </p>
                    <div className="mt-5 flex justify-center gap-2">
                      <Btn variant="secondary" onClick={() => setAskDiscard(false)}>
                        Keep editing
                      </Btn>
                      <Btn
                        variant="danger"
                        onClick={() => {
                          setAskDiscard(false);
                          onClose();
                        }}
                      >
                        Discard
                      </Btn>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/**
 * Confirmation dialog for destructive actions. `onConfirm` may be async:
 * the button shows progress and the dialog stays open if it returns false.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Delete",
  tone = "danger",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => unknown;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "primary";
}) {
  const [busy, setBusy] = useState(false);
  return (
    <AdminModal
      open={open}
      onClose={() => !busy && onClose()}
      title={title}
      maxWidth="max-w-md"
      footer={
        <>
          <Btn variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Btn>
          <Btn
            variant={tone === "danger" ? "danger" : "primary"}
            busy={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const result = await onConfirm();
                if (result !== false) onClose();
              } catch (e) {
                // Keep the dialog open so the person can retry or cancel.
                toast.error(messageOf(e, "That didn't work. Please try again."));
              } finally {
                setBusy(false);
              }
            }}
          >
            {confirmLabel}
          </Btn>
        </>
      }
    >
      <div className="text-sm leading-relaxed text-text/80">{message}</div>
    </AdminModal>
  );
}

/**
 * Explains a greyed-out Save button: "Still needed: Headline, Image".
 * Put it first in a modal footer; renders nothing once all is filled in.
 */
export function MissingHint({ items }: { items: (string | false | null | undefined)[] }) {
  const missing = items.filter(Boolean) as string[];
  if (!missing.length) return null;
  return (
    <p className="mr-auto text-xs text-text/60" data-testid="missing-hint">
      Still needed: <span className="font-semibold text-ink">{missing.join(", ")}</span>
    </p>
  );
}

/* ---------------------------- Buttons ----------------------------- */

const BTN_BASE =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50";

const BTN_VARIANT = {
  primary: "bg-primary text-white shadow-sm hover:bg-primary/90",
  secondary: "border border-border bg-card text-text/80 hover:bg-muted hover:text-ink",
  danger: "bg-destructive text-white shadow-sm hover:bg-destructive/90",
  ghost: "text-text/70 hover:bg-muted hover:text-ink",
  soft: "bg-primary-pale text-primary hover:bg-primary-pale/70",
} as const;

export function Btn({
  variant = "primary",
  busy = false,
  className = "",
  children,
  disabled,
  type = "button",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BTN_VARIANT;
  busy?: boolean;
}) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={`${BTN_BASE} ${BTN_VARIANT[variant]} ${className}`}
      {...rest}
    >
      {busy && <Loader2 className="animate-spin" style={{ width: 16, height: 16 }} />}
      {children}
    </button>
  );
}

/* --------------------- Small form primitives --------------------- */

/**
 * A labelled form row. The label is tied to the single child control via
 * `id` (added automatically), so clicking the label focuses the input and
 * screen readers announce it. Rich editors and image pickers receive the
 * id too and label themselves with `aria-labelledby`.
 */
export function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  const only = Children.count(children) === 1 && isValidElement(children) ? children : null;
  const control = only
    ? cloneElement(only as ReactElement<{ id?: string; "aria-invalid"?: boolean }>, {
        id: (only.props as { id?: string }).id ?? id,
        ...(error ? { "aria-invalid": true } : {}),
      })
    : children;
  const controlId = only ? ((only.props as { id?: string }).id ?? id) : undefined;

  return (
    <div className="block">
      <label
        id={`${controlId ?? id}-label`}
        htmlFor={controlId}
        className="mb-1.5 block text-sm font-semibold text-ink"
      >
        {label}
        {required && (
          <span className="ml-0.5 text-destructive" aria-hidden>
            *
          </span>
        )}
      </label>
      {control}
      {error ? (
        <span role="alert" className="mt-1 block text-xs font-medium text-destructive">
          {error}
        </span>
      ) : (
        hint && <span className="mt-1 block text-xs text-text/55">{hint}</span>
      )}
    </div>
  );
}

const fieldCls =
  "w-full rounded-lg border border-input bg-card px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-text/40 focus:border-primary focus:ring-2 focus:ring-primary/20 aria-[invalid=true]:border-destructive disabled:bg-muted/50 disabled:text-text/50";

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${fieldCls} ${props.className ?? ""}`} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${fieldCls} resize-y ${props.className ?? ""}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${fieldCls} cursor-pointer ${props.className ?? ""}`} />;
}

/** On/off switch with a visible label — clearer for novices than a checkbox. */
export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className={`flex items-start gap-3 ${disabled ? "opacity-60" : "cursor-pointer"}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
          checked ? "bg-green" : "bg-text/25"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-[22px]" : "translate-x-0.5"
          }`}
        />
      </button>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-text/60">{description}</span>}
      </span>
    </label>
  );
}
