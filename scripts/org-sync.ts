// npm run org:sync
// Validates config/organizations.json and upserts organisations and projects into the database.
import "dotenv/config";
import { prisma } from "@/lib/db";
import { syncOrganizations } from "@/lib/org-sync";

async function main() {
  const summary = await syncOrganizations();
  for (const org of summary) {
    console.log(`synced ${org.slug} (projects: ${org.projects.join(", ") || "none"})`);
  }
}

main()
  .catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
