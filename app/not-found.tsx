import { ArrowLeft, MapPinOff } from "lucide-react";
import Link from "next/link";
import { button } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <div className="max-w-md text-center">
        <MapPinOff aria-hidden className="mx-auto size-8 text-faint" strokeWidth={1.5} />
        <h1 className="mt-4 font-display text-3xl font-medium">Not found</h1>
        <p className="mt-2 text-muted">This page does not exist, or you do not have access to it.</p>
        <Link href="/projects" className={`${button.base} ${button.secondary} mt-6`}>
          <ArrowLeft aria-hidden className="size-4" /> Go to projects
        </Link>
      </div>
    </main>
  );
}
