// GET /api/projects/:id/current -> the project's approved facts.
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { listCurrentFacts } from "@/lib/documents";
import { handle } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    return NextResponse.json({ facts: await listCurrentFacts(user, id) });
  });
}
