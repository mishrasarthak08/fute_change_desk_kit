"use client";

// A right-side drawer built on the native <dialog> element (focus trap and Escape to close
// come for free). Used to read a document version on a "paper sheet".
import { X } from "lucide-react";
import { forwardRef } from "react";

type Props = { title: React.ReactNode; subtitle?: React.ReactNode; footer?: React.ReactNode; onClose?: () => void; children: React.ReactNode };

export const PaperDrawer = forwardRef<HTMLDialogElement, Props>(function PaperDrawer({ title, subtitle, footer, onClose, children }, ref) {
  const close = (e: React.SyntheticEvent) => (e.currentTarget.closest("dialog") as HTMLDialogElement | null)?.close();
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      aria-labelledby="drawer-title"
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-2xl bg-canvas p-0 text-ink shadow-float [&[open]]:animate-drawer-in"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <h2 id="drawer-title" className="font-display text-2xl font-normal">
              {title}
            </h2>
            {subtitle && <div className="mt-1 text-sm text-muted">{subtitle}</div>}
          </div>
          <button onClick={close} aria-label="Close" className="rounded-lg p-1.5 text-muted transition-colors duration-200 hover:bg-sunken hover:text-ink">
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-6">{children}</div>
        {footer && <div className="border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </dialog>
  );
});

/** Document text set in mono on a sheet of paper with a hairline margin rule. */
export function PaperSheet({ text, className = "", children }: { text?: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={`relative rounded-lg border border-line bg-paper px-7 py-6 shadow-[0_1px_0_rgb(20_19_15/0.04)] ${className}`}>
      <span aria-hidden className="absolute inset-y-0 left-4 w-px bg-red-300/40" />
      <div className="font-mono text-[13px] leading-[1.9] whitespace-pre-wrap">{children ?? text}</div>
    </div>
  );
}
