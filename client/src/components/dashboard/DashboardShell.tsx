"use client";

import {useState, useEffect, useCallback, type ReactNode} from "react";
import Link from "next/link";
import {usePathname, useRouter} from "next/navigation";
import {useAccount} from "wagmi";
import {useAuth} from "@/components/AuthProvider";
import {baseSepolia} from "@/lib/wagmi";
import {NETWORK_NAME} from "@/lib/config";
import {listNotifications, getAuthToken} from "@/lib/api";
import {shortAddress} from "@/components/dashboard/data";
import {EnvelopeLogo} from "@/components/EnvelopeLogo";
import {CeloIcon} from "@/components/TokenIcon";
import {
  NewPaymentProvider,
  useNewPayment,
} from "@/components/dashboard/NewPaymentContext";
import {RedeemPaymentProvider} from "@/components/dashboard/RedeemPaymentContext";
import {TransferPaymentProvider} from "@/components/dashboard/TransferPaymentContext";

function DashLoader() {
  return (
    <div className="dash-loader" role="status" aria-live="polite" aria-label="Loading">
      <span className="dash-loader__spinner" aria-hidden="true" />
    </div>
  );
}

function IconGrid() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}

function IconPayments() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" />
      <path d="M8 15h3" strokeLinecap="round" />
    </svg>
  );
}

function IconActivity() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M4 12h3l2.5-5 3.5 10 2.5-5H20" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconBell() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M6 9a6 6 0 0 1 12 0c0 7 2 7 2 7H4s2 0 2-7" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  );
}

function IconSettings() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.2M12 18.8V21M4.9 6.2l1.6 1.6M17.5 16.2l1.6 1.6M3 12h2.2M18.8 12H21M4.9 17.8l1.6-1.6M17.5 7.8l1.6-1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconExit() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M10 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4" strokeLinecap="round" />
      <path d="M14 16l4-4-4-4M18 12H10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconMenu() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
    </svg>
  );
}

const NAV = [
  {href: "/dashboard", label: "Dashboard", icon: IconGrid, exact: true},
  {href: "/dashboard/payments", label: "My Payments", icon: IconPayments},
  {href: "/dashboard/activity", label: "Activity", icon: IconActivity},
  {href: "/dashboard/notifications", label: "Notifications", icon: IconBell, badgeKey: "notifications" as const},
  {href: "/dashboard/settings", label: "Settings", icon: IconSettings},
] as const;

type DashboardShellProps = {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
};

export function CreatePaymentButton({
  label = "+ Create Payment",
  className = "btn btn-primary",
}: {
  label?: string;
  className?: string;
}) {
  const {openNewPayment} = useNewPayment();
  return (
    <button type="button" className={className} onClick={openNewPayment}>
      {label}
    </button>
  );
}

function DashboardShellInner({title, children, actions}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {address, isConnected, chainId, status} = useAccount();
  const {signOut, ensureAuth, user, ready, signingIn, error: authError, token} = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshUnread = useCallback(async (signal?: AbortSignal) => {
    if (!getAuthToken()) return;
    try {
      const data = await listNotifications({filter: "unread", limit: 1}, {signal});
      if (signal?.aborted) return;
      setUnreadNotifications(data.counts.unread ?? data.items.length ?? 0);
    } catch {
      if (signal?.aborted) return;
      setUnreadNotifications(0);
    }
  }, []);

  useEffect(() => {
    if (!ready || !isConnected || !address || user || leaving || signingIn || authError) return;
    void ensureAuth().catch(() => {
      /* user may reject signature / CORS — do not retry in a loop */
    });
  }, [ready, isConnected, address, user, ensureAuth, leaving, signingIn, authError]);

  useEffect(() => {
    if (!ready || !isConnected || !user || !token || leaving) return;
    const ac = new AbortController();
    void refreshUnread(ac.signal);
    const onFocus = () => {
      if (!ac.signal.aborted) void refreshUnread();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      ac.abort();
      window.removeEventListener("focus", onFocus);
    };
  }, [ready, isConnected, user, token, leaving, refreshUnread, pathname]);

  useEffect(() => {
    if (!ready || status === "connecting" || status === "reconnecting" || leaving) return;
    if (!isConnected) {
      router.replace("/");
    }
  }, [ready, status, isConnected, leaving, router]);

  const handleDisconnect = () => {
    setLeaving(true);
    void (async () => {
      try {
        await signOut();
      } finally {
        router.replace("/");
      }
    })();
  };

  if (leaving) {
    return <DashLoader />;
  }

  if (!ready || status === "connecting" || status === "reconnecting") {
    return <DashLoader />;
  }

  if (!isConnected) {
    return <DashLoader />;
  }

  return (
    <div className="dash">
      {signingIn && <DashLoader />}
      {sidebarOpen && (
        <button
          type="button"
          className="dash-backdrop"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`dash-sidebar${sidebarOpen ? " is-open" : ""}`}>
        <Link href="/" className="dash-sidebar__brand">
          <span className="brand__mark">
            <EnvelopeLogo size="md" />
          </span>
          envelope
        </Link>

        <nav className="dash-nav" aria-label="Dashboard">
          {NAV.map((item) => {
            const exact = "exact" in item && item.exact;
            const active = exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const badge =
              "badgeKey" in item && item.badgeKey === "notifications"
                ? unreadNotifications
                : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`dash-nav__item${active ? " is-active" : ""}`}
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon />
                {item.label}
                {badge > 0 ? <span className="dash-nav__badge">{badge}</span> : null}
              </Link>
            );
          })}
        </nav>

        <div className="dash-sidebar__foot">
          <div className="dash-network">
            <CeloIcon size={14} />
            {chainId === baseSepolia.id ? NETWORK_NAME : "Wrong network"}
          </div>
          <div className="dash-wallet-card">
            <span className="dash-wallet-card__label">Connected</span>
            <div className="dash-wallet-card__row">
              <span className="dash-wallet-card__avatar" aria-hidden="true" />
              <span className="dash-wallet-card__addr">{shortAddress(address)}</span>
            </div>
          </div>
          <button type="button" className="dash-disconnect" onClick={handleDisconnect}>
            <IconExit />
            Disconnect
          </button>
        </div>
      </aside>

      <main className="dash-main">
        <div className="dash-topbar">
          <div className="dash-topbar__left">
            <button
              type="button"
              className="dash-mobile-toggle"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
            >
              <IconMenu />
            </button>
            <h1 className="dash-topbar__title">{title}</h1>
          </div>
          <div className="dash-topbar__actions">
            {actions ?? (
              <>
                <CreatePaymentButton />
                <Link
                  href="/dashboard/notifications"
                  className="dash-icon-btn dash-icon-btn--notify"
                  aria-label="Notifications"
                >
                  <IconBell />
                  {unreadNotifications > 0 && <span className="dash-icon-btn__dot" />}
                </Link>
              </>
            )}
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}

export function DashboardShell(props: DashboardShellProps) {
  return (
    <NewPaymentProvider>
      <RedeemPaymentProvider>
        <TransferPaymentProvider>
          <DashboardShellInner {...props} />
        </TransferPaymentProvider>
      </RedeemPaymentProvider>
    </NewPaymentProvider>
  );
}

export {IconBell, IconPayments, useNewPayment};
