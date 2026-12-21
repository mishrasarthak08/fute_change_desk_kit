// Empties every table in the TEST database/schema so each test file starts clean.
import { prisma, parseDatabaseUrl } from "@/lib/db";

export async function resetTestDatabase() {
  const url = process.env.DATABASE_URL ?? "";
  const { schema = "public" } = parseDatabaseUrl(url);
  // Safety: only wipe a schema called "test" or a database whose name ends in _test.
  if (schema !== "test" && !new URL(url).pathname.endsWith("_test")) {
    throw new Error("Refusing to wipe a database that is not a test database.");
  }
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = ${schema} AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) return;
  const list = tables.map((t) => `"${schema}"."${t.tablename}"`).join(", ");
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} CASCADE`);
}
