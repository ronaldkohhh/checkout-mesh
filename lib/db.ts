/**
 * Tiny JSON-file ledger for the demo. Production would use Postgres
 * or similar; this is intentionally minimal so the demo has zero setup.
 *
 * Stores:
 *   - transfers: ordered by createdAt desc
 *   - accessTokens: by userId, so we can fetch portfolios after connection
 */

import { promises as fs } from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DATA_DIR, "ledger.json");

export type TransferStatus =
  | "initiated"
  | "submitted"
  | "succeeded"
  | "failed"
  | "pending";

export type TransferRecord = {
  transferId: string;
  transactionId?: string;
  userId: string;
  amount: number;
  symbol: string;
  networkId?: string;
  status: TransferStatus;
  txHash?: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
};

export type AccessTokenRecord = {
  userId: string;
  brokerType: string; // e.g. "coinbase"
  brokerName?: string;
  accessToken: string;
  expiresInSeconds?: number;
  storedAt: string;
};

type DB = {
  transfers: TransferRecord[];
  accessTokens: AccessTokenRecord[];
};

async function ensure(): Promise<DB> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    const empty: DB = { transfers: [], accessTokens: [] };
    await fs.writeFile(FILE, JSON.stringify(empty, null, 2));
    return empty;
  }
}

async function save(db: DB) {
  await fs.writeFile(FILE, JSON.stringify(db, null, 2));
}

// ---------- Transfers ----------

export async function recordTransferSubmitted(t: Omit<TransferRecord, "createdAt" | "updatedAt" | "status"> & { status?: TransferStatus }) {
  const db = await ensure();
  const now = new Date().toISOString();
  // dedupe by transferId
  const idx = db.transfers.findIndex((x) => x.transferId === t.transferId);
  const record: TransferRecord = {
    ...t,
    status: t.status ?? "submitted",
    createdAt: idx === -1 ? now : db.transfers[idx].createdAt,
    updatedAt: now,
  };
  if (idx === -1) db.transfers.unshift(record);
  else db.transfers[idx] = record;
  await save(db);
  return record;
}

export async function updateTransferStatus(update: {
  transferId: string;
  status: TransferStatus;
  txHash?: string;
  errorMessage?: string;
}) {
  const db = await ensure();
  const idx = db.transfers.findIndex((x) => x.transferId === update.transferId);
  const now = new Date().toISOString();
  if (idx === -1) {
    // Unknown transferId — record a stub so we don't lose the event
    const stub: TransferRecord = {
      transferId: update.transferId,
      userId: "unknown",
      amount: 0,
      symbol: "",
      status: update.status,
      txHash: update.txHash,
      errorMessage: update.errorMessage,
      createdAt: now,
      updatedAt: now,
    };
    db.transfers.unshift(stub);
  } else {
    db.transfers[idx] = {
      ...db.transfers[idx],
      status: update.status,
      txHash: update.txHash ?? db.transfers[idx].txHash,
      errorMessage: update.errorMessage ?? db.transfers[idx].errorMessage,
      updatedAt: now,
    };
  }
  await save(db);
  return db.transfers.find((x) => x.transferId === update.transferId)!;
}

export async function listTransfers(): Promise<TransferRecord[]> {
  const db = await ensure();
  return db.transfers;
}

// ---------- Access tokens ----------

export async function saveAccessToken(record: Omit<AccessTokenRecord, "storedAt">) {
  const db = await ensure();
  const now = new Date().toISOString();
  // overwrite any existing token for this user + broker
  db.accessTokens = db.accessTokens.filter(
    (t) => !(t.userId === record.userId && t.brokerType === record.brokerType)
  );
  db.accessTokens.unshift({ ...record, storedAt: now });
  await save(db);
}

export async function getAccessToken(userId: string, brokerType?: string) {
  const db = await ensure();
  if (brokerType) {
    const match = db.accessTokens.find(
      (t) =>
        t.userId === userId && t.brokerType.toLowerCase() === brokerType.toLowerCase()
    );
    if (match) return match;
  }
  // Sandbox Coinbase stores brokerType as sandboxCoinbase — fall back to any token for user.
  return db.accessTokens.find((t) => t.userId === userId);
}
