// POST /api/auth/login  { email, password } -> sets the session cookie.
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { HttpError, handle } from "@/lib/http";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";

export const runtime = "nodejs";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  return handle(async () => {
    const { email, password } = loginSchema.parse(await request.json());
    const user = await prisma.user.findUnique({ where: { email } });
    // Same message for "no such user" and "wrong password", so emails cannot be probed.
    const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!user || !ok) {
      throw new HttpError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
    }
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, await signSession(user.id), sessionCookieOptions);
    return response;
  });
}
