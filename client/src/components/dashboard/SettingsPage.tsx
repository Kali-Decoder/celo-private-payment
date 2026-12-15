"use client";

import {useEffect, useState} from "react";
import Link from "next/link";
import {useAccount, useBalance, useReadContract} from "wagmi";
import {formatUnits} from "viem";
import {DashboardShell, CreatePaymentButton, IconBell} from "@/components/dashboard/DashboardShell";
import {useAuth} from "@/components/AuthProvider";
import {getSettings, isAbortError, updateSettings} from "@/lib/api";
import {ADDRESSES, EXPLORER_URL, NETWORK_NAME, TOKENS, type TokenSymbol} from "@/lib/config";
import {baseSepolia} from "@/lib/wagmi";
import {shortAddress} from "@/components/dashboard/data";
import {CeloIcon, TokenIcon} from "@/components/TokenIcon";
import {erc20Abi} from "@/abi/contracts";

/** Format on-chain units using the token's decimals, rounded for display. */
function formatTokenBalance(value: bigint | undefined, decimals: number): string {
  if (value == null) return "—";
  const full = formatUnits(value, decimals);
  const n = Number(full);
  if (!Number.isFinite(n)) return full;
  // Cap display digits: full precision for ≤6 decimals; 6 for 18-decimal assets
  const maxFrac = Math.min(decimals, 6);
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFrac,
  });
}

const SUPPORTED_TOKENS = Object.keys(TOKENS) as TokenSymbol[];

type SettingsTab = "account" | "notifications";

type PrefKey =
  | "certMinted"
  | "paymentReceived"
  | "certTransferred"
  | "redemptionCompleted"
  | "walletAlerts"
  | "protocolUpdates"
  | "emailChannel"
  | "pushChannel";

const PREF_DEFAULTS: Record<PrefKey, boolean> = {
  certMinted: true,
  paymentReceived: true,
  certTransferred: false,
  redemptionCompleted: true,
  walletAlerts: true,
  protocolUpdates: false,
  emailChannel: false,
  pushChannel: true,
};

function IconUser() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 19.5c1.8-3.2 4.2-4.8 7-4.8s5.2 1.6 7 4.8" strokeLinecap="round" />
    </svg>
  );
}

function IconHex() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M12 3 20 7.5v9L12 21 4 16.5v-9L12 3Z" strokeLinejoin="round" />
    </svg>
  );
}

