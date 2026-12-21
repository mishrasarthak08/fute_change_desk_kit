// GET /api/changes/:id/history -> the decision history of one change.
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getChangeHistory } from "@/lib/changes";
import { handle } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    return NextResponse.json({ decisions: await getChangeHistory(user, id) });
  });
}
