// GET /api/projects -> projects of the user's own organisation only.
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { handle } from "@/lib/http";
import { assertCan } from "@/lib/permissions";
import { listProjectsForUser } from "@/lib/tenant";

export const runtime = "nodejs";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    assertCan(user, "viewProjects");
    return NextResponse.json({ projects: await listProjectsForUser(user) });
  });
}
