// POST /api/changes/:id/decision  { decision: "APPROVED" | "REJECTED", comment }
// 404 other org, 403 not an approver, 400 missing required comment, 409 already decided.
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { handle } from "@/lib/http";
import { decide } from "@/lib/review";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    return NextResponse.json({ change: await decide(user, id, body) });
  });
}
