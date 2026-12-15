"use client";

import {useCallback, useEffect, useMemo, useState} from "react";
import {DashboardShell, CreatePaymentButton, IconBell} from "@/components/dashboard/DashboardShell";
import {useAuth} from "@/components/AuthProvider";
import {
  isAbortError,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationDto,
} from "@/lib/api";
import type {NotificationCategory, NotificationState} from "@/components/dashboard/data";

type FilterKey = "all" | "unread" | NotificationCategory;

function IconMint() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M12 4 20 12l-8 8-8-8 8-8Z" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.2" />
    </svg>
  );
}

function IconTransfer() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M7 8h11M14 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 16H6M10 12l-4 4 4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconRedeem() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M12 3 5 6v5c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
      <path d="m9.5 12 1.8 1.8 3.4-3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconSystem() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.2M12 18.8V21M4.9 6.2l1.6 1.6M17.5 16.2l1.6 1.6M3 12h2.2M18.8 12H21M4.9 17.8l1.6-1.6M17.5 7.8l1.6-1.6" strokeLinecap="round" />
    </svg>
  );
}

function categoryIcon(category?: NotificationCategory) {
  switch (category) {
    case "minting":
      return <IconMint />;
    case "transfers":
      return <IconTransfer />;
    case "redemptions":
      return <IconRedeem />;
    default:
      return <IconSystem />;
  }
}

function stateDotClass(state?: NotificationState): string {
  switch (state) {
    case "completed":
      return "is-ok";
    case "action":
    case "progress":
    case "info":
      return "is-warn";
    case "failed":
      return "is-err";
    default:
      return "is-warn";
  }
}

function NotificationRow({
  item,
  onRead,
}: {
  item: NotificationDto;
  onRead: (id: string) => void;
}) {
  return (
    <article
      className={`note-row${item.unread ? " is-unread" : ""}`}
      onClick={() => {
        if (item.unread) onRead(item.id);
      }}
    >
      <span className={`note-row__icon note-row__icon--${item.category ?? "system"}`}>
        {categoryIcon(item.category)}
      </span>
      <div className="note-row__body">
        <p className="note-row__title">
          <span className={`note-row__dot ${stateDotClass(item.state)}`} />
          {item.title}
        </p>
        <p className="note-row__desc">{item.body}</p>
        {(item.ref || item.stateLabel) && (
          <span className={`note-row__tag note-row__tag--${item.category ?? "system"}`}>
            {item.ref}
            {item.ref && item.stateLabel ? " · " : ""}
            {item.stateLabel}
          </span>
        )}
      </div>
      <div className="note-row__aside">
        <time className="note-row__time">{item.time}</time>
        {item.unread && <span className="note-row__new">NEW</span>}
      </div>
    </article>
  );
}

export function NotificationsPage() {
  const {ready, token} = useAuth();
  const [items, setItems] = useState<NotificationDto[]>([]);
  const [counts, setCounts] = useState({
    all: 0,
    unread: 0,
    minting: 0,
    transfers: 0,
    redemptions: 0,
    system: 0,
  });
  const [filter, setFilter] = useState<FilterKey>("all");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await listNotifications({filter: "all", limit: 100}, {signal});
      if (signal?.aborted) return;
      setItems(data.items);
      setCounts({
        all: data.counts.all ?? 0,
        unread: data.counts.unread ?? 0,
        minting: data.counts.minting ?? 0,
        transfers: data.counts.transfers ?? 0,
        redemptions: data.counts.redemptions ?? 0,
        system: data.counts.system ?? 0,
      });
    } catch (err) {
      if (isAbortError(err) || signal?.aborted) return;
      setItems([]);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!ready || !token) return;
    const ac = new AbortController();
    void refresh(ac.signal);
    return () => ac.abort();
  }, [ready, token, refresh]);

  const FILTERS: {key: FilterKey; label: string; count: number}[] = [
    {key: "all", label: "All", count: counts.all},
    {key: "unread", label: "Unread", count: counts.unread},
    {key: "minting", label: "Minting", count: counts.minting},
    {key: "transfers", label: "Transfers", count: counts.transfers},
    {key: "redemptions", label: "Redemptions", count: counts.redemptions},
    {key: "system", label: "System", count: counts.system},
  ];

  const groups = useMemo(() => {
    const filtered = items.filter((item) => {
      if (filter === "all") return true;
      if (filter === "unread") return Boolean(item.unread);
      return item.category === filter;
    });

    const map = new Map<string, NotificationDto[]>();
    for (const item of filtered) {
      const key = item.group || item.time.toUpperCase();
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [items, filter]);

  return (
    <DashboardShell
      title="Notifications"
      actions={
        <>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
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
          <CreatePaymentButton />
          <span className="dash-icon-btn dash-icon-btn--notify" aria-hidden="true">
            <IconBell />
            {counts.unread > 0 && <span className="dash-icon-btn__dot" />}
          </span>
        </>
      }
    >
      <div className="note-filters" role="tablist" aria-label="Notification filters">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={filter === item.key}
            className={`note-filter${filter === item.key ? " is-active" : ""}`}
            onClick={() => setFilter(item.key)}
          >
            {item.label} {item.count}
          </button>
        ))}
      </div>

      <div className="note-feed">
        {loading ? (
          <div className="act-empty">
            <p>Loading notifications…</p>
          </div>
        ) : groups.length === 0 ? (
          <div className="act-empty">
            <p>No notifications yet.</p>
            <span>They appear when you create or redeem payments.</span>
          </div>
        ) : (
          groups.map(([group, list]) => (
            <section key={group} className="note-group">
              <h2 className="note-group__label">{group}</h2>
              <div className="note-group__list">
                {list.map((item) => (
                  <NotificationRow
                    key={item.id}
                    item={item}
                    onRead={(id) => {
                      void (async () => {
                        try {
                          await markNotificationRead(id);
                          setItems((prev) =>
                            prev.map((n) => (n.id === id ? {...n, unread: false} : n))
                          );
                          setCounts((c) => ({...c, unread: Math.max(0, c.unread - 1)}));
                        } catch {
                          /* ignore */
                        }
                      })();
                    }}
                  />
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
