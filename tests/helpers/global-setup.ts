// Runs once before all tests: brings the test database schema up to date.
// "migrate deploy" only applies pending migrations; it never drops data or asks questions.
import { execSync } from "node:child_process";

export default function setup() {
  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL_TEST },
    stdio: "pipe",
  });
}
