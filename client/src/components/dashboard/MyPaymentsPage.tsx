"use client";

import {useCallback, useEffect, useMemo, useState} from "react";
import Link from "next/link";
import {DashboardShell, CreatePaymentButton, IconBell} from "@/components/dashboard/DashboardShell";
import {useRedeemPayment} from "@/components/dashboard/RedeemPaymentContext";
import {useTransferPayment} from "@/components/dashboard/TransferPaymentContext";
import {useAuth} from "@/components/AuthProvider";
import {
  statusBadgeLabel,
  type Payment,
  type PaymentStatus,
} from "@/components/dashboard/data";
import {isAbortError, listPayments} from "@/lib/api";
import {
  PAYMENTS_CHANGED_EVENT,
  apiPaymentToUi,
  explorerUrlForPayment,
  loadStoredPayments,
  storedToPayment,
} from "@/lib/payments";
import {CeloIcon, TokenIcon} from "@/components/TokenIcon";
import type {TokenSymbol} from "@/lib/config";

type FilterKey = "all" | PaymentStatus;
type SortKey = "newest" | "oldest";

function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.2 2.2 4.8-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconLock() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" strokeLinecap="round" />
    </svg>
  );
}

function IconSort() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M4 7h10M4 12h7M4 17h4" strokeLinecap="round" />
      <path d="m15 8 3-3 3 3M18 5v14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const FILTERS: {key: FilterKey; label: string}[] = [
  {key: "all", label: "All"},
  {key: "active", label: "Active"},
  {key: "pending", label: "Pending"},
  {key: "received", label: "Received"},
  {key: "transferred", label: "Transferred"},
  {key: "redeemed", label: "Redeemed"},
];

function emptyMessage(filter: FilterKey): string {
  switch (filter) {
    case "all":
      return "No payments yet. Create one to get started.";
    case "active":
      return "No active payments.";
    case "pending":
      return "No pending payments.";
    case "received":
      return "No received payments.";
    case "transferred":
      return "No transferred payments.";
    case "redeemed":
      return "No redeemed payments.";
  }
}

function PaymentCard({payment}: {payment: Payment}) {
  const {openRedeemPayment} = useRedeemPayment();
  const {openTransferPayment} = useTransferPayment();
  const canAct = payment.status === "active" || payment.status === "received";
  const nftId = (payment.nftTokenId || "").replace(/^#/, "").trim();
  const hasNft = Boolean(nftId && nftId !== "—" && /^\d+$/.test(nftId));
  const canTransfer = canAct && hasNft;
  const canRedeem = canAct && Boolean(payment.hasNote || payment.depositId);
  const explorerUrl = explorerUrlForPayment(payment);

  return (
    <article className="pay-card">
      <div className="pay-card__head">
        <h3 className="pay-card__title">Payment {payment.tokenId}</h3>
        <span className={`pay-badge pay-badge--${payment.status}`}>
          <span className="pay-badge__dot" />
          {statusBadgeLabel(payment.status)}
        </span>
      </div>

      <div className="pay-card__flags">
        <div className={`pay-flag${payment.ownership === "Verified" ? " pay-flag--ok" : " pay-flag--muted"}`}>
          <IconCheck />
          {payment.ownership === "Verified"
            ? "Ownership verified"
            : payment.ownership === "Pending"
              ? "Ownership pending"
              : "Ownership closed"}
        </div>
        <div className="pay-flag pay-flag--private">
          <IconLock />
          Payment details private
        </div>
      </div>

      <dl className="pay-card__meta">
        {payment.amountLabel && (
          <div className="pay-card__meta-row">
            <dt>Amount</dt>
            <dd className="pay-card__amount">
              {payment.tokenSymbol && (
                <TokenIcon symbol={payment.tokenSymbol as TokenSymbol} size={16} />
              )}
              {payment.amountLabel}
            </dd>
          </div>
        )}
        <div className="pay-card__meta-row">
          <dt>Issued</dt>
          <dd>{payment.issued}</dd>
        </div>
        <div className="pay-card__meta-row">
          <dt>Network</dt>
          <dd className="pay-card__network">
            <CeloIcon size={14} />
            {payment.network}
          </dd>
        </div>
      </dl>

      <div className="pay-card__actions">
        {explorerUrl ? (
          <a
            className="btn btn-ghost"
            href={explorerUrl}
            target="_blank"
            rel="noreferrer"
          >
            Details ↗
          </a>
        ) : (
          <button type="button" className="btn btn-ghost" disabled>
            Details
          </button>
        )}
        <button
          type="button"
          className="btn btn-ghost"
          disabled={!canTransfer}
          onClick={() => openTransferPayment(payment)}
        >
          Transfer ↗
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!canRedeem}
          onClick={() => openRedeemPayment(payment)}
        >
          Redeem
        </button>
      </div>
    </article>
  );
}

