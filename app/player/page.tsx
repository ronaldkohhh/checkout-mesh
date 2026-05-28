"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  DEMO_CUSTOMER_ID,
  MERCHANT_USDC_ADDRESS,
  PRODUCT_DESCRIPTION,
  PRODUCT_NAME,
  SANDBOX_COINBASE_PASSWORD,
  SANDBOX_COINBASE_USER,
  SANDBOX_MFA_CODE,
  SHOE_PRICE_USD,
  SHOP_NAME,
} from "@/lib/demo";
import type { PortfolioSummary } from "@/lib/portfolio";

// Mesh SDK is dynamically imported inside startCheckout() because it touches
// `window` at module load time, which breaks Next.js static prerendering.

type Phase = "idle" | "linking" | "submitted" | "succeeded" | "failed";

const DEMO_USER_ID = DEMO_CUSTOMER_ID;

export default function PlayerPage() {
  const amount = SHOE_PRICE_USD;
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [lastTransfer, setLastTransfer] = useState<{
    transferId?: string;
    txHash?: string;
    amount?: number;
    symbol?: string;
  } | null>(null);

  const [portfolio, setPortfolio] = useState<PortfolioSummary | null>(null);
  const [portfolioLoading, setPortfolioLoading] = useState(false);
  const [portfolioError, setPortfolioError] = useState<string | null>(null);

  const refreshPortfolio = useCallback(async () => {
    setPortfolioLoading(true);
    setPortfolioError(null);
    try {
      const r = await fetch("/api/holdings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: DEMO_USER_ID }),
      });
      const data = await r.json();
      if (!r.ok) {
        setPortfolio(null);
        if (r.status === 404) {
          setPortfolioError(null);
          return;
        }
        setPortfolioError(data?.error ?? "Failed to load portfolio");
        return;
      }
      if (data.summary) setPortfolio(data.summary);
    } catch {
      setPortfolioError("Failed to load portfolio");
    } finally {
      setPortfolioLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPortfolio();
  }, [refreshPortfolio]);

  useEffect(() => {
    if (phase !== "submitted" || !lastTransfer?.transferId) return;
    const tid = lastTransfer.transferId;
    const iv = setInterval(async () => {
      const r = await fetch("/api/transfers", { cache: "no-store" });
      const { transfers } = await r.json();
      const me = transfers.find((t: { transferId: string }) => t.transferId === tid);
      if (me?.status === "succeeded") {
        setPhase("succeeded");
        setLastTransfer((prev) => (prev ? { ...prev, txHash: me.txHash } : prev));
        refreshPortfolio();
      } else if (me?.status === "failed") {
        setPhase("failed");
        setError(me.errorMessage ?? "Transfer failed");
      }
    }, 1500);
    return () => clearInterval(iv);
  }, [phase, lastTransfer?.transferId, refreshPortfolio]);

  const startCheckout = useCallback(async () => {
    setError(null);
    setPhase("linking");
    try {
      const tokenRes = await fetch("/api/linktoken", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: DEMO_USER_ID, amountUSD: amount }),
      });
      const tokenJson = await tokenRes.json();
      const linkToken = tokenJson?.content?.linkToken;
      if (!linkToken) throw new Error(tokenJson?.error || "Failed to mint linkToken");

      const { createLink } = await import("@meshconnect/web-link-sdk");
      const link = createLink({
        onIntegrationConnected: async (payload) => {
          const at = payload?.accessToken;
          if (at?.accountTokens?.length) {
            const acct = at.accountTokens[0];
            await fetch("/api/access-token", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                kind: "access_token",
                userId: DEMO_USER_ID,
                brokerType: at.brokerType ?? "sandboxCoinbase",
                brokerName: at.brokerName,
                accessToken: acct.accessToken,
                expiresInSeconds: at.expiresInSeconds,
              }),
            });
            refreshPortfolio();
          }
        },
        onTransferFinished: async (payload) => {
          const transferId = payload?.transferId ?? payload?.txId;
          setLastTransfer({
            transferId,
            txHash: payload?.txHash,
            amount: payload?.amount ?? amount,
            symbol: payload?.symbol ?? "USDC",
          });
          setPhase("submitted");
          await fetch("/api/access-token", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              kind: "transfer_submitted",
              transferId,
              userId: DEMO_USER_ID,
              amount: payload?.amount ?? amount,
              symbol: payload?.symbol ?? "USDC",
              networkId: payload?.networkId,
            }),
          });
        },
        onExit: (errorMessage) => {
          if (errorMessage) {
            setError(errorMessage);
            setPhase("failed");
          } else if (phase === "linking") {
            setPhase("idle");
          }
        },
      });

      link.openLink(linkToken);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "unknown error";
      setError(msg);
      setPhase("failed");
    }
  }, [amount, phase, refreshPortfolio]);

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <Header />

      <SandboxHint />

      <section className="card mt-8 overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-5">
          <div className="border-b border-ink-700 p-8 md:col-span-3 md:border-b-0 md:border-r">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone-500">
              Checkout
            </p>
            <h2 className="mt-2 font-display text-3xl tracking-tightest text-bone-50">
              {PRODUCT_NAME}
            </h2>
            <p className="mt-1 text-sm text-bone-300">{PRODUCT_DESCRIPTION}</p>

            <div className="mt-6 flex items-baseline gap-2">
              <span className="font-display text-6xl text-bone-50">${amount}</span>
              <span className="font-mono text-sm text-bone-300">USDC · Ethereum</span>
            </div>

            <dl className="mt-6 space-y-2 font-mono text-xs text-bone-500">
              <div className="flex flex-wrap gap-x-2">
                <dt className="text-bone-300">Store wallet</dt>
                <dd className="break-all text-bone-50">{MERCHANT_USDC_ADDRESS}</dd>
              </div>
              <div className="flex gap-x-2">
                <dt className="text-bone-300">Source</dt>
                <dd className="text-bone-50">Coinbase (Mesh Link UI)</dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col justify-between gap-6 p-8 md:col-span-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone-500">
                Mesh Link checkout
              </p>
              <p className="mt-2 text-sm leading-relaxed text-bone-300">
                Pay for your order with USDC on Ethereum via Coinbase. Transfer MFA:{" "}
                <code className="text-signal-400">{SANDBOX_MFA_CODE}</code>.
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <span className="chip">USDC</span>
                <span className="chip">Ethereum</span>
                <span className="chip">SmartFunding</span>
              </div>
            </div>

            <button
              onClick={startCheckout}
              disabled={phase === "linking"}
              className="btn-primary w-full"
            >
              {phase === "linking"
                ? "Opening Mesh Link…"
                : `Pay $${amount} with USDC →`}
            </button>
          </div>
        </div>
      </section>

      <PhaseDisplay phase={phase} error={error} transfer={lastTransfer} amount={amount} />

      <PortfolioSection
        portfolio={portfolio}
        loading={portfolioLoading}
        error={portfolioError}
        onRefresh={refreshPortfolio}
      />
    </main>
  );
}

