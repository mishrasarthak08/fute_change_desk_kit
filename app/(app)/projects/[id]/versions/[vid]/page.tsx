import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { getVersion } from "@/lib/documents";
import { formatDate, orNotFound } from "@/lib/page-helpers";
import { Card, PageHeader } from "@/components/ui";

export default async function VersionPage({ params }: { params: Promise<{ id: string; vid: string }> }) {
  const user = await requirePageUser();
  const { id, vid } = await params;
  const version = await orNotFound(getVersion(user, id, vid));

  return (
    <>
      <Link href={`/projects/${id}`} className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors duration-150 hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" /> Back to project
      </Link>
      <PageHeader
        title={`Version ${version.versionNumber}`}
        description={`${version.fileName} · uploaded by ${version.uploadedBy.name}, ${formatDate(version.createdAt)}`}
      />
      <Card className="p-8">
        <pre className="max-w-[70ch] font-sans text-[15px] leading-relaxed whitespace-pre-wrap">{version.extractedText}</pre>
      </Card>
    </>
  );
}
