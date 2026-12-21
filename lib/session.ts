// The session is a signed JWT (HS256, signed with SESSION_SECRET) in an httpOnly cookie.
// It holds only the user id. Everything else (org, role) is loaded fresh from the database
// on each request, so a deleted user or a role change takes effect immediately.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "cd_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8; // 8 hours

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(userId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(secretKey());
}

/** Returns the user id from a valid token, or null if missing, expired or tampered with. */
export async function verifySession(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true, // JavaScript in the browser cannot read it
  sameSite: "lax" as const, // not sent on cross-site POSTs (CSRF defence)
  secure: process.env.NODE_ENV === "production", // HTTPS only in production
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS,
};
