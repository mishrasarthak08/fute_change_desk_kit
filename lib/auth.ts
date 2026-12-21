// Who is logged in. Every API route and every protected page starts with requireUser().
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { unauthorized } from "@/lib/http";
import { getOrgSettings, type OrgSettings } from "@/lib/org-config";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import type { Role } from "@/lib/generated/prisma/enums";

export type SessionUser = {
  id: string;
  orgId: string;
  role: Role;
  name: string;
  email: string;
  org: { id: string; slug: string; name: string; settings: OrgSettings };
};

/** Turns a session token into the current user, loaded fresh from the database. 401 if invalid. */
export async function userFromToken(token: string | undefined): Promise<SessionUser> {
  const userId = await verifySession(token);
  if (!userId) throw unauthorized();

  const user = await prisma.user.findUnique({ where: { id: userId }, include: { org: true } });
  if (!user) throw unauthorized(); // deleted users are locked out straight away

  return {
    id: user.id,
    orgId: user.orgId,
    role: user.role,
    name: user.name,
    email: user.email,
    org: {
      id: user.org.id,
      slug: user.org.slug,
      name: user.org.name,
      settings: getOrgSettings(user.org),
    },
  };
}

/** Reads the session cookie of the current request. Throws a 401 HttpError if not logged in. */
export async function requireUser(): Promise<SessionUser> {
  const cookieStore = await cookies();
  return userFromToken(cookieStore.get(SESSION_COOKIE)?.value);
}

/** Same as requireUser but returns null instead of throwing (used by pages to redirect). */
export async function currentUser(): Promise<SessionUser | null> {
  try {
    return await requireUser();
  } catch {
    return null;
  }
}

/** For pages: the logged-in user, or a redirect to /login. Layout and page render in parallel, so each page calls this too. */
export async function requirePageUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}
