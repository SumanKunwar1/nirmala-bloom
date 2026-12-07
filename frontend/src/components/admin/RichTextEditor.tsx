import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading2,
  Heading3,
  Pilcrow,
  List,
  ListOrdered,
  Link2,
  Unlink,
  Quote,
  Undo2,
  Redo2,
  Eraser,
  ImagePlus,
  Minus,
  Loader2,
} from "lucide-react";
import { sanitizeHtml, htmlToText } from "@/lib/sanitize";
import { uploadImageFile } from "@/lib/admin/upload";

/**
 * Rich-text editor built on contentEditable, no dependencies.
 *
 * Emits clean HTML: pasted content from Word / Google Docs / websites is run
 * through the same allow-list sanitizer the public site uses, so what an
 * admin sees here is what visitors get.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder = "Start writing…",
  minHeight = 220,
  id,
  simple = false,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
  id?: string;
  /** Fewer buttons (no headings / images) for short fields. */
  simple?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const savedRange = useRef<Range | null>(null);
  const [active, setActive] = useState<Record<string, boolean>>({});
  const [block, setBlock] = useState("p");
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [words, setWords] = useState(0);
  const [empty, setEmpty] = useState(!value);

  // Load the external value when it changes from outside (open another
  // record, discard) — never while typing, which would reset the caret.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (document.activeElement !== el && el.innerHTML !== value) {
      el.innerHTML = value || "";
    }
    const text = htmlToText(value || "");
    setWords(text ? text.split(/\s+/).length : 0);
    setEmpty(!text && !/<img/i.test(value || ""));
  }, [value]);

  useEffect(() => {
    try {
      document.execCommand("defaultParagraphSeparator", false, "p");
    } catch {
      /* older browsers */
    }
  }, []);

  const emit = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const text = htmlToText(el.innerHTML);
    const hasImg = !!el.querySelector("img");
    // A cleared editor leaves "<br>" or "<p><br></p>" behind — treat as empty.
    onChange(text || hasImg ? el.innerHTML : "");
    setWords(text ? text.split(/\s+/).length : 0);
    setEmpty(!text && !hasImg);
  }, [onChange]);

  /** Reflect bold/italic/list/heading state of the caret in the toolbar. */
  const refreshState = useCallback(() => {
    const el = ref.current;
    const sel = document.getSelection();
    if (!el || !sel || !sel.anchorNode || !el.contains(sel.anchorNode)) return;
    const q = (c: string) => {
      try {
        return document.queryCommandState(c);
      } catch {
        return false;
      }
    };
    setActive({
      bold: q("bold"),
      italic: q("italic"),
      underline: q("underline"),
      strikeThrough: q("strikeThrough"),
      insertUnorderedList: q("insertUnorderedList"),
      insertOrderedList: q("insertOrderedList"),
    });
    let b = "p";
    try {
      b = String(document.queryCommandValue("formatBlock") || "p").toLowerCase();
    } catch {
      /* ignore */
    }
    setBlock(b);
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", refreshState);
    return () => document.removeEventListener("selectionchange", refreshState);
  }, [refreshState]);

  const exec = (command: string, arg?: string) => {
    ref.current?.focus();
    restoreSelection();
    document.execCommand(command, false, arg);
    emit();
    refreshState();
  };

  const saveSelection = () => {
    const sel = document.getSelection();
    if (sel && sel.rangeCount && ref.current?.contains(sel.anchorNode)) {
      savedRange.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const r = savedRange.current;
    if (!r) return;
    const sel = document.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
    savedRange.current = null;
  };

  const toggleBlock = (tag: "h2" | "h3" | "blockquote") =>
    exec("formatBlock", block === tag ? "<p>" : `<${tag}>`);

  const applyLink = () => {
    let url = linkUrl.trim();
    setLinkOpen(false);
    if (!url || url === "https://") return;
    if (!/^(https?:|mailto:|tel:|\/|#)/i.test(url)) url = `https://${url}`;
    ref.current?.focus();
    restoreSelection();
    const sel = document.getSelection();
    if (sel && sel.isCollapsed) {
      // Nothing selected — insert the link text itself.
      document.execCommand("insertHTML", false, sanitizeHtml(`<a href="${url}">${url}</a>`));
    } else {
      document.execCommand("createLink", false, url);
    }
    emit();
  };

  const insertImage = async (file?: File | null) => {
    if (!file) return;
    setErr(null);
    setUploading(true);
    try {
      const url = await uploadImageFile(file);
      ref.current?.focus();
      restoreSelection();
      document.execCommand(
        "insertHTML",
        false,
        sanitizeHtml(`<img src="${url}" alt="">`) + "<p><br></p>",
      );
      emit();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Image upload failed.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const html = e.clipboardData.getData("text/html");
    const text = e.clipboardData.getData("text/plain");
    const file = Array.from(e.clipboardData.files ?? []).find((f) => f.type.startsWith("image/"));
    if (file && !simple) {
      e.preventDefault();
      saveSelection();
      insertImage(file);
      return;
    }
    e.preventDefault();
    if (html) {
      document.execCommand("insertHTML", false, sanitizeHtml(html));
    } else {
      document.execCommand("insertText", false, text);
    }
    emit();
  };

  const btn = (on?: boolean) =>
    `grid h-8 w-8 place-items-center rounded-md transition-colors ${
      on ? "bg-primary text-white" : "text-text/70 hover:bg-primary-pale hover:text-primary"
    }`;
  const Divider = () => <span className="mx-1 h-5 w-px bg-border" aria-hidden />;
  const Tool = ({
    title,
    onClick,
    on,
    children,
  }: {
    title: string;
    onClick: () => void;
    on?: boolean;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={on}
      // Keep focus (and the selection) inside the editor.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={btn(on)}
    >
      {children}
    </button>
  );
  const s = { width: 16, height: 16 };

  return (
    <div className="overflow-hidden rounded-xl border border-input bg-card focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
      {/* Toolbar */}
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex flex-wrap items-center gap-0.5 border-b border-border bg-muted/40 px-2 py-1.5"
      >
        {!simple && (
          <>
            <Tool
              title="Normal text"
              on={block === "p" || block === "div"}
              onClick={() => exec("formatBlock", "<p>")}
            >
              <Pilcrow style={s} />
            </Tool>
            <Tool title="Heading" on={block === "h2"} onClick={() => toggleBlock("h2")}>
              <Heading2 style={s} />
            </Tool>
            <Tool title="Subheading" on={block === "h3"} onClick={() => toggleBlock("h3")}>
              <Heading3 style={s} />
            </Tool>
            <Divider />
          </>
        )}
        <Tool title="Bold (Ctrl+B)" on={active.bold} onClick={() => exec("bold")}>
          <Bold style={s} />
        </Tool>
        <Tool title="Italic (Ctrl+I)" on={active.italic} onClick={() => exec("italic")}>
          <Italic style={s} />
        </Tool>
        <Tool title="Underline (Ctrl+U)" on={active.underline} onClick={() => exec("underline")}>
          <Underline style={s} />
        </Tool>
        {!simple && (
          <Tool
            title="Strikethrough"
            on={active.strikeThrough}
            onClick={() => exec("strikeThrough")}
          >
            <Strikethrough style={s} />
          </Tool>
        )}
        <Divider />
        <Tool
          title="Bulleted list"
          on={active.insertUnorderedList}
          onClick={() => exec("insertUnorderedList")}
        >
          <List style={s} />
        </Tool>
        <Tool
          title="Numbered list"
          on={active.insertOrderedList}
          onClick={() => exec("insertOrderedList")}
        >
          <ListOrdered style={s} />
        </Tool>
        {!simple && (
          <Tool title="Quote" on={block === "blockquote"} onClick={() => toggleBlock("blockquote")}>
            <Quote style={s} />
          </Tool>
        )}
        <Divider />
        <Tool
          title="Add link"
          onClick={() => {
            saveSelection();
            setLinkUrl("https://");
            setLinkOpen((o) => !o);
          }}
        >
          <Link2 style={s} />
        </Tool>
        <Tool title="Remove link" onClick={() => exec("unlink")}>
          <Unlink style={s} />
        </Tool>
        {!simple && (
          <>
            <Tool
              title="Insert image"
              onClick={() => {
                saveSelection();
                fileRef.current?.click();
              }}
            >
              {uploading ? <Loader2 className="animate-spin" style={s} /> : <ImagePlus style={s} />}
            </Tool>
            <Tool title="Divider line" onClick={() => exec("insertHorizontalRule")}>
              <Minus style={s} />
            </Tool>
          </>
        )}
        <Divider />
        <Tool title="Undo (Ctrl+Z)" onClick={() => exec("undo")}>
          <Undo2 style={s} />
        </Tool>
        <Tool title="Redo (Ctrl+Y)" onClick={() => exec("redo")}>
          <Redo2 style={s} />
        </Tool>
        <Tool
          title="Clear formatting"
          onClick={() => {
            exec("removeFormat");
            exec("formatBlock", "<p>");
          }}
        >
          <Eraser style={s} />
        </Tool>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => insertImage(e.target.files?.[0])}
        />
      </div>

      {/* Inline link dialog — replaces the browser's prompt() */}
      {linkOpen && (
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-primary-pale/30 px-3 py-2">
          <span className="text-xs font-semibold text-ink">Link to:</span>
          <input
            type="url"
            autoFocus
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              }
              if (e.key === "Escape") {
                e.stopPropagation();
                setLinkOpen(false);
              }
            }}
            aria-label="Link address"
            className="min-w-0 flex-1 rounded-md border border-input bg-card px-2.5 py-1.5 text-sm outline-none focus:border-primary"
          />
          <button
            type="button"
            onClick={applyLink}
            className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white"
          >
            Add link
          </button>
          <button
            type="button"
            onClick={() => setLinkOpen(false)}
            className="rounded-md px-2 py-1.5 text-xs font-semibold text-text/60 hover:bg-muted"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Editable area */}
      <div
        ref={ref}
        id={id}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-labelledby={id ? `${id}-label` : undefined}
        onInput={emit}
        onBlur={() => {
          saveSelection();
          emit();
        }}
        onKeyUp={refreshState}
        onMouseUp={refreshState}
        onPaste={onPaste}
        data-placeholder={placeholder}
        data-empty={empty ? "true" : "false"}
        className="rte-content max-h-[60vh] overflow-y-auto px-4 py-3 text-sm leading-relaxed text-text outline-none"
        style={{ minHeight }}
      />

      <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/20 px-3 py-1.5 text-[11px] text-text/45">
        <span>
          {err ? (
            <span className="font-medium text-destructive">{err}</span>
          ) : (
            "Tip: paste from Word or Google Docs — formatting is cleaned up automatically."
          )}
        </span>
        <span className="shrink-0">
          {words} word{words === 1 ? "" : "s"}
        </span>
      </div>
    </div>
  );
}
