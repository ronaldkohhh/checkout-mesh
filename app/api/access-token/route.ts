import { NextRequest, NextResponse } from "next/server";
import { saveAccessToken, recordTransferSubmitted } from "@/lib/db";

export const runtime = "nodejs";

/**
 * Persists the accessToken received from the SDK's onIntegrationConnected callback
 * AND/OR records a transfer that was just submitted (from onTransferFinished).
 *
 * We collapse these into one route to keep the demo simple.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // case 1: storing an access token after connection
    if (body.kind === "access_token") {
      const { userId, brokerType, brokerName, accessToken, expiresInSeconds } = body;
      if (!userId || !brokerType || !accessToken) {
        return NextResponse.json({ error: "missing fields" }, { status: 400 });
      }
      await saveAccessToken({ userId, brokerType, brokerName, accessToken, expiresInSeconds });
      return NextResponse.json({ ok: true });
    }

    // case 2: recording a transfer that was just submitted
    if (body.kind === "transfer_submitted") {
      const { transferId, transactionId, userId, amount, symbol, networkId } = body;
      if (!transferId || !userId) {
        return NextResponse.json({ error: "missing fields" }, { status: 400 });
      }
      const record = await recordTransferSubmitted({
        transferId,
        transactionId,
        userId,
        amount: amount ?? 0,
        symbol: symbol ?? "USDC",
        networkId,
      });
      return NextResponse.json({ ok: true, record });
    }

    return NextResponse.json({ error: "unknown kind" }, { status: 400 });
  } catch (err: any) {
    console.error("[/api/access-token]", err);
    return NextResponse.json({ error: err?.message ?? "unknown error" }, { status: 500 });
  }
}
