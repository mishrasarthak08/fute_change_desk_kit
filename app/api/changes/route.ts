// GET /api/changes?status=&projectId=&department= -> change items in the user's org.
// Marketing/Sales only ever get APPROVED ones.
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { listChanges } from "@/lib/changes";
import { handle } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser();
    const filters = Object.fromEntries(new URL(request.url).searchParams);
    return NextResponse.json({ changes: await listChanges(user, filters) });
  });
}
