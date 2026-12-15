import {BACKEND_URL} from "@/lib/config";

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export type AuthUser = {
  id: string;
  wallet: string;
  username: string;
  envelopePublicKey: string;
  twitterUsername: string | null;
  createdAt?: string;
};

export type PaymentDto = {
  id: string;
  tokenId: string;
  paymentId: string;
  status: "active" | "pending" | "redeemed" | "received" | "transferred";
  issued: string;
  issuedAt: number;
  ownership: "Verified" | "Pending" | "Closed";
  privacy: "Protected" | "Revealed";
  network: string;
  amount: string | null;
  tokenSymbol: string | null;
  commitment: string | null;
  depositId: string | null;
  depositTxHash: string | null;
  mintTxHash: string | null;
  transferTxHash: string | null;
  redeemTxHash: string | null;
};

export type ActivityDto = {
  id: string;
  title: string;
  meta: string;
  time: string;
  at: number;
  tone: "mint" | "deposit" | "transfer" | "redeem" | "received";
  paymentId: string | null;
  txHash: string | null;
};

export type NotificationDto = {
  id: string;
  title: string;
  body: string;
  time: string;
  unread: boolean;
  category: "minting" | "transfers" | "redemptions" | "system";
  state: "completed" | "action" | "progress" | "failed" | "info";
  ref: string | null;
  stateLabel: string | null;
  group: string;
  at: number;
  paymentId: string | null;
};

export type SettingsDto = {
  displayName: string;
  email: string;
  username: string;
  wallet: string;
  prefs: Record<string, boolean>;
  accountType: string;
  protocol: string;
  network: string;
  memberSince: string;
};

const TOKEN_KEY = "envelope.auth.token";
const USER_KEY = "envelope.auth.user";
const KEY_KEY = "envelope.auth.pubkey";

