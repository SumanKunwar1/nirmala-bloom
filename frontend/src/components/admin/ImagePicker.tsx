import { useRef, useState } from "react";
import { Upload, Link2, X, ImageOff, Loader2, RefreshCw } from "lucide-react";
import { uploadImageFile, MAX_ORIGINAL_MB } from "@/lib/admin/upload";

/**
 * Image field: upload from the device (resized, then stored on Cloudinary)
 * or paste a link to an image that is already online.
 */
export function ImagePicker({
  value,
  onChange,
  aspect = "16 / 10",
  hint,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  /** CSS aspect-ratio for the preview box. */
  aspect?: string;
  hint?: string;
  id?: string;
}) {
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [drag, setDrag] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [broken, setBroken] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const readFile = async (file?: File | null) => {
    setErr(null);
    if (!file) return;
    setUploading(true);
    try {
      onChange(await uploadImageFile(file));
      setBroken(false);
    } catch (e) {
      setErr(e instanceof Error ? `Upload failed: ${e.message}` : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const browse = () => inputRef.current?.click();

  return (
    <div id={id} aria-labelledby={id ? `${id}-label` : undefined} role="group">
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        className="hidden"
        data-testid="image-file-input"
        onChange={(e) => readFile(e.target.files?.[0])}
      />

      {value ? (
        <div
          className="relative overflow-hidden rounded-xl border border-border bg-muted"
          style={{ aspectRatio: aspect }}
        >
          {broken ? (
            <div className="grid h-full place-items-center text-center text-text/50">
              <div>
                <ImageOff className="mx-auto h-8 w-8" />
                <p className="mt-2 px-4 text-xs">
                  This image link doesn't load. Upload a file or paste another link.
                </p>
              </div>
            </div>
          ) : (
            <img
              src={value}
              alt="Preview"
              onError={() => setBroken(true)}
              className="h-full w-full object-cover"
            />
          )}
          {uploading && (
            <div className="absolute inset-0 grid place-items-center bg-ink/40 text-white">
              <Loader2 className="h-7 w-7 animate-spin" />
            </div>
          )}
          <div className="absolute right-2 top-2 flex gap-1.5">
            <button
              type="button"
              onClick={browse}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-ink/65 px-2.5 text-xs font-semibold text-white backdrop-blur transition-colors hover:bg-primary"
            >
              <RefreshCw style={{ width: 13, height: 13 }} /> Replace
            </button>
            <button
              type="button"
              onClick={() => {
                onChange("");
                setErr(null);
                setBroken(false);
              }}
              aria-label="Remove image"
              title="Remove image"
              className="grid h-8 w-8 place-items-center rounded-lg bg-ink/65 text-white backdrop-blur transition-colors hover:bg-destructive"
            >
              <X style={{ width: 16, height: 16 }} />
            </button>
          </div>
        </div>
      ) : uploading ? (
        <div
          className="grid place-items-center rounded-xl border-2 border-dashed border-primary/40 bg-muted/30 text-center"
          style={{ aspectRatio: aspect }}
        >
          <div>
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            <p className="mt-3 text-sm font-semibold text-ink">Uploading…</p>
          </div>
        </div>
      ) : mode === "upload" ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            readFile(e.dataTransfer.files?.[0]);
          }}
          onClick={browse}
          role="button"
          tabIndex={0}
          aria-label="Upload an image"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              browse();
            }
          }}
          className={`grid cursor-pointer place-items-center rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
            drag
              ? "border-primary bg-primary-pale/50"
              : "border-border bg-muted/30 hover:border-primary/40"
          }`}
          style={{ aspectRatio: aspect, maxHeight: 280, width: "100%" }}
        >
          <div>
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary-pale text-primary">
              <Upload style={{ width: 20, height: 20 }} />
            </div>
            <p className="mt-3 text-sm font-semibold text-ink">
              Drop an image here, or <span className="text-primary underline">choose a file</span>
            </p>
            <p className="mt-1 text-xs text-text/50">
              JPG, PNG, WebP or GIF · up to {MAX_ORIGINAL_MB}MB · large photos are resized
              automatically
            </p>
          </div>
        </div>
      ) : (
        <div
          className="grid place-items-center rounded-xl border border-dashed border-border bg-muted/30 text-text/40"
          style={{ aspectRatio: aspect, maxHeight: 280, width: "100%" }}
        >
          <div className="text-center">
            <ImageOff className="mx-auto h-8 w-8" />
            <p className="mt-2 text-xs">No image yet — paste a link below</p>
          </div>
        </div>
      )}

      {/* Secondary option: link to an image that is already online */}
      {!value && !uploading && (
        <div className="mt-2">
          {mode === "upload" ? (
            <button
              type="button"
              onClick={() => setMode("url")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-text/60 hover:text-primary"
            >
              <Link2 style={{ width: 13, height: 13 }} /> Or use an image link instead
            </button>
          ) : (
            <div className="flex gap-2">
              <input
                type="url"
                autoFocus
                placeholder="https://… paste an image link"
                aria-label="Image link"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const v = (e.target as HTMLInputElement).value.trim();
                    if (v) onChange(v);
                  }
                }}
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (v) onChange(v);
                }}
                className="w-full rounded-lg border border-input bg-card px-3.5 py-2 text-sm text-ink outline-none placeholder:text-text/40 focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="button"
                onClick={() => setMode("upload")}
                className="shrink-0 rounded-lg border border-border px-3 text-xs font-semibold text-text/70 hover:bg-muted"
              >
                Upload instead
              </button>
            </div>
          )}
        </div>
      )}

      {err && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
          {err}
        </p>
      )}
      {hint && !err && <p className="mt-1.5 text-xs text-text/55">{hint}</p>}
    </div>
  );
}
