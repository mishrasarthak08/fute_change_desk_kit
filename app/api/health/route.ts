// GET /api/health -> { ok, db, ai }. Public; used by Render's health check.
// Never echoes the key itself, only whether one is set.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let db: "up" | "down" = "up";
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    db = "down";
  }
  const provider = process.env.AI_PROVIDER ?? "openai";
  const ai = provider === "mock" || process.env.OPENAI_API_KEY ? "configured" : "missing";
  return NextResponse.json({ ok: db === "up", db, ai, provider }, { status: db === "up" ? 200 : 503 });
}
