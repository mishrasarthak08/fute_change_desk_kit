// POST /api/comparisons/:id/retry -> re-runs a FAILED comparison.
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { retryComparison } from "@/lib/comparisons";
import { handle } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    return NextResponse.json({ comparison: await retryComparison(user, id) });
  });
}
