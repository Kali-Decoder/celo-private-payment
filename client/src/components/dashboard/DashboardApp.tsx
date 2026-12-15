"use client";

import {useCallback, useEffect, useMemo, useState} from "react";
import Link from "next/link";
import {useAccount} from "wagmi";
import {
  DashboardShell,
  CreatePaymentButton,
  IconBell,
  IconPayments,
} from "@/components/dashboard/DashboardShell";
import {useRedeemPayment} from "@/components/dashboard/RedeemPaymentContext";
import {useTransferPayment} from "@/components/dashboard/TransferPaymentContext";
import {useAuth} from "@/components/AuthProvider";
import {
  shortAddress,
  statusLabel,
  type Payment,
  type PaymentStatus,
} from "@/components/dashboard/data";
import {
  isAbortError,
  listActivity,
  listNotifications,
  listPayments,
  markAllNotificationsRead,
  type ActivityDto,
  type NotificationDto,
} from "@/lib/api";
import {
  PAYMENTS_CHANGED_EVENT,
  apiPaymentToUi,
  explorerUrlForPayment,
  loadStoredPayments,
  storedToPayment,
} from "@/lib/payments";

type OverviewFilter = "all" | "active" | "pending" | "redeemed";

function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.2 2.2 4.8-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconClock() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" strokeLinecap="round" />
    </svg>
  );
}

function IconRecv() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M12 4v12M7 11l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 19h14" strokeLinecap="round" />
    </svg>
  );
}

function IconArchive() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="3" y="4" width="18" height="5" rx="1.5" />
      <path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4" strokeLinecap="round" />
    </svg>
  );
}

function IconShield() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M12 3 5 6v5c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
    </svg>
  );
}

function EmptyMark() {
  return (
    <svg className="dash-empty__mark" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <rect
        x="28"
        y="28"
        width="64"
        height="64"
        rx="10"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeDasharray="4 5"
      />
      <circle cx="28" cy="28" r="3" fill="currentColor" opacity="0.55" />
      <circle cx="92" cy="28" r="3" fill="currentColor" opacity="0.55" />
      <circle cx="28" cy="92" r="3" fill="currentColor" opacity="0.55" />
      <circle cx="92" cy="92" r="3" fill="currentColor" opacity="0.55" />
      <circle
        cx="60"
        cy="60"
        r="26"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeDasharray="3 4"
        opacity="0.7"
      />
      <path d="M60 48v24M48 60h24" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

const OVERVIEW_FILTERS: {key: OverviewFilter; label: string}[] = [
  {key: "all", label: "All"},
  {key: "active", label: "Active"},
  {key: "pending", label: "Pending"},
  {key: "redeemed", label: "Redeemed"},
];

function matchesOverviewFilter(status: PaymentStatus, filter: OverviewFilter): boolean {
  if (filter === "all") return true;
  if (filter === "active") return status === "active" || status === "received";
  return status === filter;
}

function OverviewPaymentCard({payment}: {payment: Payment}) {
  const {openRedeemPayment} = useRedeemPayment();
  const {openTransferPayment} = useTransferPayment();
  const canAct = payment.status === "active" || payment.status === "received";
  const nftId = (payment.nftTokenId || "").replace(/^#/, "").trim();
  const hasNft = Boolean(nftId && nftId !== "—" && /^\d+$/.test(nftId));
  const canTransfer = canAct && hasNft;
  const canRedeem = canAct && Boolean(payment.hasNote || payment.depositId);
  const explorerUrl = explorerUrlForPayment(payment);
  const statusClass =
    payment.status === "received" ? "active" : payment.status === "transferred" ? "redeemed" : payment.status;

  return (
    <article className="dash-payment">
      <div className="dash-payment__top">
        <span className="dash-payment__shield" aria-hidden>
          <IconShield />
        </span>
        <span className="dash-payment__token">{payment.tokenId}</span>
        <span className={`dash-status dash-status--${statusClass}`}>{statusLabel(payment.status)}</span>
      </div>

      <div>
        <p className="dash-payment__pid-label">Payment ID</p>
        <p className="dash-payment__pid">{payment.paymentId}</p>
      </div>

      <dl className="dash-payment__meta">
        <div>
          <dt>Issued</dt>
          <dd>{payment.issued}</dd>
        </div>
        <div>
          <dt>Ownership</dt>
          <dd className={payment.ownership === "Verified" ? "is-ok" : undefined}>
            {payment.ownership === "Verified" ? "✓ Verified" : payment.ownership}
          </dd>
        </div>
        <div>
          <dt>Privacy</dt>
          <dd>{payment.privacy}</dd>
        </div>
      </dl>

      <div className="dash-payment__actions">
        {explorerUrl ? (
          <a className="btn btn-ghost btn-sm" href={explorerUrl} target="_blank" rel="noreferrer">
            Details
          </a>
        ) : (
          <button type="button" className="btn btn-ghost btn-sm" disabled>
            Details
          </button>
        )}
        {(canAct || payment.status === "pending") && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={!canTransfer}
            onClick={() => openTransferPayment(payment)}
          >
            Transfer
          </button>
        )}
        {canAct && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!canRedeem}
            onClick={() => openRedeemPayment(payment)}
          >
            Redeem
          </button>
        )}
      </div>
    </article>
  );
}

