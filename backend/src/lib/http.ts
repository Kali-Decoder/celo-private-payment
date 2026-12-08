/** Shared helpers for dashboard serializers. */

/** Default chain label for payments / settings (matches client + contracts). */
export const NETWORK_NAME = "Celo Sepolia";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function formatIssuedDate(d: Date): string {
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

export function formatGroupDate(d: Date): string {
  return `${MONTHS[d.getUTCMonth()].toUpperCase()} ${d.getUTCDate()}`;
}

export function formatRelativeTime(d: Date, now = new Date()): string {
  const diffMs = now.getTime() - d.getTime();
  const sec = Math.max(0, Math.floor(diffMs / 1000));
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 48) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 14) return `${day}d ago`;
  return formatIssuedDate(d);
}

export function httpError(message: string, statusCode: number) {
  return Object.assign(new Error(message), {statusCode});
}

export function normalizeTxHash(raw?: string | null): string | undefined {
  if (!raw?.trim()) return undefined;
  const v = raw.trim().toLowerCase();
  if (!/^0x[0-9a-f]{64}$/.test(v)) {
    throw httpError("invalid_tx_hash", 400);
  }
  return v;
}

export function normalizeAmount(raw?: string | null): string | undefined {
  if (raw == null || !String(raw).trim()) return undefined;
  const v = String(raw).trim();
  if (!/^\d+(\.\d+)?$/.test(v)) throw httpError("invalid_amount", 400);
  return v;
}

export function normalizeTokenSymbol(raw?: string | null): string | undefined {
  if (!raw?.trim()) return undefined;
  return raw.trim().toUpperCase().slice(0, 16);
}

export function normalizeCommitment(raw?: string | null): string | undefined {
  if (!raw?.trim()) return undefined;
  const v = raw.trim().toLowerCase();
  if (!/^0x[0-9a-f]+$/.test(v)) throw httpError("invalid_commitment", 400);
  return v;
}

export const DEFAULT_NOTIFICATION_PREFS: Record<string, boolean> = {
  certMinted: true,
  paymentReceived: true,
  certTransferred: true,
  redemptionCompleted: true,
  walletAlerts: true,
  protocolUpdates: false,
  emailChannel: false,
  pushChannel: true,
};
