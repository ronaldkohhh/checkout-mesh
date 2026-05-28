"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SHOP_NAME } from "@/lib/demo";

type Transfer = {
  transferId: string;
  transactionId?: string;
  userId: string;
  amount: number;
  symbol: string;
  status: "initiated" | "submitted" | "succeeded" | "failed" | "pending";
  txHash?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
};

export default function OperatorPage() {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    const load = async () => {
      const r = await fetch("/api/transfers", { cache: "no-store" });
      const { transfers } = await r.json();
      setTransfers(transfers);
      setUpdatedAt(new Date());
    };
    load();
    const iv = setInterval(load, 1500);
    return () => clearInterval(iv);
  }, []);

  const stats = useMemo(() => {
    const paid = transfers.filter((t) => t.status === "succeeded");
    const revenue = paid.reduce((s, t) => s + (t.amount || 0), 0);
    const failed = transfers.filter((t) => t.status === "failed").length;
    const paidCount = paid.length;
    const inFlight = transfers.filter(
      (t) => t.status === "submitted" || t.status === "pending" || t.status === "initiated"
    ).length;
    const conv =
      transfers.length > 0 ? Math.round((paidCount / transfers.length) * 100) : null;
    return { revenue, paidCount, failed, inFlight, conv };
  }, [transfers]);

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <header className="flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <div className="h-2 w-2 rounded-full bg-signal-400" />
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-bone-300">
            {SHOP_NAME} · Merchant
          </span>
        </Link>
        <div className="flex items-center gap-4">
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone-500">
            {updatedAt
              ? `Updated · ${updatedAt.toLocaleTimeString()}`
              : "Loading…"}
          </span>
          <Link
            href="/player"
            className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone-300 hover:text-bone-50"
          >
            ← Shop
          </Link>
        </div>
      </header>

      <section className="mt-12">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-signal-400">
          Store back-office
        </p>
        <h1 className="mt-3 font-display text-5xl tracking-tightest text-bone-50 md:text-6xl">
          Orders &amp; payments.
        </h1>
        <p className="mt-3 max-w-xl text-bone-300">
          Live view of shoe purchases paid in USDC on Ethereum. An order moves to{" "}
          <span className="text-bone-50">PAID</span> only when Mesh webhooks confirm
          settlement — not when the customer closes the Link modal.
        </p>
      </section>

      <section className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-ink-700 bg-ink-700 md:grid-cols-4">
        <Stat label="Revenue" value={`$${stats.revenue.toLocaleString()}`} sub="paid · USDC" />
        <Stat label="Orders paid" value={`${stats.paidCount}`} sub="lifetime" />
        <Stat label="Processing" value={`${stats.inFlight}`} sub="awaiting webhook" />
        <Stat
          label="Paid rate"
          value={stats.conv === null ? "—" : `${stats.conv}%`}
          sub="paid / attempted"
          accent
        />
      </section>

      <section className="mt-12 card overflow-hidden">
        <div className="flex items-center justify-between border-b border-ink-700 px-6 py-4">
          <h2 className="font-display text-xl tracking-tightest text-bone-50">
            Recent orders
          </h2>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-bone-500">
            polling · 1.5s
          </span>
        </div>

        {transfers.length === 0 ? (
          <Empty />
        ) : (
          <div className="divide-y divide-ink-700">
            {transfers.map((t) => (
              <Row key={t.transferId} t={t} />
            ))}
          </div>
        )}
      </section>

      <footer className="mt-16 border-t border-ink-700 pt-8 font-mono text-[11px] uppercase tracking-[0.2em] text-bone-500">
        {SHOP_NAME} merchant · Mesh sandbox
      </footer>
    </main>
  );
}

function Stat({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub: string;
  accent?: boolean;
}) {
  return (
    <div className="bg-ink-900 p-6">
      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone-500">
        {label}
      </div>
      <div
        className={`mt-2 font-display text-3xl tracking-tightest ${
          accent ? "text-signal-400" : "text-bone-50"
        }`}
      >
        {value}
      </div>
      <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-bone-500">
        {sub}
      </div>
    </div>
  );
}

function Row({ t }: { t: Transfer }) {
  return (
    <div className="grid grid-cols-12 items-center gap-4 px-6 py-4 transition-colors hover:bg-ink-800/40">
      <div className="col-span-2">
        <StatusPill status={t.status} />
      </div>
      <div className="col-span-3 font-mono text-xs text-bone-300">
        {t.transactionId ?? t.transferId.slice(0, 18) + "…"}
      </div>
      <div className="col-span-2 text-sm">
        <span className="text-bone-50">${t.amount?.toLocaleString() ?? "—"}</span>{" "}
        <span className="font-mono text-xs text-bone-500">{t.symbol}</span>
      </div>
      <div className="col-span-3 font-mono text-[11px] text-bone-500">
        {t.userId}
      </div>
      <div className="col-span-2 text-right font-mono text-[11px] text-bone-500">
        {new Date(t.updatedAt).toLocaleTimeString()}
      </div>
      {t.errorMessage && (
        <div className="col-span-12 mt-1 font-mono text-[11px] text-loss">
          {t.errorMessage}
        </div>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: Transfer["status"] }) {
  if (status === "succeeded")
    return <span className="pill pill-succeeded">PAID</span>;
  if (status === "submitted")
    return <span className="pill pill-submitted">PROCESSING</span>;
  if (status === "failed") return <span className="pill pill-failed">FAILED</span>;
  return <span className="pill pill-pending">{status.toUpperCase()}</span>;
}

function Empty() {
  return (
    <div className="px-6 py-16 text-center">
      <p className="font-display text-2xl tracking-tightest text-bone-50">
        No orders yet.
      </p>
      <p className="mt-2 text-sm text-bone-300">
        Complete a purchase in the{" "}
        <Link href="/player" className="text-signal-400 underline underline-offset-4">
          shop
        </Link>
        . It will show up here within seconds.
      </p>
    </div>
  );
}
