"use client";

// Vertical timeline of versions, newest first. "View text" opens a side drawer built on the
// native <dialog> element, which gives focus trapping and Escape-to-close for free.
import { ExternalLink, FileText, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

export type TimelineVersion = {
  id: string;
  versionNumber: number;
  fileName: string;
  uploadedBy: string;
  createdAt: string; // already formatted on the server
  text: string;
};

export function VersionTimeline({ projectId, versions }: { projectId: string; versions: TimelineVersion[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<TimelineVersion | null>(null);

  function show(version: TimelineVersion) {
    setOpen(version);
    dialog.current?.showModal();
  }

  return (
    <>
      <ol className="relative">
        {versions.map((v, i) => (
          <li key={v.id} className="relative flex gap-4 pb-6 last:pb-0">
            {i < versions.length - 1 && <span aria-hidden className="absolute top-6 bottom-0 left-[11px] w-px bg-line" />}
            <span
              aria-hidden
              className={`relative mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${
                i === 0 ? "border-[var(--brand)] bg-[var(--brand)]" : "border-line bg-surface"
              }`}
            >
              <span className={`size-1.5 rounded-full ${i === 0 ? "bg-white" : "bg-faint"}`} />
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-4 gap-y-1">
              <div className="min-w-0">
                <p className="font-medium">
                  Version {v.versionNumber}
                  {i === 0 && <span className="ml-2 text-xs font-medium text-[var(--brand)]">Latest</span>}
                </p>
                <p className="truncate text-sm text-muted">{v.fileName}</p>
                <p className="text-sm text-muted">
                  {v.uploadedBy} · {v.createdAt}
                </p>
              </div>
              <button
                onClick={() => show(v)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-[var(--brand)] transition-colors duration-150 hover:bg-[var(--brand-tint)]"
              >
                <FileText aria-hidden className="size-4" />
                View text
              </button>
            </div>
          </li>
        ))}
      </ol>

      <dialog
        ref={dialog}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        aria-labelledby="version-drawer-title"
        className="m-0 ml-auto h-dvh max-h-none w-full max-w-xl bg-surface p-0 text-ink shadow-raised backdrop:bg-ink/30"
      >
        {open && (
          <div className="flex h-full flex-col">
            <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
              <div>
                <h2 id="version-drawer-title" className="font-display text-xl font-medium">
                  Version {open.versionNumber}
                </h2>
                <p className="mt-0.5 text-sm text-muted">
                  {open.fileName} · {open.uploadedBy} · {open.createdAt}
                </p>
              </div>
              <button onClick={() => dialog.current?.close()} aria-label="Close" className="rounded-lg p-1.5 text-muted transition-colors duration-150 hover:bg-sunken hover:text-ink">
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto px-6 py-5 font-sans text-[15px] leading-relaxed whitespace-pre-wrap">{open.text}</pre>
            <div className="border-t border-line px-6 py-4">
              <Link href={`/projects/${projectId}/versions/${open.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--brand)] hover:underline">
                Open as a page
                <ExternalLink aria-hidden className="size-3.5" />
              </Link>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
