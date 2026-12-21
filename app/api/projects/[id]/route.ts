// GET /api/projects/:id -> 404 if the project does not exist OR belongs to another org.
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { handle } from "@/lib/http";
import { assertCan } from "@/lib/permissions";
import { findProjectForUser } from "@/lib/tenant";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    assertCan(user, "viewProjects");
    const { id } = await params;
    return NextResponse.json({ project: await findProjectForUser(user, id) });
  });
}
