// npm run seed
// Syncs organisations, creates the demo users and adds Beta V1. Safe to re-run.
import "dotenv/config";
import { prisma } from "@/lib/db";
import { seedDemoData } from "@/lib/seed";
import { MIN_PASSWORD_LENGTH } from "@/lib/users";

async function main() {
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Set SEED_PASSWORD (at least ${MIN_PASSWORD_LENGTH} characters) in .env before seeding.`);
  }
  const result = await seedDemoData(password);
  console.log(`organisations: ${result.orgs.map((o) => o.slug).join(", ")}`);
  console.log(`users: ${result.users}`);
  console.log(`beta version 1: ${result.betaVersion}`);
}

main()
  .catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
