// GET /api/alerts -> alerts for the user's department (reviewers: all).
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { listAlerts } from "@/lib/changes";
import { handle } from "@/lib/http";

export const runtime = "nodejs";

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    return NextResponse.json({ alerts: await listAlerts(user) });
  });
}
