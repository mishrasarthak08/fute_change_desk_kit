// GET /api/comparisons/:id -> status and change items. DESIGNER and REVIEWER only.
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getComparison } from "@/lib/comparisons";
import { handle } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    return NextResponse.json({ comparison: await getComparison(user, id) });
  });
}
