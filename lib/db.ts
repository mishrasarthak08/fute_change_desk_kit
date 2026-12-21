// The one Prisma client the whole app uses.
//
// Prisma 7 talks to Postgres through a driver adapter (@prisma/adapter-pg).
// A `?schema=name` on the URL picks a Postgres schema: tests use `?schema=test` on the same
// server so they never touch the real data in `public`.
// In development Next.js reloads modules on every change; keeping the client on globalThis
// stops each reload from opening a new pool of database connections.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";

export function parseDatabaseUrl(raw: string) {
  const url = new URL(raw);
  const schema = url.searchParams.get("schema") ?? undefined;
  url.searchParams.delete("schema"); // the pg driver does not understand this parameter
  return { connectionString: url.toString(), schema };
}

function createClient() {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    throw new Error("DATABASE_URL is not set");
  }
  const { connectionString, schema } = parseDatabaseUrl(raw);
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }, { schema }) });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
