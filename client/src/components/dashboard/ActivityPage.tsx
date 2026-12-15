"use client";

import {useCallback, useEffect, useState, type ReactNode} from "react";
import Link from "next/link";
import {DashboardShell, CreatePaymentButton, IconBell} from "@/components/dashboard/DashboardShell";
import {useAuth} from "@/components/AuthProvider";
import {isAbortError, listActivity, type ActivityDto} from "@/lib/api";
import type {ActivityTone} from "@/components/dashboard/data";

type FilterKey = "all" | ActivityTone;
type RangeKey = "7d" | "30d" | "all";

function IconDeposit() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 4v12M7 11l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconMint() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 4 20 12l-8 8-8-8 8-8Z" strokeLinejoin="round" />
    </svg>
  );
}

function IconTransfer() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconReceived() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M19 12H5M11 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconRedeem() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.2 2.2 4.8-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ActivityPage() {
  const {ready, token} = useAuth();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [range, setRange] = useState<RangeKey>("all");
  const [items, setItems] = useState<ActivityDto[]>([]);
  const [counts, setCounts] = useState({
    all: 0,
    mint: 0,
    deposit: 0,
    transfer: 0,
    redeem: 0,
    received: 0,
  });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;
    setLoading(true);
    try {
      const rangeDays = range === "7d" ? 7 : range === "30d" ? 30 : undefined;
      const data = await listActivity(
        {
          tone: filter === "all" ? undefined : filter,
          rangeDays,
          limit: 100,
        },
        {signal}
      );
      if (signal?.aborted) return;
      setItems(data.items);
      setCounts({
        all: data.counts.all ?? 0,
        mint: data.counts.mint ?? 0,
        deposit: data.counts.deposit ?? 0,
        transfer: data.counts.transfer ?? 0,
        redeem: data.counts.redeem ?? 0,
        received: data.counts.received ?? 0,
      });
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) return;
      setItems([]);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [token, filter, range]);

  useEffect(() => {
    if (!ready || !token) return;
    const ac = new AbortController();
    void refresh(ac.signal);
    return () => ac.abort();
  }, [ready, token, refresh]);

  const FILTERS: {key: FilterKey; label: string; count: number; icon: () => ReactNode}[] = [
    {key: "all", label: "All", count: counts.all, icon: () => null},
    {key: "deposit", label: "Deposits", count: counts.deposit, icon: IconDeposit},
    {key: "mint", label: "NFT Mints", count: counts.mint, icon: IconMint},
    {key: "transfer", label: "Transfers", count: counts.transfer, icon: IconTransfer},
    {key: "received", label: "Received", count: counts.received, icon: IconReceived},
    {key: "redeem", label: "Redemptions", count: counts.redeem, icon: IconRedeem},
  ];

  return (
    <DashboardShell
      title="Activity"
      actions={
        <>
          <CreatePaymentButton />
          <Link
            href="/dashboard/notifications"
            className="dash-icon-btn dash-icon-btn--notify"
            aria-label="Notifications"
          >
            <IconBell />
          </Link>
        </>
      }
    >
      <div className="act-summary" aria-label="Activity summary">
        <span className="act-summary__item">
          <strong>{counts.all}</strong> Total events
        </span>
        <span className="act-summary__item">
          <strong className="is-deposit">{counts.deposit}</strong> Deposits
        </span>
        <span className="act-summary__item">
          <strong className="is-mint">{counts.mint}</strong> Mints
        </span>
        <span className="act-summary__item">
          <strong className="is-transfer">{counts.transfer}</strong> Transfers
        </span>
        <span className="act-summary__item">
          <strong className="is-redeem">{counts.redeem}</strong> Redemptions
        </span>
      </div>

      <div className="act-toolbar">
        <div className="act-filters" role="tablist" aria-label="Activity filters">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={filter === item.key}
              className={`act-filter${filter === item.key ? " is-active" : ""}`}
              onClick={() => setFilter(item.key)}
            >
              {item.key !== "all" && (
                <span className="act-filter__icon">
                  <item.icon />
                </span>
              )}
              {item.label} ({item.count})
            </button>
          ))}
        </div>

        <div className="act-range" role="group" aria-label="Time range">
          {(
            [
              ["7d", "Last 7 days"],
              ["30d", "Last 30 days"],
              ["all", "All time"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`act-range__btn${range === key ? " is-active" : ""}`}
              onClick={() => setRange(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="act-feed">
        {loading ? (
          <div className="act-empty">
            <p>Loading activity…</p>
          </div>
        ) : items.length === 0 ? (
          <div className="act-empty">
            <p>No activity yet.</p>
            <span>Create or redeem a payment to populate the feed.</span>
          </div>
        ) : (
          items.map((item) => (
            <article key={item.id} className="act-row">
              <span className={`act-row__icon act-row__icon--${item.tone}`}>
                {item.tone === "deposit" && <IconDeposit />}
                {item.tone === "mint" && <IconMint />}
                {item.tone === "transfer" && <IconTransfer />}
                {item.tone === "received" && <IconReceived />}
                {item.tone === "redeem" && <IconRedeem />}
              </span>
              <div className="act-row__body">
                <p className="act-row__title">{item.title}</p>
                <p className="act-row__meta">{item.meta}</p>
              </div>
              <time className="act-row__time">{item.time}</time>
            </article>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
