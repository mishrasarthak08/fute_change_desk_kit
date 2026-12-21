// Creating users. Used by `npm run org:add-user` and by the seed.
// Passwords are hashed with bcrypt; the plain password is never stored or logged.
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { roleSchema } from "@/lib/org-config";

const BCRYPT_COST = 12;
export const MIN_PASSWORD_LENGTH = 8;

export const newUserSchema = z.object({
  orgSlug: z.string().min(1),
  email: z.email().transform((e) => e.trim().toLowerCase()),
  name: z.string().trim().min(1),
  role: roleSchema,
  password: z.string().min(MIN_PASSWORD_LENGTH, `password must be at least ${MIN_PASSWORD_LENGTH} characters`),
});

export type NewUser = z.input<typeof newUserSchema>;

async function findOrgId(slug: string) {
  const org = await prisma.organization.findUnique({ where: { slug } });
  if (!org) {
    throw new Error(`No organisation with slug "${slug}". Add it to config/organizations.json and run npm run org:sync.`);
  }
  return org.id;
}

/** Creates a new user. Fails if the email is already taken. */
export async function createUser(input: NewUser) {
  const data = newUserSchema.parse(input);
  const orgId = await findOrgId(data.orgSlug);
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new Error(`A user with email ${data.email} already exists.`);
  }
  return prisma.user.create({
    data: {
      orgId,
      email: data.email,
      name: data.name,
      role: data.role,
      passwordHash: await bcrypt.hash(data.password, BCRYPT_COST),
    },
  });
}

/** Creates the user, or updates name, role and password if the email exists. Used by the seed. */
export async function upsertUser(input: NewUser) {
  const data = newUserSchema.parse(input);
  const orgId = await findOrgId(data.orgSlug);
  const passwordHash = await bcrypt.hash(data.password, BCRYPT_COST);
  return prisma.user.upsert({
    where: { email: data.email },
    create: { orgId, email: data.email, name: data.name, role: data.role, passwordHash },
    update: { orgId, name: data.name, role: data.role, passwordHash },
  });
}
