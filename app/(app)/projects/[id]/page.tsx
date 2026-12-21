import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { listCurrentFacts, listVersions } from "@/lib/documents";
import { formatDate, orNotFound } from "@/lib/page-helpers";
import { can } from "@/lib/permissions";
import { findProjectForUser } from "@/lib/tenant";
import { UploadForm } from "./upload-form";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const { id } = await params;
  const project = await orNotFound(findProjectForUser(user, id));
  const [facts, versions] = await Promise.all([listCurrentFacts(user, id), listVersions(user, id)]);

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-semibold">
        {project.name} <span className="text-gray-600">({project.code})</span>
      </h1>

      <section>
        <h2 className="text-lg font-semibold">Current approved facts</h2>
        {facts.length === 0 ? (
          <p className="mt-2 text-gray-600">No approved changes yet.</p>
        ) : (
          <table className="mt-2 w-full border text-left text-sm">
            <thead className="bg-gray-100">
              <tr><th className="p-2">Field</th><th className="p-2">Value</th><th className="p-2">Updated</th></tr>
            </thead>
            <tbody>
              {facts.map((fact) => (
                <tr key={fact.id} className="border-t">
                  <td className="p-2">{fact.field}</td>
                  <td className="p-2">{fact.value}</td>
                  <td className="p-2">{formatDate(fact.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold">Versions</h2>
        {versions.length === 0 ? (
          <p className="mt-2 text-gray-600">No versions uploaded yet.</p>
        ) : (
          <table className="mt-2 w-full border text-left text-sm">
            <thead className="bg-gray-100">
              <tr><th className="p-2">Version</th><th className="p-2">File</th><th className="p-2">Uploaded by</th><th className="p-2">When</th><th className="p-2"></th></tr>
            </thead>
            <tbody>
              {versions.map((v) => (
                <tr key={v.id} className="border-t">
                  <td className="p-2">V{v.versionNumber}</td>
                  <td className="p-2">{v.fileName}</td>
                  <td className="p-2">{v.uploadedBy.name}</td>
                  <td className="p-2">{formatDate(v.createdAt)}</td>
                  <td className="p-2">
                    <Link href={`/projects/${project.id}/versions/${v.id}`} className="underline">View text</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {can(user, "uploadVersion") && <UploadForm projectId={project.id} />}
      </section>
    </div>
  );
}
