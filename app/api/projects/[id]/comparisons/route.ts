// POST /api/projects/:id/comparisons  { fromVersionId?, toVersionId? } -> runs the AI comparison.
// Defaults to the latest two versions. DESIGNER and REVIEWER only.
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { startComparison, startComparisonSchema } from "@/lib/comparisons";
import { handle } from "@/lib/http";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    const body = startComparisonSchema.parse(await request.json().catch(() => ({})));
    return NextResponse.json({ comparison: await startComparison(user, id, body) });
  });
}
