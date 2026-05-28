/**
 * Mesh API client — server-side only.
 * The X-Client-Secret must NEVER reach the browser.
 *
 * See: https://docs.meshconnect.com/manual
 */

const BASE = process.env.MESH_BASE_URL || "https://sandbox-integration-api.meshconnect.com";

function headers() {
  const clientId = process.env.MESH_CLIENT_ID;
  const clientSecret = process.env.MESH_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error(
      "MESH_CLIENT_ID and MESH_CLIENT_SECRET must be set in your environment."
    );
  }
  return {
    "Content-Type": "application/json",
    accept: "application/json",
    "X-Client-Id": clientId,
    "X-Client-Secret": clientSecret,
  };
}

export type LinkTokenRequest = {
  userId: string;
  transactionId?: string;
  amountUSD: number;
  integrationId?: string;
  restrictMultipleAccounts?: boolean;
};

/**
 * Mint a single-use linkToken for the Mesh Link SDK.
 * Configures a USDC-on-Ethereum payment to the merchant's address with SmartFunding enabled.
 */
export async function createLinkToken(req: LinkTokenRequest) {
  const merchantAddress = process.env.MERCHANT_USDC_ADDRESS;
  const networkId = process.env.MESH_ETH_NETWORK_ID;
  if (!merchantAddress) throw new Error("MERCHANT_USDC_ADDRESS not set");
  if (!networkId) {
    throw new Error(
      "MESH_ETH_NETWORK_ID not set. Fetch it once from GET /api/v1/transfers/managed/networks and add to .env."
    );
  }

  const body: Record<string, unknown> = {
    userId: req.userId,
    restrictMultipleAccounts: req.restrictMultipleAccounts ?? true,
    transferOptions: {
      transactionId: req.transactionId || `soleshift_${Date.now()}`,
      transferType: "payment",
      isInclusiveFeeEnabled: false,
      toAddresses: [
        {
          symbol: "USDC",
          address: merchantAddress,
          networkId,
          amount: req.amountUSD,
        },
      ],
      // SmartFunding: auto-convert any held asset into USDC at checkout.
      fundingOptions: { enabled: true },
    },
  };

  // Optionally skip the catalog and go straight to a single integration (e.g. Coinbase)
  if (req.integrationId) body.integrationId = req.integrationId;

  const res = await fetch(`${BASE}/api/v1/linktoken`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(body),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(
      `Mesh linktoken error (${res.status}): ${JSON.stringify(json)}`
    );
  }
  return json;
}

/**
 * Fetch a user's portfolio for a connected integration.
 * Uses the accessToken obtained from the SDK's onIntegrationConnected callback.
 *
 * See: POST /api/v1/holdings/value
 */
export async function getHoldingsValue(params: {
  authToken: string;
  type: string; // e.g. "coinbase"
}) {
  const res = await fetch(`${BASE}/api/v1/holdings/value`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(params),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(`Mesh holdings/value error (${res.status}): ${JSON.stringify(json)}`);
  }
  return json;
}

/**
 * Fetch a user's raw holdings (per-asset list).
 * See: POST /api/v1/holdings/get
 */
export async function getHoldings(params: { authToken: string; type: string }) {
  const res = await fetch(`${BASE}/api/v1/holdings/get`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(params),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(`Mesh holdings/get error (${res.status}): ${JSON.stringify(json)}`);
  }
  return json;
}
