// Phase 0 safety checks: secrets stay out of git and the env template lists every variable.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const REQUIRED_ENV_NAMES = [
  "DATABASE_URL",
  "DATABASE_URL_TEST",
  "SESSION_SECRET",
  "OPENAI_API_KEY",
  "OPENAI_MODEL",
  "AI_PROVIDER",
  "AI_TIMEOUT_MS",
  "AI_MAX_CHARS",
  "SEED_PASSWORD",
  "APP_URL",
];

describe("environment template", () => {
  const example = readFileSync(".env.example", "utf8");

  it("lists every variable from SPEC section 11", () => {
    for (const name of REQUIRED_ENV_NAMES) {
      expect(example).toMatch(new RegExp(`^${name}=`, "m"));
    }
  });

  it("contains no real-looking OpenAI key", () => {
    expect(example).not.toMatch(/sk-[A-Za-z0-9]/);
  });

  it("never exposes a secret to the browser with NEXT_PUBLIC_", () => {
    // Checks variable names only (comments may mention the prefix as a warning).
    expect(example).not.toMatch(/^NEXT_PUBLIC_/m);
  });
});

describe(".gitignore", () => {
  const ignore = readFileSync(".gitignore", "utf8").split("\n");

  it("ignores every .env file except the template", () => {
    expect(ignore).toContain(".env*");
    expect(ignore).toContain("!.env.example");
  });
});