function Header() {
  return (
    <header className="flex items-center justify-between">
      <Link href="/" className="flex items-center gap-3">
        <div className="h-2 w-2 rounded-full bg-signal-400" />
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-bone-300">
          {SHOP_NAME}
        </span>
      </Link>
      <Link
        href="/operator"
        className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone-300 hover:text-bone-50"
      >
        Merchant →
      </Link>
    </header>
  );
}

function SandboxHint() {
  return (
    <div className="mt-8 rounded-xl border border-signal-400/25 bg-signal-400/5 px-5 py-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-signal-400">
        Coinbase sandbox credentials (Mesh docs)
      </p>
      <p className="mt-2 text-sm text-bone-300">
        Username{" "}
        <code className="font-mono text-bone-50">{SANDBOX_COINBASE_USER}</code> · Password{" "}
        <code className="font-mono text-bone-50">{SANDBOX_COINBASE_PASSWORD}</code> · MFA (connect
        &amp; pay) <code className="font-mono text-bone-50">{SANDBOX_MFA_CODE}</code>
      </p>
    </div>
  );
}

function PortfolioSection({
  portfolio,
  loading,
  error,
  onRefresh,
}: {
  portfolio: PortfolioSummary | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}) {
  return (
    <section className="card mt-8 p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone-500">
            Your wallet
          </p>
          <h2 className="mt-2 font-display text-2xl tracking-tightest text-bone-50">
            Coinbase portfolio
          </h2>
          <p className="mt-2 max-w-xl text-sm text-bone-300">
            After you connect at checkout, we load your Coinbase balance from Mesh so you can
            see what you have available for the next pair.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="btn-secondary text-xs"
        >
          {loading ? "Refreshing…" : "Refresh portfolio"}
        </button>
      </div>

      {error && (
        <p className="mt-4 text-sm text-loss">{error}</p>
      )}

      {!portfolio && !loading && !error && (
        <p className="mt-6 text-sm text-bone-300">
          Connect Coinbase during checkout to see your holdings here.
        </p>
      )}

      {portfolio && (
        <>
          <div className="mt-6 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-ink-700 bg-ink-700 sm:grid-cols-3">
            <PortfolioStat
              label="Total"
              value={`$${formatUsd(portfolio.totalUSD)}`}
              hint={portfolio.brokerName ?? portfolio.brokerType}
            />
            <PortfolioStat
              label="Crypto"
              value={`$${formatUsd(portfolio.cryptoUSD)}`}
              hint="cryptocurrenciesValue"
            />
            <PortfolioStat
              label="Fiat"
              value={`$${formatUsd(portfolio.fiatUSD)}`}
              hint="fiatValue"
            />
          </div>

          <div className="mt-6 overflow-x-auto rounded-xl border border-ink-700">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead>
                <tr className="border-b border-ink-700 bg-ink-800/80 font-mono text-[10px] uppercase tracking-wider text-bone-500">
                  <th className="px-4 py-3">Asset</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Est. value (USD)</th>
                </tr>
              </thead>
              <tbody>
                {portfolio.positions.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-bone-300">
                      No cryptocurrency positions returned.
                    </td>
                  </tr>
                ) : (
                  portfolio.positions.map((p) => (
                    <tr
                      key={p.symbol}
                      className="border-b border-ink-700/80 last:border-0"
                    >
                      <td className="px-4 py-3">
                        <span className="font-mono text-bone-50">{p.symbol}</span>
                        <span className="ml-2 text-bone-500">{p.name}</span>
                      </td>
                      <td className="px-4 py-3 font-mono text-bone-300">
                        {formatAmount(p.amount)}
                      </td>
                      <td className="px-4 py-3 font-mono text-bone-50">
                        {p.valueUSD != null ? `$${formatUsd(p.valueUSD)}` : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function PortfolioStat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="bg-ink-900 p-5">
      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone-500">
        {label}
      </div>
      <div className="mt-1 font-display text-xl text-bone-50">{value}</div>
      <div className="mt-0.5 text-xs text-bone-500">{hint}</div>
    </div>
  );
}

function PhaseDisplay({
  phase,
  error,
  transfer,
  amount,
}: {
  phase: Phase;
  error: string | null;
  transfer: {
    transferId?: string;
    txHash?: string;
    amount?: number;
    symbol?: string;
  } | null;
  amount: number;
}) {
  if (phase === "idle" || phase === "linking") return null;
  if (phase === "failed") {
    return (
      <div className="card mt-6 border-loss/40 bg-loss/5 p-6">
        <div className="flex items-center gap-3">
          <span className="pill pill-failed">FAILED</span>
        </div>
        <p className="mt-3 text-sm text-bone-50">{error ?? "Payment failed."}</p>
      </div>
    );
  }
  if (phase === "submitted") {
    return (
      <div className="card mt-6 p-6">
        <div className="flex items-center gap-3">
          <span className="pill pill-submitted">PROCESSING</span>
          <span className="font-mono text-xs text-bone-300">
            ${amount} USDC · order placed
          </span>
        </div>
        <p className="mt-3 text-sm text-bone-300">
          Waiting for payment confirmation to {SHOP_NAME} wallet{" "}
          <code className="font-mono text-xs text-bone-50">{MERCHANT_USDC_ADDRESS}</code>.
        </p>
        {transfer?.transferId && (
          <p className="mt-2 font-mono text-xs text-bone-500">
            transferId · {transfer.transferId}
          </p>
        )}
      </div>
    );
  }
  if (phase === "succeeded") {
    return (
      <div className="card mt-6 border-win/40 bg-win/5 p-6">
        <div className="flex items-center gap-3">
          <span className="pill pill-succeeded">PAID</span>
          <span className="font-mono text-xs text-bone-300">webhook confirmed</span>
        </div>
        <p className="mt-3 text-sm text-bone-50">
          ${transfer?.amount ?? amount} {transfer?.symbol ?? "USDC"} received on Ethereum. Your{" "}
          {PRODUCT_NAME} order is confirmed — thanks for shopping at {SHOP_NAME}.
        </p>
        {transfer?.txHash && (
          <p className="mt-2 font-mono text-xs text-bone-500 break-all">
            tx · {transfer.txHash}
          </p>
        )}
      </div>
    );
  }
  return null;
}

function formatUsd(n: number) {
  return Math.round(n).toLocaleString();
}

function formatAmount(n: number) {
  if (n >= 1) return n.toLocaleString(undefined, { maximumFractionDigits: 4 });
  return n.toPrecision(4);
}
