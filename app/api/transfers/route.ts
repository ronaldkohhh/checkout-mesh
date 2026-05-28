import { NextResponse } from "next/server";
import { listTransfers } from "@/lib/db";

export const runtime = "nodejs";
// don't cache — the operator dashboard polls this
export const dynamic = "force-dynamic";

export async function GET() {
  const transfers = await listTransfers();
  return NextResponse.json({ transfers });
}