/** Default request timeout for backend calls. */
const DEFAULT_TIMEOUT_MS = 20_000;

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getAuthUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(token: string, user: AuthUser) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getOrCreateEnvelopeKey(wallet: string): string {
  const mapKey = `${KEY_KEY}.${wallet.toLowerCase()}`;
  const existing = localStorage.getItem(mapKey);
  if (existing && /^(0x)?[0-9a-fA-F]{64}$/.test(existing)) {
    return existing.startsWith("0x") ? existing : `0x${existing}`;
  }
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const hex = `0x${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
  localStorage.setItem(mapKey, hex);
  return hex;
}

export function defaultUsername(wallet: string): string {
  return `rs_${wallet.slice(2, 10).toLowerCase()}`;
}

export function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === "AbortError") ||
    (err instanceof Error && err.name === "AbortError") ||
    (err instanceof ApiError && err.code === "aborted")
  );
}

type ApiFetchOptions = RequestInit & {
  /** When false, skip Authorization header. Default true. */
  auth?: boolean;
  /** Require a stored JWT; throw before fetch if missing. Default: same as auth. */
  requireAuth?: boolean;
  /** Request timeout in ms. Default 20s. Pass 0 to disable. */
  timeoutMs?: number;
};

function buildQuery(params?: Record<string, string | number | undefined | null>): string {
  if (!params) return "";
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    q.set(key, String(value));
  }
  const qs = q.toString();
  return qs ? `?${qs}` : "";
}

async function parseBody(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return {error: text.slice(0, 200)};
  }
}

function networkErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (/Failed to fetch|NetworkError|Load failed|CORS/i.test(raw)) {
    return `Cannot reach API at ${BACKEND_URL}. Check the backend is running and CORS allows this origin.`;
  }
  return raw || "Network request failed";
}

async function apiFetch<T>(path: string, init: ApiFetchOptions = {}): Promise<T> {
  const {
    auth = true,
    requireAuth = auth,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    signal: outerSignal,
    headers: initHeaders,
    body,
    ...rest
  } = init;

  const headers = new Headers(initHeaders);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  if (body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = getAuthToken();
    if (!token) {
      if (requireAuth) {
        throw new ApiError(401, "Not signed in", "unauthorized");
      }
    } else {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const controller = new AbortController();
  const onOuterAbort = () => controller.abort();
  if (outerSignal) {
    if (outerSignal.aborted) controller.abort();
    else outerSignal.addEventListener("abort", onOuterAbort, {once: true});
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  if (timeoutMs > 0) {
    timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  }

  try {
    const res = await fetch(`${BACKEND_URL}${path}`, {
      ...rest,
      body,
      headers,
      signal: controller.signal,
      cache: rest.cache ?? "no-store",
    });

    const data = await parseBody(res);

    if (!res.ok) {
      const message =
        (typeof data.error === "string" && data.error) ||
        (typeof data.message === "string" && data.message) ||
        `HTTP ${res.status}`;
      throw new ApiError(res.status, message, res.status === 401 ? "unauthorized" : undefined);
    }

    return data as T;
  } catch (err) {
    if (isAbortError(err)) {
      throw new ApiError(0, "Request cancelled", "aborted");
    }
    if (err instanceof ApiError) throw err;
    throw new ApiError(0, networkErrorMessage(err), "network");
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    if (outerSignal) outerSignal.removeEventListener("abort", onOuterAbort);
  }
}

export async function fetchAuthMessage(
  params: {
    wallet: string;
    username: string;
    envelopePublicKey: string;
  },
  init?: Pick<ApiFetchOptions, "signal" | "timeoutMs">
): Promise<string> {
  const qs = buildQuery(params);
  const data = await apiFetch<{message: string}>(`/auth/message${qs}`, {
    auth: false,
    ...init,
  });
  if (!data.message) throw new ApiError(502, "Auth message missing from server");
  return data.message;
}

export async function loginWithWallet(
  body: {
    wallet: string;
    username: string;
    envelopePublicKey: string;
    signature: `0x${string}`;
  },
  init?: Pick<ApiFetchOptions, "signal" | "timeoutMs">
): Promise<{token: string; user: AuthUser}> {
  const data = await apiFetch<{token: string; user: AuthUser}>("/auth/wallet", {
    method: "POST",
    auth: false,
    body: JSON.stringify(body),
    ...init,
  });
  if (!data.token || !data.user) {
    throw new ApiError(502, "Login response incomplete");
  }
  setAuthSession(data.token, data.user);
  return data;
}

export async function listPayments(
  status = "all",
  init?: Pick<ApiFetchOptions, "signal" | "timeoutMs">
) {
  return apiFetch<{items: PaymentDto[]; counts: Record<string, number>}>(
    `/payments${buildQuery({status})}`,
    init
  );
}

export async function createPayment(
  body: {
    amount?: string;
    tokenSymbol?: string;
    commitment?: string;
    depositId?: string;
    depositTxHash?: string;
    tokenId?: string;
    mintTxHash?: string;
    encryptedNote?: string;
    network?: string;
    /** NFT recipient from depositTo — when set, payment shows under their Received. */
    recipientWallet?: string;
  },
  init?: Pick<ApiFetchOptions, "signal" | "timeoutMs">
) {
  return apiFetch<PaymentDto>("/payments", {
    method: "POST",
    body: JSON.stringify(body),
    ...init,
  });
}

export async function redeemPaymentApi(
  id: string,
  redeemTxHash?: string,
  init?: Pick<ApiFetchOptions, "signal" | "timeoutMs">
) {
  return apiFetch<PaymentDto>(`/payments/${encodeURIComponent(id)}/redeem`, {
    method: "POST",
    body: JSON.stringify({redeemTxHash}),
    ...init,
  });
}

export async function transferPaymentApi(
  id: string,
  body: {toWallet?: string; toUsername?: string; transferTxHash?: string; message?: string},
  init?: Pick<ApiFetchOptions, "signal" | "timeoutMs">
) {
  return apiFetch<{payment: PaymentDto; transferred: boolean}>(
    `/payments/${encodeURIComponent(id)}/transfer`,
    {method: "POST", body: JSON.stringify(body), ...init}
  );
}

export async function listActivity(
  params?: {
    tone?: string;
    rangeDays?: number;
    limit?: number;
  },
  init?: Pick<ApiFetchOptions, "signal" | "timeoutMs">
) {
  return apiFetch<{items: ActivityDto[]; counts: Record<string, number>}>(
    `/activity${buildQuery(params)}`,
    init
  );
}

export async function listNotifications(
  params?: {filter?: string; limit?: number},
  init?: Pick<ApiFetchOptions, "signal" | "timeoutMs">
) {
  return apiFetch<{items: NotificationDto[]; counts: Record<string, number>}>(
    `/notifications${buildQuery(params)}`,
    init
  );
}

export async function markNotificationRead(
  id: string,
  init?: Pick<ApiFetchOptions, "signal" | "timeoutMs">
) {
  return apiFetch<NotificationDto>(`/notifications/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
    ...init,
  });
}

export async function markAllNotificationsRead(
  init?: Pick<ApiFetchOptions, "signal" | "timeoutMs">
) {
  return apiFetch<{updated: number}>("/notifications/read-all", {
    method: "POST",
    ...init,
  });
}

export async function getSettings(init?: Pick<ApiFetchOptions, "signal" | "timeoutMs">) {
  return apiFetch<SettingsDto>("/settings", init);
}

export async function updateSettings(
  body: {
    displayName?: string;
    email?: string;
    prefs?: Record<string, boolean>;
  },
  init?: Pick<ApiFetchOptions, "signal" | "timeoutMs">
) {
  return apiFetch<SettingsDto>("/settings", {
    method: "PATCH",
    body: JSON.stringify(body),
    ...init,
  });
}
