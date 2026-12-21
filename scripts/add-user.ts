// npm run org:add-user -- --org beta --email x@beta.test --role REVIEWER --name "X"
// The password comes from SEED_PASSWORD in the environment, or is asked for at the prompt.
// It is never passed as a command-line flag, so it does not end up in shell history.
import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { prisma } from "@/lib/db";
import { ROLES } from "@/lib/org-config";
import { createUser } from "@/lib/users";

async function askPassword() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question("Password for the new user: ");
  rl.close();
  return answer;
}

async function main() {
  const { values } = parseArgs({
    options: {
      org: { type: "string" },
      email: { type: "string" },
      role: { type: "string" },
      name: { type: "string" },
    },
  });
  if (!values.org || !values.email || !values.role || !values.name) {
    throw new Error(
      `Usage: npm run org:add-user -- --org <slug> --email <email> --role <${ROLES.join("|")}> --name "<name>"`,
    );
  }

  const password = process.env.SEED_PASSWORD || (await askPassword());
  const user = await createUser({
    orgSlug: values.org,
    email: values.email,
    role: values.role as (typeof ROLES)[number],
    name: values.name,
    password,
  });
  console.log(`created ${user.email} (${user.role}) in ${values.org}`);
}

main()
  .catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
