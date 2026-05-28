/** Normalize Mesh holdings API responses for the UI. */

export type PortfolioPosition = {
  name: string;
  symbol: string;
  amount: number;
  costBasis?: number;
  valueUSD?: number;
};

export type PortfolioSummary = {
  brokerType: string;
  brokerName?: string;
  totalUSD: number;
  cryptoUSD: number;
  fiatUSD: number;
  positions: PortfolioPosition[];
};

function contentOf(resp: unknown): Record<string, unknown> | null {
  if (!resp || typeof resp !== "object") return null;
  const r = resp as Record<string, unknown>;
  const c = r.content;
  if (c && typeof c === "object") return c as Record<string, unknown>;
  return r;
}

export function parsePortfolioSummary(
  valueResp: unknown,
  holdingsResp: unknown,
  meta: { brokerType: string; brokerName?: string }
): PortfolioSummary {
  const value = contentOf(valueResp) ?? {};
  const holdings = contentOf(holdingsResp) ?? {};

  const rawPositions = holdings.cryptocurrencyPositions;
  const positions: PortfolioPosition[] = Array.isArray(rawPositions)
    ? rawPositions.map((p: Record<string, unknown>) => {
        const amount = Number(p.amount ?? 0);
        const costBasis = p.costBasis != null ? Number(p.costBasis) : undefined;
        return {
          name: String(p.name ?? p.symbol ?? ""),
          symbol: String(p.symbol ?? ""),
          amount,
          costBasis,
          valueUSD:
            costBasis != null && Number.isFinite(costBasis)
              ? amount * costBasis
              : undefined,
        };
      })
    : [];

  positions.sort((a, b) => (b.valueUSD ?? 0) - (a.valueUSD ?? 0));

  return {
    brokerType: meta.brokerType,
    brokerName: meta.brokerName,
    totalUSD: Number(value.totalValue ?? 0),
    cryptoUSD: Number(value.cryptocurrenciesValue ?? 0),
    fiatUSD: Number(value.fiatValue ?? 0),
    positions,
  };
}
