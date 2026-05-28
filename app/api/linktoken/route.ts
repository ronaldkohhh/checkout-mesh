import { NextRequest, NextResponse } from "next/server";
import { createLinkToken } from "@/lib/mesh";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, amountUSD, transactionId, integrationId } = body ?? {};

    if (!userId || typeof amountUSD !== "number") {
      return NextResponse.json(
        { error: "userId and numeric amountUSD are required" },
        { status: 400 }
      );
    }

    const result = await createLinkToken({
      userId,
      amountUSD,
      transactionId,
      integrationId: integrationId || process.env.MESH_COINBASE_INTEGRATION_ID || undefined,
      restrictMultipleAccounts: true,
    });

    // Mesh returns { content: { linkToken: '...' }, status, message }
    return NextResponse.json(result);
  } catch (err: any) {
    console.error("[/api/linktoken]", err);
    return NextResponse.json({ error: err?.message ?? "unknown error" }, { status: 500 });
  }
}
