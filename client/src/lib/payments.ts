import type {TokenSymbol} from "@/lib/config";
import {ADDRESSES, addressUrl, nftTokenUrl, txUrl} from "@/lib/config";
import type {Payment, PaymentStatus} from "@/components/dashboard/data";
import type {PaymentDto} from "@/lib/api";

export type StoredPayment = {
  /** Backend payment cuid when synced */
  backendId?: string;
  depositId: string;
  tokenId: string;
  paymentId: string;
  commitment: `0x${string}`;
  nullifier: `0x${string}`;
  recipientDigest: `0x${string}`;
  secret: string;
  tokenSymbol: TokenSymbol;
  tokenAddress: `0x${string}`;
  amountHuman: string;
  amountRaw: string;
  decimals: number;
  recipient: `0x${string}` | "";
  note: string;
  txHash: `0x${string}`;
  status: PaymentStatus;
  createdAt: number;
  redeemedAt?: number;
  redeemTxHash?: `0x${string}`;
};

const STORAGE_KEY = "envelope.payments.v1";

export function loadStoredPayments(): StoredPayment[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]") as StoredPayment[];
  } catch {
    return [];
  }
}

export function saveStoredPayments(payments: StoredPayment[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payments));
}

export function upsertStoredPayment(payment: StoredPayment) {
  const all = loadStoredPayments().filter(
    (p) =>
      p.depositId !== payment.depositId &&
      (!payment.backendId || p.backendId !== payment.backendId)
  );
  all.unshift(payment);
  saveStoredPayments(all);
  return all;
}

export function markPaymentRedeemed(
  depositId: string,
  redeemTxHash: `0x${string}`
): StoredPayment | null {
  const all = loadStoredPayments();
  const idx = all.findIndex((p) => p.depositId === depositId);
  if (idx < 0) return null;
  all[idx] = {
    ...all[idx],
    status: "redeemed",
    redeemedAt: Date.now(),
    redeemTxHash,
  };
  saveStoredPayments(all);
  return all[idx];
}

export function findStoredPayment(depositId: string): StoredPayment | undefined {
  return loadStoredPayments().find(
    (p) =>
      p.depositId === depositId ||
      p.backendId === depositId ||
      p.paymentId === depositId
  );
}

export function findStoredByCommitment(commitment: string): StoredPayment | undefined {
  return loadStoredPayments().find(
    (p) => p.commitment.toLowerCase() === commitment.toLowerCase()
  );
}

export function storedToPayment(p: StoredPayment): Payment {
  const issued = new Date(p.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return {
    id: p.backendId || p.depositId,
    tokenId: `#${p.tokenId}`,
    paymentId: p.paymentId,
    status: p.status,
    issued,
    issuedAt: p.createdAt,
    ownership: p.status === "redeemed" ? "Closed" : "Verified",
    privacy: "Protected",
    network: "Celo Sepolia",
    depositId: p.depositId,
    nftTokenId: p.tokenId,
    tokenSymbol: p.tokenSymbol,
    amountLabel: `${p.amountHuman} ${p.tokenSymbol}`,
    txHash: p.txHash,
    hasNote: Boolean(p.secret),
  };
}

export function apiPaymentToUi(p: PaymentDto): Payment {
  const local =
    (p.depositId && findStoredPayment(p.depositId)) ||
    (p.commitment ? findStoredByCommitment(p.commitment) : undefined);

  const rawToken = p.tokenId?.replace(/^#/, "").trim() || "";
  const nftTokenId =
    rawToken && rawToken !== "—" ? rawToken : local?.tokenId || undefined;

  return {
    id: p.id,
    tokenId: p.tokenId,
    paymentId: p.paymentId,
    status: p.status,
    issued: p.issued,
    issuedAt: p.issuedAt,
    ownership: p.ownership,
    privacy: p.privacy,
    network: (p.network as Payment["network"]) || "Celo Sepolia",
    depositId: p.depositId ?? local?.depositId,
    nftTokenId,
    tokenSymbol: p.tokenSymbol ?? local?.tokenSymbol,
    amountLabel:
      p.amount && p.tokenSymbol
        ? `${p.amount} ${p.tokenSymbol}`
        : local
          ? `${local.amountHuman} ${local.tokenSymbol}`
          : undefined,
    txHash: p.depositTxHash ?? p.mintTxHash ?? local?.txHash ?? undefined,
    transferTxHash: p.transferTxHash ?? undefined,
    redeemTxHash: p.redeemTxHash ?? local?.redeemTxHash ?? undefined,
    hasNote: Boolean(local?.secret),
  };
}

/** Best Basescan URL for a payment (tx preferred, else NFT / contract). */
export function explorerUrlForPayment(payment: Payment): string | null {
  const hash =
    payment.status === "redeemed"
      ? payment.redeemTxHash || payment.txHash
      : payment.status === "transferred"
        ? payment.transferTxHash || payment.txHash
        : payment.txHash;

  if (hash && /^0x[a-fA-F0-9]{64}$/.test(hash)) {
    return txUrl(hash);
  }

  const nftId = (payment.nftTokenId || payment.tokenId || "")
    .replace(/^#/, "")
    .trim();
  if (nftId && nftId !== "—" && /^\d+$/.test(nftId)) {
    return nftTokenUrl(nftId);
  }

  return addressUrl(ADDRESSES.paymentNft);
}

/** Fired after create / transfer / redeem so My Payments can refetch. */
export const PAYMENTS_CHANGED_EVENT = "envelope:payments-changed";

export function notifyPaymentsChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PAYMENTS_CHANGED_EVENT));
}
