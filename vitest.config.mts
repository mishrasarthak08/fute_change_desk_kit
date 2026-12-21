import { defineConfig } from "vitest/config";
import "dotenv/config";

// Tests always run against the separate test database, never the dev database.
const testDatabaseUrl = process.env.DATABASE_URL_TEST;
if (!testDatabaseUrl || testDatabaseUrl === process.env.DATABASE_URL) {
  throw new Error("Set DATABASE_URL_TEST in .env to a separate database (tests wipe it).");
}

export default defineConfig({
  resolve: {
    alias: {
      "@": import.meta.dirname,
      // "server-only" throws outside Next.js; in tests it is replaced by an empty module.
      "server-only": `${import.meta.dirname}/tests/helpers/empty.ts`,
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: { DATABASE_URL: testDatabaseUrl },
    // Applies migrations to the test database once before any test file runs.
    globalSetup: ["tests/helpers/global-setup.ts"],
    // Test files share one test database, so run them one at a time.
    fileParallelism: false,
    // bcrypt hashing in the seed takes a moment.
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
