# SoleShift — Shoe shop checkout powered by Mesh

A sandbox demo: **SoleShift** is a fictional sneaker store where customers pay with USDC on Ethereum via embedded Mesh Link (Coinbase sandbox), and the merchant sees orders settle via webhooks.

**The pitch:** Shoppers want to pay in crypto without copy-pasting wallet addresses. This demo collapses checkout into one Link flow, auto-converts held assets into USDC via **SmartFunding**, and treats Mesh **webhooks** — not the client SDK callback — as payment confirmation.

> **Scenario:** Buy the **Classic Runner** for **$50** (USDC on Ethereum) from a connected Coinbase sandbox account. Payment goes to the store wallet `0x0Ff0000f0A0f0000F0F000000000ffFf00f0F0f0`.  
> Sandbox login: username `Mesh`, password `Pass123`, MFA `123456` (connect & pay).

---

## What's in here

| Surface          | Where                           | What it does                                        |
| ---------------- | ------------------------------- | --------------------------------------------------- |
| Landing          | `app/page.tsx`                  | Shop home, featured product, links to checkout      |
| Shop / checkout  | `app/player/page.tsx`           | $50 USDC payment via Link + Coinbase portfolio      |
| Merchant dash    | `app/operator/page.tsx`         | Live order ledger, polls every 1.5s               |
| LinkToken mint   | `app/api/linktoken/route.ts`    | Server-only; secret never leaves backend            |
| Holdings         | `app/api/holdings/route.ts`     | `/holdings/value` + `/holdings/get` from Mesh       |
| Webhook receiver | `app/api/webhook/route.ts`      | Payment confirmation source of truth                |
| Transfers list   | `app/api/transfers/route.ts`    | Reads the local JSON ledger                         |
| Token / submit   | `app/api/access-token/route.ts` | Persists accessToken + records order submission     |

---

## Design notes (Mesh best practices)

1. **`X-Client-Secret` never reaches the browser.** `/api/linktoken` mints the single-use `linkToken` server-side (`lib/mesh.ts`).

2. **SmartFunding enabled.** `fundingOptions: { enabled: true }` — shoppers can pay even if they hold ETH/BTC instead of USDC.

3. **Webhooks are the source of truth.** `onTransferFinished` means initiated; the shop shows **PROCESSING** until `/api/webhook` confirms **PAID**.

4. **`onExit` + `errorMessage`** is the primary error path for failed checkouts.

5. **`restrictMultipleAccounts: true`** — one Coinbase connection per checkout session.

---

## Setup

### 1. Mesh sandbox account

Get sandbox API keys from the [Mesh dashboard](https://dashboard.meshconnect.com/login).

Add your local dev URL (e.g. `http://localhost:3000` or `:3001`) to **Allowed Link URLs**.

### 2. Fetch Ethereum `networkId` and Coinbase `integrationId`

```bash
curl -s https://sandbox-integration-api.meshconnect.com/api/v1/transfers/managed/networks \
  -H "X-Client-Id: $MESH_CLIENT_ID" \
  -H "X-Client-Secret: $MESH_CLIENT_SECRET" \
  | jq '.content.networks[] | select(.name=="Ethereum") | {id, name}'
```

```bash
curl -s https://sandbox-integration-api.meshconnect.com/api/v1/transfers/managed/integrations \
  -H "X-Client-Id: $MESH_CLIENT_ID" \
  -H "X-Client-Secret: $MESH_CLIENT_SECRET" \
  | jq '.content.integrations[] | select(.name | test("Coinbase"; "i")) | {id, name, type}'
```

Use the **`sandboxCoinbase`** integration id for `MESH_COINBASE_INTEGRATION_ID`.

### 3. Configure environment

```bash
cp .env.example .env
# fill in MESH_CLIENT_ID, MESH_CLIENT_SECRET, MESH_ETH_NETWORK_ID,
# MESH_COINBASE_INTEGRATION_ID
```

### 4. Install & run

```bash
npm install
npm run dev
```

Open the URL Next prints (e.g. `http://localhost:3001` if port 3000 is busy).

### Checkout & portfolio demo

1. **`/player`** — Click **Pay $50 with USDC** → Mesh Link → `Mesh` / `Pass123` / MFA `123456`.
2. After connecting, **Coinbase portfolio** loads on the same page via `/api/holdings`.
3. **`/operator`** — Merchant view of orders (PROCESSING → PAID when webhook lands).

### Webhooks (ngrok)

```bash
ngrok http 3001
```

Register `https://<ngrok-host>/api/webhook` in the Mesh dashboard. Without this, orders stay **PROCESSING**.

---

## Demo script (~7 minutes)

**0:00 — Frame.** SoleShift sells shoes; checkout is embedded Mesh Link paying USDC on Ethereum.

**1:00 — Shop.** Buy Classic Runner ($50). Connect Coinbase sandbox (MFA `123456`). Pay (MFA again). Call out SmartFunding.

**3:00 — Processing vs paid.** Shop shows **PROCESSING**; merchant tab shows the order, then **PAID** on webhook.

**4:30 — Portfolio.** Refresh holdings on the shop page after connect.

**5:30+ — Production notes.** Secret-on-server, SmartFunding, webhooks, `onExit`, `restrictMultipleAccounts`.

---

## Architecture

```
 ┌────────────┐   1. Mint linkToken         ┌─────────────┐
 │  Browser   │ ──────────────────────────► │ /api/       │
 │  (Shopper) │                             │  linktoken  │
 │            │ ◄──────── linkToken ─────── │ (server)    │
 │            │ 2. openLink → Mesh Link     └──────┬──────┘
 │            │ ◄── onIntegrationConnected ───────┤
 │            │ ◄── onTransferFinished ────────────┤
 │            │ 3. accessToken + order submitted   │
 │            │ ─────────► /api/access-token ────┼──► .data/ledger.json
 │            │ 4. Poll /api/transfers             │
 └────────────┘                                    │
 ┌────────────┐  5. Webhook                        │
 │ Mesh cloud │ ─────────────► /api/webhook ──────┘
 └────────────┘
                  6. /api/holdings → Mesh holdings APIs
```

---

## Tech notes

- Next.js 14 · TypeScript · Tailwind · JSON ledger at `.data/ledger.json`
- Shop constants in `lib/demo.ts` (`SHOP_NAME`, `PRODUCT_NAME`, sandbox creds)
- `transpilePackages: ["geist"]` required on Next 14 (`next.config.js`)

---

Built by Ronald Koh · Mesh sandbox demo · 2026.
