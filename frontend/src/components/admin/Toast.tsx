import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

/* ------------------------------------------------------------------ *
 * Tiny toast store. Module-level so the data layer (context, inbox)
 * can report success/failure without React plumbing:
 *   toast.success("Saved")   toast.error("Could not save: …")
 * ------------------------------------------------------------------ */

type Tone = "success" | "error" | "info";
type ToastItem = { id: number; tone: Tone; text: string };

let items: ToastItem[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function dismiss(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

function push(tone: Tone, text: string) {
  const id = ++seq;
  // Same message twice in a row (e.g. a double click) — keep one.
  items = [...items.filter((t) => t.text !== text), { id, tone, text }].slice(-4);
  emit();
  // Errors stay longer: they usually need reading.
  setTimeout(() => dismiss(id), tone === "error" ? 8000 : 3500);
}

export const toast = {
  success: (text: string) => push("success", text),
  error: (text: string) => push("error", text),
  info: (text: string) => push("info", text),
};

const EMPTY: ToastItem[] = [];

export function Toaster() {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => items,
    () => EMPTY,
  );

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:right-6 sm:left-auto sm:items-end"
    >
      <AnimatePresence initial={false}>
        {list.map((t) => {
          const Icon =
            t.tone === "success" ? CheckCircle2 : t.tone === "error" ? AlertCircle : Info;
          const tone =
            t.tone === "success"
              ? "border-green/30 text-green"
              : t.tone === "error"
                ? "border-destructive/30 text-destructive"
                : "border-primary/25 text-primary";
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              role={t.tone === "error" ? "alert" : "status"}
              data-testid={`toast-${t.tone}`}
              className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-card px-4 py-3 shadow-xl ${tone}`}
            >
              <Icon className="mt-0.5 shrink-0" style={{ width: 18, height: 18 }} />
              <p className="flex-1 text-sm font-medium leading-snug text-ink">{t.text}</p>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="-mr-1 grid h-6 w-6 shrink-0 place-items-center rounded text-text/40 hover:bg-muted hover:text-ink"
              >
                <X style={{ width: 14, height: 14 }} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
