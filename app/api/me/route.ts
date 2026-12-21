// GET /api/me -> the logged-in user and their organisation's branding.
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { handle } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      org: { slug: user.org.slug, name: user.org.name, branding: user.org.settings.branding },
    });
  });
}
