import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PaperSheet } from "@/components/paper-drawer";
import { Mono, PageHeader } from "@/components/ui";
import { requirePageUser } from "@/lib/auth";
import { getVersion } from "@/lib/documents";
import { formatDate, orNotFound } from "@/lib/page-helpers";

export default async function VersionPage({ params }: { params: Promise<{ id: string; vid: string }> }) {
  const user = await requirePageUser();
  const { id, vid } = await params;
  const version = await orNotFound(getVersion(user, id, vid));

  return (
    <>
      <Link href={`/projects/${id}`} className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors duration-200 hover:text-ink">
        <ArrowLeft aria-hidden className="size-4" /> Back to project
      </Link>
      <PageHeader
        eyebrow={version.fileName}
        title={`Version ${version.versionNumber}`}
        description={
          <>
            Uploaded by {version.uploadedBy.name}, <Mono>{formatDate(version.createdAt)}</Mono>
          </>
        }
      />
      <PaperSheet text={version.extractedText} className="max-w-3xl" />
    </>
  );
}
