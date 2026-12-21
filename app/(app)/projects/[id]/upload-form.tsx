"use client";

// Upload a new version: drag a .txt file onto the zone or click to choose one.
// The server validates the file again (type, size, encoding); this only improves the experience.
import { FileUp, UploadCloud } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useToast } from "@/components/toast";
import { button, Spinner } from "@/components/ui";

export function UploadForm({ projectId }: { projectId: string }) {
  const router = useRouter();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  function onDrop(event: React.DragEvent) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (!file || !input.current) return;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.current.files = transfer.files;
    setFileName(file.name);
    setMessage(null);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage(null);
    const response = await fetch(`/api/projects/${projectId}/versions`, {
      method: "POST",
      body: new FormData(form),
    });
    const body = await response.json().catch(() => ({}));
    setBusy(false);
    if (response.ok) {
      const text = `Uploaded as version ${body.version.versionNumber}.`;
      setMessage({ ok: true, text });
      toast(text);
      form.reset();
      setFileName("");
      router.refresh();
    } else {
      const text = body.message ?? "Upload failed.";
      setMessage({ ok: false, text });
      toast(text, "error");
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-5 text-center transition-colors duration-150 focus-within:border-[var(--brand)] ${
          dragging ? "border-[var(--brand)] bg-[var(--brand-tint)]" : "border-line hover:border-faint hover:bg-sunken/50"
        }`}
      >
        <UploadCloud aria-hidden className="size-6 text-faint" strokeWidth={1.5} />
        <span className="text-sm">
          {fileName ? (
            <span className="font-medium">{fileName}</span>
          ) : (
            <>
              <span className="font-medium text-[var(--brand)]">Choose a .txt file</span> or drag it here
            </>
          )}
        </span>
        <span className="text-xs text-muted">Upload a new version (.txt). Earlier versions are never changed.</span>
        <input
          ref={input}
          name="file"
          type="file"
          accept=".txt,text/plain"
          required
          onChange={(e) => {
            setFileName(e.target.files?.[0]?.name ?? "");
            setMessage(null);
          }}
          className="sr-only"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || !fileName} className={`${button.base} ${button.primary}`}>
          {busy ? <Spinner /> : <FileUp aria-hidden className="size-4" />}
          {busy ? "Uploading..." : "Upload"}
        </button>
        {message && (
          <p role="status" className={`text-sm ${message.ok ? "text-green-800" : "text-red-700"}`}>
            {message.text}
          </p>
        )}
      </div>
    </form>
  );
}
