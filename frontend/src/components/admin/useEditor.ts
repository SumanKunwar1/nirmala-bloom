import { useCallback, useMemo, useState } from "react";

/**
 * State for an add/edit modal.
 *
 *   const ed = useEditor(() => ({ title: "", body: "" }));
 *   ed.openNew();                // blank form
 *   ed.openEdit(item.id, item);  // pre-filled form
 *   ed.set({ title: "…" });
 *   ed.save((data, id) => id ? store.update(id, data) : store.add(data));
 *
 * `save` keeps the modal open (with the user's text intact) if the save
 * fails; `dirty` drives the "discard changes?" guard.
 */
export function useEditor<T extends object>(empty: () => T) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState<string | null>(null);
  const [data, setData] = useState<T>(empty);
  const [initial, setInitial] = useState("");
  const [saving, setSaving] = useState(false);

  const dirty = useMemo(() => open && JSON.stringify(data) !== initial, [open, data, initial]);

  const openNew = useCallback(
    (preset?: Partial<T>) => {
      const d = { ...empty(), ...preset };
      setId(null);
      setData(d);
      setInitial(JSON.stringify(d));
      setOpen(true);
    },
    [empty],
  );

  const openEdit = useCallback(
    (itemId: string, item: T) => {
      // Fill gaps so older records missing a field still edit cleanly.
      const d = { ...empty(), ...item };
      setId(itemId);
      setData(d);
      setInitial(JSON.stringify(d));
      setOpen(true);
    },
    [empty],
  );

  const set = useCallback((patch: Partial<T>) => setData((d) => ({ ...d, ...patch })), []);
  const close = useCallback(() => setOpen(false), []);

  const save = useCallback(
    async (fn: (data: T, id: string | null) => Promise<boolean>) => {
      setSaving(true);
      try {
        const ok = await fn(data, id);
        if (ok) setOpen(false);
        return ok;
      } finally {
        setSaving(false);
      }
    },
    [data, id],
  );

  return {
    open,
    id,
    data,
    dirty,
    saving,
    isNew: id === null,
    openNew,
    openEdit,
    set,
    setData,
    close,
    save,
  };
}
