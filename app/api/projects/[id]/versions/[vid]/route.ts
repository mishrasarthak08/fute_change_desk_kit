// GET /api/projects/:id/versions/:vid -> one version including its text.
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getVersion } from "@/lib/documents";
import { handle } from "@/lib/http";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; vid: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id, vid } = await params;
    return NextResponse.json({ version: await getVersion(user, id, vid) });
  });
}
