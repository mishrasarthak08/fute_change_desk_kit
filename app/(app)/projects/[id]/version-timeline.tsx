"use client";

// Versions as a vertical drafting line with numbered nodes, newest at the top.
// Clicking a version opens a drawer with its full text on a paper sheet.
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { PaperDrawer, PaperSheet } from "@/components/paper-drawer";

export type TimelineVersion = {
  id: string;
  versionNumber: number;
  fileName: string;
  uploadedBy: string;
  createdAt: string; // already formatted on the server
  text: string;
};

export function VersionTimeline({ projectId, versions }: { projectId: string; versions: TimelineVersion[] }) {
  const drawer = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<TimelineVersion | null>(null);

  function show(version: TimelineVersion) {
    setOpen(version);
    drawer.current?.showModal();
  }

  return (
    <>
      <ol className="relative">
        {versions.map((v, i) => (
          <li key={v.id} className="relative">
            {/* the drafting line: joins this node to the next one, so it never runs past the last */}
            {i < versions.length - 1 && (
              <span aria-hidden className="absolute top-[3.4rem] -bottom-3 left-[21px] w-px bg-[repeating-linear-gradient(to_bottom,var(--color-faint)_0_4px,transparent_4px_8px)]" />
            )}
            <button
              onClick={() => show(v)}
              className="group flex w-full items-start gap-4 rounded-lg py-3 pr-3 text-left transition-colors duration-200 hover:bg-paper"
              aria-label={`Version ${v.versionNumber}, ${v.fileName}. Open the text.`}
            >
              <span
                className={`relative flex size-[43px] shrink-0 items-center justify-center rounded-full border font-mono text-xs font-medium transition-colors duration-200 ${
                  i === 0
                    ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                    : "border-faint bg-canvas text-ink group-hover:border-[var(--brand)] group-hover:text-[var(--brand)]"
                }`}
              >
                V{v.versionNumber}
              </span>
              <span className="min-w-0 flex-1 pt-1">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="truncate font-medium">{v.fileName}</span>
                  {i === 0 && <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--brand)] uppercase">Latest</span>}
                </span>
                <span className="block text-sm text-muted">
                  {v.uploadedBy} · <span className="font-mono text-[0.92em]">{v.createdAt}</span>
                </span>
              </span>
              <span className="pt-2 text-sm font-medium text-[var(--brand)] opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                Read
              </span>
            </button>
          </li>
        ))}
      </ol>

      <PaperDrawer
        ref={drawer}
        onClose={() => setOpen(null)}
        title={open ? `Version ${open.versionNumber}` : ""}
        subtitle={
          open && (
            <>
              {open.fileName} · {open.uploadedBy} · <span className="font-mono">{open.createdAt}</span>
            </>
          )
        }
        footer={
          open && (
            <Link href={`/projects/${projectId}/versions/${open.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--brand)] hover:underline">
              Open as a page <ExternalLink aria-hidden className="size-3.5" />
            </Link>
          )
        }
      >
        {open && <PaperSheet text={open.text} />}
      </PaperDrawer>
    </>
  );
}
