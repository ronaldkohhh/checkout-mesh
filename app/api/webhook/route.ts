import { NextRequest, NextResponse } from "next/server";
import { updateTransferStatus } from "@/lib/db";

export const runtime = "nodejs";

/**
 * Mesh webhook receiver. This is the SOURCE OF TRUTH for transfer status.
 *
 * Per Mesh docs:
 *   - onTransferFinished (client SDK) fires when a transfer is INITIATED, not settled.
 *   - This webhook confirms the final state (succeeded / failed).
 *
 * Production TODO:
 *   - Verify the signature header per https://docs.meshconnect.com/testing/webhooks
 *   - Respond 200 fast and process async if heavy
 *   - Idempotent processing keyed on transferId
 */
export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    console.log("[webhook] received", JSON.stringify(payload));

    // The Mesh webhook payload structure can vary by event. We defensively pluck.
    const transferId =
      payload.transferId ||
      payload.id ||
      payload?.data?.transferId ||
      payload?.data?.id;

    const rawStatus: string =
      payload.status ||
      payload?.data?.status ||
      payload?.eventType ||
      "pending";

    const txHash = payload.txHash || payload?.data?.txHash;
    const errorMessage = payload.errorMessage || payload?.data?.errorMessage;

    if (!transferId) {
      return NextResponse.json({ received: true, note: "no transferId in payload" });
    }

    // Normalize Mesh's status terms to our ledger's set
    const status = normalizeStatus(rawStatus);

    await updateTransferStatus({ transferId, status, txHash, errorMessage });

    return NextResponse.json({ received: true });
  } catch (err: any) {
    console.error("[/api/webhook]", err);
    return NextResponse.json({ error: err?.message ?? "unknown error" }, { status: 500 });
  }
}

function normalizeStatus(raw: string): "succeeded" | "failed" | "pending" {
  const s = raw.toLowerCase();
  if (s.includes("succeed") || s.includes("complete") || s.includes("success")) return "succeeded";
  if (s.includes("fail") || s.includes("error")) return "failed";
  return "pending";
}
