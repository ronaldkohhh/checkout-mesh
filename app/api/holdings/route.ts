import { NextRequest, NextResponse } from "next/server";
import { getHoldingsValue, getHoldings } from "@/lib/mesh";
import { getAccessToken } from "@/lib/db";
import { parsePortfolioSummary } from "@/lib/portfolio";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { userId, brokerType } = await req.json();
    if (!userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }

    const token = await getAccessToken(userId, brokerType);
    if (!token) {
      return NextResponse.json(
        { error: "No access token on file for this user. Connect via Mesh Link first." },
        { status: 404 }
      );
    }

    const [valueResp, holdingsResp] = await Promise.all([
      getHoldingsValue({ authToken: token.accessToken, type: token.brokerType }),
      getHoldings({ authToken: token.accessToken, type: token.brokerType }),
    ]);

    const summary = parsePortfolioSummary(valueResp, holdingsResp, {
      brokerType: token.brokerType,
      brokerName: token.brokerName,
    });

    return NextResponse.json({
      brokerType: token.brokerType,
      brokerName: token.brokerName,
      summary,
      value: valueResp,
      holdings: holdingsResp,
    });
  } catch (err: any) {
    console.error("[/api/holdings]", err);
    return NextResponse.json({ error: err?.message ?? "unknown error" }, { status: 500 });
  }
}
