import {BACKEND_URL, INDEXER_URL} from "@/lib/config";

export type ServiceHealth = {
  ok: boolean;
  detail?: string;
  error?: string;
};

export type IndexerHealth = ServiceHealth & {
  latestRoot?: string;
  lastBlock?: number;
};

export type IndexerRoot = {
  root: `0x${string}`;
  leafCount?: number;
  posted?: boolean;
};

const TIMEOUT_MS = 12_000;

async function fetchJson<T>(
  url: string,
  init?: RequestInit & {timeoutMs?: number}
): Promise<{ok: true; data: T} | {ok: false; status: number; error: string}> {
  const {timeoutMs = TIMEOUT_MS, signal: outerSignal, ...rest} = init ?? {};
  const controller = new AbortController();
  const onOuterAbort = () => controller.abort();
  if (outerSignal) {
    if (outerSignal.aborted) controller.abort();
    else outerSignal.addEventListener("abort", onOuterAbort, {once: true});
  }
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...rest,
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      return {ok: false, status: res.status, error: `HTTP ${res.status}`};
    }
    const data = (await res.json()) as T;
    return {ok: true, data};
  } catch (err) {
    const aborted =
      (err instanceof DOMException && err.name === "AbortError") ||
      (err instanceof Error && err.name === "AbortError");
    return {
      ok: false,
      status: 0,
      error: aborted
        ? "Request timed out"
        : err instanceof Error
          ? err.message
          : "unreachable",
    };
  } finally {
    clearTimeout(timeoutId);
    if (outerSignal) outerSignal.removeEventListener("abort", onOuterAbort);
  }
}

export async function fetchIndexerHealth(
  signal?: AbortSignal
): Promise<IndexerHealth> {
  const result = await fetchJson<{
    status?: string;
    latestRoot?: string;
    lastBlock?: number;
  }>(`${INDEXER_URL}/health`, {signal});
  if (!result.ok) return {ok: false, error: result.error};
  return {
    ok: result.data.status === "ok",
    latestRoot: result.data.latestRoot,
    lastBlock: result.data.lastBlock,
    detail: result.data.lastBlock != null ? `block ${result.data.lastBlock}` : undefined,
  };
}

export async function fetchBackendHealth(signal?: AbortSignal): Promise<ServiceHealth> {
  const result = await fetchJson<{ok?: boolean; service?: string}>(`${BACKEND_URL}/health`, {
    signal,
  });
  if (!result.ok) return {ok: false, error: result.error};
  return {
    ok: result.data.ok === true,
    detail: result.data.service || "backend",
  };
}

export async function fetchIndexerRoot(signal?: AbortSignal): Promise<IndexerRoot | null> {
  const result = await fetchJson<{
    root?: string;
    leafCount?: number;
    posted?: boolean;
  }>(`${INDEXER_URL}/root`, {signal});
  if (!result.ok) return null;
  const root = result.data.root;
  if (!root || !/^0x[0-9a-fA-F]{64}$/.test(root)) return null;
  return {
    root: root as `0x${string}`,
    leafCount: result.data.leafCount,
    posted: result.data.posted,
  };
}

export async function fetchDepositByCommitment(
  commitment: string,
  signal?: AbortSignal
): Promise<{finalized: boolean; leafIndex?: number} | null> {
  const result = await fetchJson<{
    finalized?: boolean;
    leafIndex?: number;
  }>(`${INDEXER_URL}/deposit/${encodeURIComponent(commitment)}`, {signal});
  if (!result.ok) return null;
  return {
    finalized: Boolean(result.data.finalized),
    leafIndex: result.data.leafIndex,
  };
}
