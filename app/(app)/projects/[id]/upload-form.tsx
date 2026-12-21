"use client";

// Upload a new version: drag a .txt file onto the drafting frame or click to choose one.
// The server validates the file again (type, size, encoding); this only improves the experience.
import { CircleAlert, FileText, FileUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useToast } from "@/components/toast";
import { button, Spinner } from "@/components/ui";

export function UploadForm({ projectId }: { projectId: string }) {
  const router = useRouter();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  function choose(chosen: File | undefined) {
    setFile(chosen ? { name: chosen.name, size: chosen.size } : null);
    setMessage(null);
  }

  function onDrop(event: React.DragEvent) {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files[0];
    if (!dropped || !input.current) return;
    const transfer = new DataTransfer();
    transfer.items.add(dropped);
    input.current.files = transfer.files;
    choose(dropped);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage(null);
    const response = await fetch(`/api/projects/${projectId}/versions`, { method: "POST", body: new FormData(form) });
    const body = await response.json().catch(() => ({}));
    setBusy(false);
    if (response.ok) {
      const text = `Uploaded as version ${body.version.versionNumber}.`;
      setMessage({ ok: true, text });
      toast(text);
      form.reset();
      setFile(null);
      router.refresh();
    } else {
      const text = body.message ?? "Upload failed.";
      setMessage({ ok: false, text });
      toast(text, "error");
    }
  }

  const failed = message && !message.ok;

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`relative flex cursor-pointer items-center gap-4 rounded-xl border border-dashed px-5 py-4 transition-colors duration-200 focus-within:border-[var(--brand)] ${
          dragging
            ? "border-[var(--brand)] bg-[var(--brand-tint)]"
            : failed
              ? "border-red-400 bg-red-50/60"
              : "border-faint/70 hover:border-[var(--brand)] hover:bg-paper"
        }`}
      >
        {/* drafting corner ticks */}
        <span aria-hidden className="absolute -top-px -left-px size-3 border-t border-l border-ink/40" />
        <span aria-hidden className="absolute -right-px -bottom-px size-3 border-r border-b border-ink/40" />
        {file ? <FileText aria-hidden className="size-5 shrink-0 text-[var(--brand)]" /> : <FileUp aria-hidden className="size-5 shrink-0 text-faint" />}
        <span className="min-w-0 flex-1 text-sm">
          {file ? (
            <>
              <span className="block truncate font-medium">{file.name}</span>
              <span className="font-mono text-xs text-muted">{(file.size / 1024).toFixed(1)} KB · ready to upload</span>
            </>
          ) : (
            <>
              <span className="block">
                <span className="font-medium text-[var(--brand)]">Choose a .txt file</span> or drop it here
              </span>
              <span className="text-xs text-muted">Upload a new version (.txt). Earlier versions are never changed.</span>
            </>
          )}
        </span>
        <input ref={input} name="file" type="file" accept=".txt,text/plain" required onChange={(e) => choose(e.target.files?.[0])} className="sr-only" />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || !file} className={`${button.base} ${button.primary}`}>
          {busy ? <Spinner /> : <FileUp aria-hidden className="size-4" />}
          {busy ? "Uploading..." : "Upload"}
        </button>
        {message && (
          <p role="status" className={`flex items-center gap-1.5 text-sm ${message.ok ? "text-green-800" : "text-red-700"}`}>
            {!message.ok && <CircleAlert aria-hidden className="size-4" />}
            {message.text}
          </p>
        )}
      </div>
    </form>
  );
}