function Toggle({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`set-toggle${checked ? " is-on" : ""}${disabled ? " is-disabled" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span className="set-toggle__knob" />
    </button>
  );
}

function PrefRow({
  title,
  desc,
  checked,
  disabled,
  onChange,
}: {
  title: string;
  desc: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className={`set-pref${disabled ? " is-disabled" : ""}`}>
      <div>
        <p className="set-pref__title">{title}</p>
        <p className="set-pref__desc">{desc}</p>
      </div>
      <Toggle checked={checked} disabled={disabled} onChange={onChange} label={title} />
    </div>
  );
}

export function SettingsPage() {
  const {address, isConnected, chainId} = useAccount();
  const {ready, user, token, ensureAuth} = useAuth();
  const [tab, setTab] = useState<SettingsTab>("account");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [prefs, setPrefs] = useState(PREF_DEFAULTS);
  const [memberSince, setMemberSince] = useState("—");
  const [username, setUsername] = useState("");
  const [savedFlash, setSavedFlash] = useState(false);
  const [saving, setSaving] = useState(false);

  const {data: celoBal, isFetching: celoLoading} = useBalance({
    address,
    query: {enabled: Boolean(address)},
  });

  const {data: usdcBal, isFetching: usdcLoading} = useReadContract({
    address: TOKENS.USDC.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {enabled: Boolean(address)},
  });

  const {data: usdtBal, isFetching: usdtLoading} = useReadContract({
    address: TOKENS.USDT.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {enabled: Boolean(address)},
  });

  const {data: daiBal, isFetching: daiLoading} = useReadContract({
    address: TOKENS.DAI.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {enabled: Boolean(address)},
  });

  const tokenBalances: Record<TokenSymbol, {raw: bigint | undefined; loading: boolean}> = {
    USDC: {raw: usdcBal as bigint | undefined, loading: usdcLoading},
    USDT: {raw: usdtBal as bigint | undefined, loading: usdtLoading},
    DAI: {raw: daiBal as bigint | undefined, loading: daiLoading},
  };

  useEffect(() => {
    if (!ready || !token) return;
    const ac = new AbortController();
    void (async () => {
      try {
        const s = await getSettings({signal: ac.signal});
        if (ac.signal.aborted) return;
        setDisplayName(s.displayName || "");
        setEmail(s.email || "");
        setPrefs({...PREF_DEFAULTS, ...(s.prefs as Record<PrefKey, boolean>)});
        setMemberSince(s.memberSince);
        setUsername(s.username);
      } catch (err) {
        if (isAbortError(err) || ac.signal.aborted) return;
        /* backend offline */
      }
    })();
    return () => ac.abort();
  }, [ready, token]);

  const saveAccount = async () => {
    setSaving(true);
    try {
      await ensureAuth();
      const s = await updateSettings({
        displayName,
        email,
        prefs: {...prefs, emailChannel: Boolean(email.trim()) && prefs.emailChannel},
      });
      setDisplayName(s.displayName);
      setEmail(s.email);
      setPrefs({...PREF_DEFAULTS, ...(s.prefs as Record<PrefKey, boolean>)});
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 1600);
    } catch {
      /* ignore */
    } finally {
      setSaving(false);
    }
  };

  const setPref = (key: PrefKey, next: boolean) => {
    setPrefs((prev) => {
      const updated = {...prev, [key]: next};
      void updateSettings({prefs: updated}).catch(() => {
        /* ignore */
      });
      return updated;
    });
  };

  const onBase = chainId === baseSepolia.id;

  return (
    <DashboardShell
      title="Settings"
      actions={
        <>
          <CreatePaymentButton />
          <Link href="/dashboard/notifications" className="dash-icon-btn" aria-label="Notifications">
            <IconBell />
          </Link>
        </>
      }
    >
      <div className="set-tabs" role="tablist" aria-label="Settings sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "account"}
          className={`set-tab${tab === "account" ? " is-active" : ""}`}
          onClick={() => setTab("account")}
        >
          <IconUser />
          Account
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "notifications"}
          className={`set-tab${tab === "notifications" ? " is-active" : ""}`}
          onClick={() => setTab("notifications")}
        >
          <IconBell />
          Notifications
        </button>
      </div>

      {tab === "account" && (
        <div className="set-stack">
          <section className="set-card">
            <h2 className="set-card__title">Your Identity</h2>
            <p className="set-card__lead">
              Envelope is non-custodial — your wallet is your account. No username or password
              required.
            </p>

            <div className="set-wallet">
              <span className="set-wallet__icon">
                <IconHex />
              </span>
              <div className="set-wallet__meta">
                <p className="set-wallet__addr">{shortAddress(address)}</p>
                <div className="set-wallet__tags">
                  <span className={`set-chip${isConnected ? " is-ok" : ""}`}>
                    ● {isConnected ? "Connected" : "Disconnected"}
                  </span>
                  <span className="set-chip is-net">
                    ○ {onBase ? "Celo Sepolia" : "Wrong network"}
                  </span>
                </div>
              </div>
            </div>

            <label className="set-field">
              <span className="set-field__label">Display name (optional)</span>
              <input
                className="set-field__input"
                type="text"
                value={displayName}
                placeholder="Enter a display name..."
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </label>
          </section>

          <section className="set-card">
            <h2 className="set-card__title">Wallet balances</h2>
            <p className="set-card__lead">
              Native CELO and Vault-supported ERC-20 balances on {NETWORK_NAME}, rounded to each
              asset&apos;s decimals.
            </p>
            {!isConnected || !address ? (
              <p className="set-balances__empty">Connect a wallet to load balances.</p>
            ) : (
              <ul className="set-balances" aria-label="Token balances">
                <li className="set-balance">
                  <span className="set-balance__asset">
                    <CeloIcon size={28} />
                    <span>
                      <span className="set-balance__symbol">CELO</span>
                      <span className="set-balance__name">Native · 18 decimals</span>
                    </span>
                  </span>
                  <span className="set-balance__amount mono">
                    {celoLoading && celoBal == null
                      ? "…"
                      : formatTokenBalance(celoBal?.value, celoBal?.decimals ?? 18)}
                  </span>
                </li>
                {SUPPORTED_TOKENS.map((symbol) => {
                  const meta = TOKENS[symbol];
                  const {raw, loading} = tokenBalances[symbol];
                  return (
                    <li key={symbol} className="set-balance">
                      <span className="set-balance__asset">
                        <TokenIcon symbol={symbol} size={28} />
                        <span>
                          <span className="set-balance__symbol">{symbol}</span>
                          <span className="set-balance__name">
                            {meta.name} · {meta.decimals} decimals
                          </span>
                        </span>
                      </span>
                      <span className="set-balance__amount mono">
                        {loading && raw == null
                          ? "…"
                          : formatTokenBalance(raw, meta.decimals)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="set-card">
            <h2 className="set-card__title">Deployed contracts</h2>
            <p className="set-card__lead">
              Celo Sepolia · Vault + PaymentNFT (deploy addresses from contracts.ts).
            </p>
            <ul className="set-contract-list">
              {(
                [
                  ["Vault", ADDRESSES.vault],
                  ["Payment NFT", ADDRESSES.paymentNft],
                  ["Merkle roots", ADDRESSES.merkleRootManager],
                  ["USDC", TOKENS.USDC.address],
                  ["USDT", TOKENS.USDT.address],
                  ["DAI", TOKENS.DAI.address],
                ] as const
              ).map(([label, addr]) => (
                <li key={label} className="set-contract-row">
                  <span className="set-contract-row__label">{label}</span>
                  <a
                    className="set-contract-row__addr mono"
                    href={`${EXPLORER_URL}/address/${addr}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {shortAddress(addr)}
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section className="set-card">
            <h2 className="set-card__title">Notification Email</h2>
            <p className="set-card__lead">
              Receive off-chain alerts for payment events. Your email is never stored on-chain.
            </p>
            <label className="set-field">
              <span className="set-field__label">Email address</span>
              <input
                className="set-field__input"
                type="email"
                value={email}
                placeholder="you@example.com"
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <div className="set-card__actions">
              {savedFlash && <span className="set-saved">Saved</span>}
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving}
                onClick={() => void saveAccount()}
              >
                Save Changes
              </button>
            </div>
          </section>

          <section className="set-card">
            <h2 className="set-card__title">Account Information</h2>
            <dl className="set-info">
              <div className="set-info__row">
                <dt>Username</dt>
                <dd>@{username || user?.username || "—"}</dd>
              </div>
              <div className="set-info__row">
                <dt>Account type</dt>
                <dd>Non-custodial wallet</dd>
              </div>
              <div className="set-info__row">
                <dt>Protocol</dt>
                <dd>Envelope v1.0</dd>
              </div>
              <div className="set-info__row">
                <dt>Network</dt>
                <dd>{NETWORK_NAME}</dd>
              </div>
              <div className="set-info__row">
                <dt>Member since</dt>
                <dd>{memberSince}</dd>
              </div>
            </dl>
          </section>
        </div>
      )}

      {tab === "notifications" && (
        <div className="set-stack">
          <section className="set-card">
            <h2 className="set-card__title">Payment Notifications</h2>
            <p className="set-card__lead">Alerts for activity on your payment certificates.</p>
            <div className="set-prefs">
              <PrefRow
                title="Certificate minted"
                desc="When a new ownership certificate is issued to your wallet."
                checked={prefs.certMinted}
                onChange={(v) => setPref("certMinted", v)}
              />
              <PrefRow
                title="Payment received"
                desc="When someone transfers a certificate to your address."
                checked={prefs.paymentReceived}
                onChange={(v) => setPref("paymentReceived", v)}
              />
              <PrefRow
                title="Certificate transferred"
                desc="When you send a certificate to another address."
                checked={prefs.certTransferred}
                onChange={(v) => setPref("certTransferred", v)}
              />
              <PrefRow
                title="Redemption completed"
                desc="When funds are released from a vault to your wallet."
                checked={prefs.redemptionCompleted}
                onChange={(v) => setPref("redemptionCompleted", v)}
              />
            </div>
          </section>

          <section className="set-card">
            <h2 className="set-card__title">Security Notifications</h2>
            <p className="set-card__lead">Alerts for wallet and protocol security events.</p>
            <div className="set-prefs">
              <PrefRow
                title="Wallet connection alerts"
                desc="Notify me of new connections from unrecognised devices."
                checked={prefs.walletAlerts}
                onChange={(v) => setPref("walletAlerts", v)}
              />
              <PrefRow
                title="Protocol updates"
                desc="Important Envelope contract or security announcements."
                checked={prefs.protocolUpdates}
                onChange={(v) => setPref("protocolUpdates", v)}
              />
            </div>
          </section>

          <section className="set-card">
            <h2 className="set-card__title">Notification Channels</h2>
            <p className="set-card__lead">Choose how you want to receive alerts.</p>
            <div className="set-prefs">
              <PrefRow
                title="Email"
                desc={
                  email.trim()
                    ? `Alerts will go to ${email.trim()}.`
                    : "Add an email address in Account settings to enable."
                }
                checked={prefs.emailChannel && Boolean(email.trim())}
                disabled={!email.trim()}
                onChange={(v) => setPref("emailChannel", v)}
              />
              <PrefRow
                title="Push notifications"
                desc="Browser push notifications (when supported)."
                checked={prefs.pushChannel}
                onChange={(v) => setPref("pushChannel", v)}
              />
            </div>
          </section>

          <p className="set-footnote">
            Notification preferences sync to your Envelope account in the backend database.
          </p>
        </div>
      )}
    </DashboardShell>
  );
}