export function DashboardApp() {
  const {address} = useAccount();
  const {ready, token} = useAuth();
  const [filter, setFilter] = useState<OverviewFilter>("all");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 4;
  const [payments, setPayments] = useState<Payment[]>([]);
  const [counts, setCounts] = useState({
    all: 0,
    active: 0,
    pending: 0,
    received: 0,
    redeemed: 0,
    transferred: 0,
  });
  const [activity, setActivity] = useState<ActivityDto[]>([]);
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;
    setLoading(true);
    try {
      const [pay, act, notes] = await Promise.all([
        listPayments("all", {signal}),
        listActivity({limit: 8}, {signal}),
        listNotifications({filter: "all", limit: 6}, {signal}),
      ]);
      if (signal?.aborted) return;
      setPayments(pay.items.map(apiPaymentToUi));
      setCounts({
        all: pay.counts.all ?? 0,
        active: pay.counts.active ?? 0,
        pending: pay.counts.pending ?? 0,
        received: pay.counts.received ?? 0,
        redeemed: pay.counts.redeemed ?? 0,
        transferred: pay.counts.transferred ?? 0,
      });
      setActivity(act.items);
      setNotifications(notes.items);
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) return;
      const local = loadStoredPayments().map(storedToPayment);
      setPayments(local);
      setCounts({
        all: local.length,
        active: local.filter((p) => p.status === "active").length,
        pending: local.filter((p) => p.status === "pending").length,
        received: local.filter((p) => p.status === "received").length,
        redeemed: local.filter((p) => p.status === "redeemed").length,
        transferred: local.filter((p) => p.status === "transferred").length,
      });
      setActivity([]);
      setNotifications([]);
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

  const filtered = useMemo(
    () => payments.filter((p) => matchesOverviewFilter(p.status, filter)),
    [payments, filter]
  );

  useEffect(() => {
    setPage(1);
  }, [filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage, PAGE_SIZE]);

  const unread = notifications.filter((n) => n.unread).length;
  const pendingHint =
    counts.pending > 0
      ? `${counts.pending} awaiting confirmation.`
      : "No certificates awaiting confirmation.";
  const isEmpty = !loading && payments.length === 0;

  return (
    <DashboardShell
      title="Overview"
      actions={
        <>
          <CreatePaymentButton />
          <Link
            href="/dashboard/notifications"
            className="dash-icon-btn dash-icon-btn--notify"
            aria-label="Notifications"
          >
            <IconBell />
            {unread > 0 && <span className="dash-icon-btn__dot" />}
          </Link>
        </>
      }
    >
      <section className={`dash-welcome${isEmpty ? " dash-welcome--empty" : ""}`}>
        <div>
          <p className="dash-welcome__eyebrow">Welcome back</p>
          <p className={`dash-welcome__addr${isEmpty ? " dash-welcome__addr--short" : ""}`}>
            {shortAddress(address)}
          </p>
          <p className="dash-welcome__meta">
            {counts.active} active · {counts.pending} pending · {counts.redeemed} redeemed
          </p>
        </div>
        {!isEmpty && (
          <Link href="/dashboard/payments" className="btn btn-ghost">
            View Payments
          </Link>
        )}
      </section>

      {isEmpty ? (
        <section className="dash-empty" aria-label="No payments yet">
          <EmptyMark />
          <h2 className="dash-empty__title">No payments yet</h2>
          <p className="dash-empty__lead">
            Create your first private payment certificate. Deposit funds into the Envelope vault and
            receive an ownership certificate you control — privately, on Celo Sepolia.
          </p>
          <CreatePaymentButton label="Create First Payment" className="btn btn-primary btn-lg" />
          <p className="dash-empty__tags">Privacy-preserving · Non-custodial · Celo Sepolia</p>
        </section>
      ) : (
        <>
          <section className="dash-stats" aria-label="Payment stats">
            <article className="dash-stat">
              <span className="dash-stat__icon dash-stat__icon--ok">
                <IconCheck />
              </span>
              <p className="dash-stat__value">{counts.active}</p>
              <p className="dash-stat__label">Active Certificates</p>
              <p className="dash-stat__sub">Transferable or redeemable now.</p>
            </article>
            <article className="dash-stat">
              <span className="dash-stat__icon dash-stat__icon--warn">
                <IconClock />
              </span>
              <p className="dash-stat__value">{counts.pending}</p>
              <p className="dash-stat__label">Pending Mint</p>
              <p className="dash-stat__sub">{pendingHint}</p>
            </article>
            <article className="dash-stat">
              <span className="dash-stat__icon dash-stat__icon--recv">
                <IconRecv />
              </span>
              <p className="dash-stat__value">{counts.received}</p>
              <p className="dash-stat__label">Received</p>
              <p className="dash-stat__sub">Transferred to your ownership.</p>
            </article>
            <article className="dash-stat">
              <span className="dash-stat__icon dash-stat__icon--muted">
                <IconArchive />
              </span>
              <p className="dash-stat__value">{counts.redeemed}</p>
              <p className="dash-stat__label">Redeemed</p>
              <p className="dash-stat__sub">Certificates permanently closed.</p>
            </article>
          </section>

          <section className="dash-section" aria-label="My Payments">
            <div className="dash-section__head">
              <h2 className="dash-section__title">My Payments</h2>
              <div className="dash-filters" role="tablist" aria-label="Filter overview payments">
                {OVERVIEW_FILTERS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="tab"
                    aria-selected={filter === item.key}
                    className={`dash-filter${filter === item.key ? " is-active" : ""}`}
                    onClick={() => setFilter(item.key)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <p className="pay-empty">Loading payments…</p>
            ) : filtered.length === 0 ? (
              <p className="pay-empty">No payments in this filter.</p>
            ) : (
              <>
                <div className="dash-payments">
                  {pageItems.map((payment) => (
                    <OverviewPaymentCard key={payment.id} payment={payment} />
                  ))}
                </div>
                {filtered.length > PAGE_SIZE && (
                  <nav className="pay-pagination" aria-label="Overview payments pagination">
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
          </section>

          <section className="dash-bottom">
            <div className="dash-panel" id="recent-activity">
              <div className="dash-panel__head">
                <h2 className="dash-panel__title">
                  Recent Activity
                  {activity.length > 0 && (
                    <span className="dash-note-count">{activity.length}</span>
                  )}
                </h2>
                <Link href="/dashboard/activity" className="dash-mark-read">
                  View all
                </Link>
              </div>
              <div className="dash-activity">
                {activity.length === 0 ? (
                  <p className="pay-empty" style={{padding: "0.5rem 0"}}>
                    No activity yet.
                  </p>
                ) : (
                  activity.slice(0, 5).map((item) => (
                    <div key={item.id} className="dash-activity__item">
                      <span className={`dash-activity__icon dash-activity__icon--${item.tone}`}>
                        {item.tone === "mint" && <IconCheck />}
                        {item.tone === "deposit" && <IconPayments />}
                        {(item.tone === "transfer" || item.tone === "received") && <IconRecv />}
                        {item.tone === "redeem" && <IconArchive />}
                      </span>
                      <div className="dash-activity__body">
                        <p className="dash-activity__title">{item.title}</p>
                        <p className="dash-activity__meta">{item.meta}</p>
                      </div>
                      <span className="dash-activity__time">{item.time}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="dash-panel" id="dash-notifications">
              <div className="dash-panel__head">
                <h2 className="dash-panel__title">
                  Notifications
                  {unread > 0 && <span className="dash-note-count">{unread}</span>}
                </h2>
                <button
                  type="button"
                  className="dash-mark-read"
                  onClick={() => {
                    void (async () => {
                      try {
                        await markAllNotificationsRead();
                        await refresh();
                      } catch {
                        /* ignore */
                      }
                    })();
                  }}
                >
                  Mark all read
                </button>
              </div>
              <div className="dash-notes">
                {notifications.length === 0 ? (
                  <p className="pay-empty" style={{padding: "0.5rem 0"}}>
                    No notifications yet.
                  </p>
                ) : (
                  notifications.map((note) => {
                    const iconTone =
                      note.category === "minting"
                        ? note.state === "progress"
                          ? "progress"
                          : "mint"
                        : note.category === "transfers"
                          ? "transfer"
                          : note.category === "redemptions"
                            ? "redeem"
                            : note.state === "action" || note.state === "progress"
                              ? "action"
                              : "info";

                    return (
                      <article
                        key={note.id}
                        className={`dash-note${note.unread ? " is-unread" : ""}`}
                      >
                        <span
                          className={`dash-activity__icon dash-activity__icon--${iconTone}`}
                          aria-hidden
                        >
                          {iconTone === "mint" && <IconCheck />}
                          {(iconTone === "progress" || iconTone === "action") && <IconClock />}
                          {iconTone === "transfer" && <IconRecv />}
                          {iconTone === "redeem" && <IconArchive />}
                          {iconTone === "info" && <IconBell />}
                        </span>
                        <div className="dash-note__main">
                          <p className="dash-note__title">{note.title}</p>
                          <p className="dash-note__body">{note.body}</p>
                        </div>
                        <span className="dash-note__time">{note.time}</span>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </DashboardShell>
  );
}
