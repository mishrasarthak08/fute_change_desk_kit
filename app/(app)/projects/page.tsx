import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { listProjectsForUser } from "@/lib/tenant";

export default async function ProjectsPage() {
  const user = await requirePageUser();
  const projects = await listProjectsForUser(user);

  return (
    <section>
      <h1 className="text-xl font-semibold">Projects</h1>
      {projects.length === 0 ? (
        <p className="mt-4 text-gray-600">No projects yet. Add one in config/organizations.json and run npm run org:sync.</p>
      ) : (
        <ul className="mt-4 divide-y border">
          {projects.map((project) => (
            <li key={project.id} className="px-4 py-3">
              <Link href={`/projects/${project.id}`} className="font-medium underline">
                {project.name}
              </Link>{" "}
              <span className="text-sm text-gray-600">({project.code})</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
