import Link from "next/link";
import {
  PRODUCT_DESCRIPTION,
  PRODUCT_NAME,
  SHOE_PRICE_USD,
  SHOP_NAME,
  SHOP_TAGLINE,
} from "@/lib/demo";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-16 md:py-24">
      <header className="mb-20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-2.5 w-2.5 rounded-full bg-signal-400" />
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-bone-300">
            {SHOP_NAME} · Sandbox
          </span>
        </div>
        <span className="chip">Powered by Mesh Link</span>
      </header>

      <section className="grid grid-cols-1 gap-16 md:grid-cols-12">
        <div className="md:col-span-7">
          <p className="mb-6 font-mono text-xs uppercase tracking-[0.2em] text-signal-400">
            {SHOP_TAGLINE}
          </p>
          <h1 className="font-display text-5xl leading-[0.95] tracking-tightest text-bone-50 md:text-7xl">
            Buy shoes with crypto,
            <br />
            <em className="text-signal-400">without leaving checkout.</em>
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-bone-300">
            {SHOP_NAME} is a demo sneaker shop. Pay with USDC on Ethereum from your Coinbase
            account through embedded Mesh Link — SmartFunding converts whatever you hold into
            USDC, and webhooks confirm when your order is actually paid.
          </p>

          <div className="mt-12 flex flex-wrap gap-3">
            <Link href="/player" className="btn-primary">
              Shop Classic Runner · ${SHOE_PRICE_USD} →
            </Link>
            <Link href="/operator" className="btn-secondary">
              Merchant orders
            </Link>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-ink-700 bg-ink-700 sm:grid-cols-3">
            <Stat label="Checkout" value="Mesh Link" hint="Embedded Coinbase" />
            <Stat label="Settlement" value="USDC" hint="Ethereum mainnet" />
            <Stat label="Conversion" value="SmartFunding" hint="Pay with any held asset" />
          </div>
        </div>

        <aside className="md:col-span-5">
          <div className="card overflow-hidden">
            <div className="border-b border-ink-700 bg-ink-800/50 px-8 py-10">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone-500">
                Featured
              </p>
              <h2 className="mt-2 font-display text-3xl tracking-tightest text-bone-50">
                {PRODUCT_NAME}
              </h2>
              <p className="mt-1 text-sm text-bone-300">{PRODUCT_DESCRIPTION}</p>
              <p className="mt-6 font-display text-4xl text-signal-400">${SHOE_PRICE_USD}</p>
            </div>
            <div className="p-8">
              <h3 className="font-display text-xl tracking-tightest text-bone-50">
                How checkout works
              </h3>
              <ol className="mt-6 space-y-5 text-sm text-bone-300">
                <Step n={1}>
                  Add <span className="text-bone-50">{PRODUCT_NAME}</span> to cart and open Mesh
                  Link. Connect Coinbase sandbox (MFA{" "}
                  <code className="font-mono text-signal-400">123456</code>).
                </Step>
                <Step n={2}>
                  Pay <span className="text-bone-50">${SHOE_PRICE_USD} USDC</span> on Ethereum.
                  SmartFunding covers you if you hold ETH or BTC instead.
                </Step>
                <Step n={3}>
                  Order shows <span className="pill pill-submitted">PROCESSING</span> until the
                  Mesh webhook confirms payment.
                </Step>
                <Step n={4}>
                  Status flips to <span className="pill pill-succeeded">PAID</span>. The merchant
                  dashboard updates in real time.
                </Step>
                <Step n={5}>
                  Your linked Coinbase portfolio appears on the shop page for future purchases.
                </Step>
              </ol>
              <Link href="/player" className="btn-primary mt-8 w-full text-center">
                Buy now →
              </Link>
            </div>
          </div>

          <p className="mt-6 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-bone-500">
            Sandbox only · No real funds move
          </p>
        </aside>
      </section>

      <footer className="mt-32 flex flex-wrap items-center justify-between gap-4 border-t border-ink-700 pt-8 font-mono text-[11px] uppercase tracking-[0.2em] text-bone-500">
        <span>{SHOP_NAME} · Built on Mesh sandbox</span>
        <span>v0.2.0</span>
      </footer>
    </main>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="bg-ink-900 p-6">
      <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-bone-500">
        {label}
      </div>
      <div className="mt-2 font-display text-2xl tracking-tightest text-bone-50">{value}</div>
      <div className="mt-1 text-xs text-bone-300">{hint}</div>
    </div>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="mt-0.5 font-mono text-xs text-signal-400">0{n}</span>
      <span className="flex-1 leading-relaxed">{children}</span>
    </li>
  );
}
