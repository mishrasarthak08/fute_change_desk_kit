// GET  /api/projects/:id/versions -> list, newest first, no raw bytes.
// POST /api/projects/:id/versions -> multipart upload (field "file"), DESIGNER only.
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { createVersion, listVersions } from "@/lib/documents";
import { badRequest, handle } from "@/lib/http";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    return NextResponse.json({ versions: await listVersions(user, id) });
  });
}

export async function POST(request: Request, { params }: Params) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) throw badRequest("Choose a file to upload.");
    const version = await createVersion(user, id, {
      name: file.name,
      type: file.type,
      bytes: Buffer.from(await file.arrayBuffer()),
    });
    return NextResponse.json({ version }, { status: 201 });
  });
}
