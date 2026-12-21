import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { getVersion } from "@/lib/documents";
import { formatDate, orNotFound } from "@/lib/page-helpers";

export default async function VersionPage({ params }: { params: Promise<{ id: string; vid: string }> }) {
  const user = await requirePageUser();
  const { id, vid } = await params;
  const version = await orNotFound(getVersion(user, id, vid));

  return (
    <section>
      <Link href={`/projects/${id}`} className="text-sm underline">Back to project</Link>
      <h1 className="mt-2 text-xl font-semibold">
        Version {version.versionNumber}: {version.fileName}
      </h1>
      <p className="text-sm text-gray-600">
        Uploaded by {version.uploadedBy.name}, {formatDate(version.createdAt)}
      </p>
      <pre className="mt-4 whitespace-pre-wrap border bg-gray-50 p-4 text-sm">{version.extractedText}</pre>
    </section>
  );
}