export function MyPaymentsPage() {
  const {token, ready} = useAuth();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [payments, setPayments] = useState<Payment[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({
    all: 0,
    active: 0,
    pending: 0,
    received: 0,
    transferred: 0,
    redeemed: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 6;

  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const data = await listPayments("all", {signal});
      if (signal?.aborted) return;
      const mapped = data.items.map(apiPaymentToUi);
      setPayments(mapped);
      setCounts({
        all: data.counts.all ?? mapped.length,
        active: data.counts.active ?? mapped.filter((p) => p.status === "active").length,
        pending: data.counts.pending ?? mapped.filter((p) => p.status === "pending").length,
        received: data.counts.received ?? mapped.filter((p) => p.status === "received").length,
        transferred:
          data.counts.transferred ?? mapped.filter((p) => p.status === "transferred").length,
        redeemed: data.counts.redeemed ?? mapped.filter((p) => p.status === "redeemed").length,
      });
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) return;
      const local = loadStoredPayments().map(storedToPayment);
      setPayments(local);
      setCounts({
        all: local.length,
        active: local.filter((p) => p.status === "active").length,
        pending: local.filter((p) => p.status === "pending").length,
        received: local.filter((p) => p.status === "received").length,
        transferred: local.filter((p) => p.status === "transferred").length,
        redeemed: local.filter((p) => p.status === "redeemed").length,
      });
      setError(err instanceof Error ? err.message : "Failed to load payments");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!ready || !token) return;
    const ac = new AbortController();
    void refresh(ac.signal);

    const onChanged = () => void refresh();
    window.addEventListener(PAYMENTS_CHANGED_EVENT, onChanged);
    return () => {
      ac.abort();
      window.removeEventListener(PAYMENTS_CHANGED_EVENT, onChanged);
    };
  }, [ready, token, refresh]);

  useEffect(() => {
    setPage(1);
  }, [filter, sort]);

  const filtered = useMemo(() => {
    const list =
      filter === "all"
        ? [...payments]
        : payments.filter((p) => p.status === filter);
    list.sort((a, b) =>
      sort === "newest" ? b.issuedAt - a.issuedAt : a.issuedAt - b.issuedAt
    );
    return list;
  }, [payments, filter, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage, PAGE_SIZE]);

  return (
    <DashboardShell
      title="My Payments"
      actions={
        <>
          <CreatePaymentButton />
          <Link href="/dashboard/notifications" className="dash-icon-btn" aria-label="Notifications">
            <IconBell />
          </Link>
        </>
      }
    >
      {error && !loading && (
        <p className="pay-empty" style={{marginBottom: "0.75rem"}}>
          Backend: {error} — showing local notes if any.
        </p>
      )}

      <div className="pay-toolbar">
        <div className="dash-filters pay-filters" role="tablist" aria-label="Filter payments">
          {FILTERS.map((item) => {
            const count = counts[item.key] ?? 0;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={filter === item.key}
                className={`dash-filter${filter === item.key ? " is-active" : ""}`}
                onClick={() => setFilter(item.key)}
              >
                {item.label} ({count})
              </button>
            );
          })}
        </div>

        <label className="pay-sort">
          <IconSort />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="Sort payments"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </label>
      </div>

      {loading ? (
        <p className="pay-empty">Loading payments…</p>
      ) : (
        <>
          <div className="pay-grid">
            {pageItems.map((payment) => (
              <PaymentCard key={payment.id} payment={payment} />
            ))}
          </div>
          {filtered.length === 0 && <p className="pay-empty">{emptyMessage(filter)}</p>}
          {filtered.length > PAGE_SIZE && (
            <nav className="pay-pagination" aria-label="Payments pagination">
              <button
                type="button"
                className="pay-pagination__btn"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <div className="pay-pagination__pages">
                {Array.from({length: totalPages}, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`pay-pagination__page${n === safePage ? " is-active" : ""}`}
                    aria-current={n === safePage ? "page" : undefined}
                    onClick={() => setPage(n)}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="pay-pagination__btn"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
              <p className="pay-pagination__meta">
                {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
              </p>
            </nav>
          )}
        </>
      )}
    </DashboardShell>
  );
}
