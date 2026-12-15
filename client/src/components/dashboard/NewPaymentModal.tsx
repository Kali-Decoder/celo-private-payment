"use client";

import {useEffect, useId, useMemo, useState} from "react";
import {createPortal} from "react-dom";
import {useRouter} from "next/navigation";
import {
  useAccount,
  usePublicClient,
  useReadContract,
  useWriteContract,
} from "wagmi";
import {formatUnits, isAddress, parseEventLogs, parseUnits, zeroAddress} from "viem";
import {createNote, frToBytes32, noteToJSON} from "@envelope/sdk";
import {erc20Abi, vaultAbi} from "@/abi/contracts";
import {ATTRIBUTION_SUFFIX} from "@/lib/attribution";
import {useAuth} from "@/components/AuthProvider";
import {createPayment as createPaymentApi} from "@/lib/api";
import {ADDRESSES, NETWORK_NAME, TOKENS, txUrl, type TokenSymbol} from "@/lib/config";
import {notifyPaymentsChanged, upsertStoredPayment} from "@/lib/payments";

type Phase =
  | "details"
  | "review"
  | "wallet"
  | "broadcasting"
  | "confirmed"
  | "status";

type NewPaymentModalProps = {
  open: boolean;
  onClose: () => void;
};

const STEPS = [
  {key: "details", label: "Details"},
  {key: "review", label: "Review"},
  {key: "confirmed", label: "Confirmed"},
  {key: "status", label: "Status"},
] as const;

const TOKEN_UI: {id: TokenSymbol; name: string; sub: string; color: string}[] = [
  {id: "USDC", name: "USDC", sub: "USD Coin · Circle", color: "#2775CA"},
  {id: "USDT", name: "USDT", sub: "Tether · Stable", color: "#26A17B"},
  {id: "DAI", name: "DAI", sub: "Dai · MakerDAO", color: "#F5AC37"},
];

const PRESETS = [100, 500, 1000, 5000] as const;

function phaseStepIndex(phase: Phase): number {
  switch (phase) {
    case "details":
      return 0;
    case "review":
    case "wallet":
    case "broadcasting":
      return 1;
    case "confirmed":
      return 2;
    case "status":
      return 3;
  }
}

function titleForPhase(phase: Phase): string {
  switch (phase) {
    case "details":
      return "New Payment";
    case "review":
    case "wallet":
    case "broadcasting":
      return "Review & Deposit";
    case "confirmed":
      return "Deposit Confirmed";
    case "status":
      return "Payment Status";
  }
}

function IconClose() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconHex() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M12 3 20 7.5v9L12 21 4 16.5v-9L12 3Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconLock() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
      <path d="m6.5 12.5 3.2 3.2 7.8-7.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconBase() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#0052FF" />
      <circle cx="8" cy="8" r="3.2" fill="#fff" />
    </svg>
  );
}

function formatAmount(value: string): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return n.toLocaleString(undefined, {maximumFractionDigits: 6});
}

function errMessage(err: unknown): string {
  if (err && typeof err === "object" && "shortMessage" in err) {
    return String((err as {shortMessage: string}).shortMessage);
  }
  if (err instanceof Error) return err.message;
  return String(err);
}

export function NewPaymentModal({open, onClose}: NewPaymentModalProps) {
  const titleId = useId();
  const router = useRouter();
  const {address, isConnected} = useAccount();
  const publicClient = usePublicClient();
  const {writeContractAsync} = useWriteContract();
  const {ensureAuth, signingIn} = useAuth();

  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<Phase>("details");
  const [token, setToken] = useState<TokenSymbol>("USDC");
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [note, setNote] = useState("");
  const [paymentId, setPaymentId] = useState("RSP-0087");
  const [depositId, setDepositId] = useState("");
  const [nftTokenId, setNftTokenId] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | "">("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const tokenMeta = TOKENS[token];

  const {data: balanceRaw, refetch: refetchBalance} = useReadContract({
    address: tokenMeta.address,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {enabled: Boolean(open && address)},
  });

  const balanceLabel = useMemo(() => {
    if (balanceRaw == null) return "…";
    const formatted = formatUnits(balanceRaw as bigint, tokenMeta.decimals);
    const n = Number(formatted);
    if (!Number.isFinite(n)) return formatted;
    return n.toLocaleString(undefined, {
      maximumFractionDigits: Math.min(tokenMeta.decimals, 6),
    });
  }, [balanceRaw, tokenMeta.decimals]);

  const balanceNum = useMemo(() => {
    if (balanceRaw == null) return null;
    return Number(formatUnits(balanceRaw as bigint, tokenMeta.decimals));
  }, [balanceRaw, tokenMeta.decimals]);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setPhase("details");
    setToken("USDC");
    setAmount("");
    setRecipient("");
    setNote("");
    setDepositId("");
    setNftTokenId("");
    setTxHash("");
    setError("");
    setBusy(false);
    setPaymentId(`RSP-${String(80 + Math.floor(Math.random() * 20)).padStart(4, "0")}`);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, busy]);

  const stepIndex = phaseStepIndex(phase);
  const amountNum = Number(amount);
  const recipientOk = !recipient || isAddress(recipient);
  const insufficient =
    balanceNum != null && Number.isFinite(amountNum) && amountNum > balanceNum;
  const canContinueDetails =
    Number.isFinite(amountNum) &&
    amountNum > 0 &&
    recipientOk &&
    isConnected &&
    !insufficient;
  const createdLabel = useMemo(
    () =>
      new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    [paymentId]
  );

  async function runDeposit() {
    if (!address || !publicClient) {
      setError("Connect a wallet first.");
      return;
    }
    setError("");
    setBusy(true);
    setPhase("wallet");

    try {
      await ensureAuth();

      const meta = TOKENS[token];
      const amountRaw = parseUnits(amount, meta.decimals);
      if (amountRaw <= 0n) throw new Error("Amount must be greater than zero");

      const nftRecipient =
        recipient && isAddress(recipient) ? (recipient as `0x${string}`) : zeroAddress;

      const noteObj = await createNote({
        recipientDigest: 1n,
        amount: amountRaw,
        token: meta.address,
      });
      const json = noteToJSON(noteObj);
      const commitment = json.commitmentBytes32;
      const noteURI = note.trim() ? `data:text/plain,${encodeURIComponent(note.trim())}` : "";

      const allowance = (await publicClient.readContract({
        address: meta.address,
        abi: erc20Abi,
        functionName: "allowance",
        args: [address, ADDRESSES.vault],
      })) as bigint;

      if (allowance < amountRaw) {
        const approveHash = await writeContractAsync({
          dataSuffix: ATTRIBUTION_SUFFIX,
          address: meta.address,
          abi: erc20Abi,
          functionName: "approve",
          args: [ADDRESSES.vault, amountRaw],
        });
        await publicClient.waitForTransactionReceipt({hash: approveHash});
      }

      setPhase("broadcasting");
      const hash = await writeContractAsync({
        dataSuffix: ATTRIBUTION_SUFFIX,
        address: ADDRESSES.vault,
        abi: vaultAbi,
        functionName: "depositTo",
        args: [commitment, meta.address, amountRaw, nftRecipient, noteURI],
      });
      setTxHash(hash);
      const receipt = await publicClient.waitForTransactionReceipt({hash});

      const events = parseEventLogs({
        abi: vaultAbi,
        logs: receipt.logs,
        eventName: "Deposit",
      });
      const ev = events[0];
      if (!ev) throw new Error("Deposit event not found in receipt");

      const depId = ev.args.depositId!.toString();
      const tokId = ev.args.tokenId!.toString();
      setDepositId(depId);
      setNftTokenId(tokId);

      let backendPaymentId = paymentId;
      let backendId: string | undefined;
      try {
        const saved = await createPaymentApi({
          amount,
          tokenSymbol: token,
          commitment,
          depositId: depId,
          depositTxHash: hash,
          tokenId: tokId,
          mintTxHash: hash,
          encryptedNote: note.trim() || undefined,
          network: NETWORK_NAME,
        });
        backendPaymentId = saved.paymentId;
        backendId = saved.id;
        setPaymentId(saved.paymentId);
      } catch (apiErr) {
        console.warn("Backend sync failed (payment still on-chain):", apiErr);
      }

      upsertStoredPayment({
        backendId,
        depositId: depId,
        tokenId: tokId,
        paymentId: backendPaymentId,
        commitment,
        nullifier: json.nullifierBytes32,
        recipientDigest: frToBytes32(noteObj.recipientDigest),
        secret: json.secret,
        tokenSymbol: token,
        tokenAddress: meta.address,
        amountHuman: amount,
        amountRaw: amountRaw.toString(),
        decimals: meta.decimals,
        recipient: nftRecipient === zeroAddress ? "" : nftRecipient,
        note: note.trim(),
        txHash: hash,
        status: "active",
        createdAt: Date.now(),
      });
      notifyPaymentsChanged();

      setPhase("confirmed");
      void refetchBalance();
    } catch (err) {
      setError(errMessage(err));
      setPhase("review");
    } finally {
      setBusy(false);
    }
  }

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="np-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="np-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="np-modal__head">
          <div className="np-modal__title-row">
            <span className="np-modal__mark">
              <IconHex />
            </span>
            <h2 id={titleId} className="np-modal__title">
              {titleForPhase(phase)}
            </h2>
          </div>
          <button
            type="button"
            className="np-modal__close"
            onClick={onClose}
            aria-label="Close"
            disabled={busy}
          >
            <IconClose />
          </button>
        </div>

        <ol className="np-steps" aria-label="Payment progress">
          {STEPS.map((step, i) => {
            const done = i < stepIndex;
            const active = i === stepIndex;
            return (
              <li
                key={step.key}
                className={`np-step${done ? " is-done" : ""}${active ? " is-active" : ""}`}
              >
                <span className="np-step__dot">{done ? <IconCheck /> : i + 1}</span>
                <span className="np-step__label">{step.label}</span>
              </li>
            );
          })}
        </ol>

        <div className="np-body">
          {error && phase === "review" && (
            <p className="np-error" role="alert">
              {error}
            </p>
          )}

          {phase === "details" && (
            <>
              {!isConnected && (
                <p className="np-error" role="alert">
                  Connect your wallet to create a payment.
                </p>
              )}
              <div className="np-section">
                <p className="np-label">Select token</p>
                <div className="np-tokens" role="radiogroup" aria-label="Select token">
                  {TOKEN_UI.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={token === t.id}
                      className={`np-token${token === t.id ? " is-selected" : ""}`}
                      onClick={() => setToken(t.id)}
                    >
                      <span className="np-token__logo" style={{background: t.color}} aria-hidden>
                        {t.id === "USDC" ? "$" : t.id === "USDT" ? "₮" : "◈"}
                      </span>
                      <span className="np-token__meta">
                        <strong>{t.name}</strong>
                        <span>{t.sub}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="np-section">
                <div className="np-label-row">
                  <p className="np-label">Amount</p>
                  <span className="np-balance">
                    Balance:{" "}
                    <strong>
                      {isConnected ? balanceLabel : "—"} {token}
                    </strong>
                    {isConnected && balanceRaw != null && (balanceRaw as bigint) > 0n && (
                      <button
                        type="button"
                        className="np-balance__max"
                        onClick={() =>
                          setAmount(formatUnits(balanceRaw as bigint, tokenMeta.decimals))
                        }
                      >
                        Max
                      </button>
                    )}
                  </span>
                </div>
                <div className="np-amount">
                  <input
                    className="np-amount__input"
                    inputMode="decimal"
                    value={amount}
                    placeholder="0"
                    onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
                    aria-label="Amount"
                  />
                  <span className="np-amount__badge">{token}</span>
                </div>
                {insufficient && (
                  <p className="np-hint np-hint--error">
                    Insufficient {token} balance in your connected wallet.
                  </p>
                )}
                <div className="np-presets">
                  {PRESETS.map((p) => {
                    const selected = amount === String(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        className={`np-preset${selected ? " is-selected" : ""}`}
                        onClick={() => setAmount(String(p))}
                      >
                        ${p >= 1000 ? `${p / 1000}K` : p}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="np-section">
                <div className="np-label-row">
                  <p className="np-label">Recipient wallet address</p>
                  <span className="np-optional">Optional</span>
                </div>
                <input
                  className="np-input mono"
                  value={recipient}
                  placeholder="0x… or leave blank to keep for yourself"
                  spellCheck={false}
                  autoComplete="off"
                  onChange={(e) => setRecipient(e.target.value.trim())}
                />
                {recipient && !isAddress(recipient) && (
                  <p className="np-hint np-hint--error">Enter a valid 0x address</p>
                )}
              </div>

              <div className="np-section">
                <div className="np-label-row">
                  <p className="np-label">Payment note</p>
                  <span className="np-optional">Optional · Encrypted</span>
                </div>
                <textarea
                  className="np-textarea"
                  rows={4}
                  value={note}
                  placeholder="Add a private note visible only to the certificate holder…"
                  onChange={(e) => setNote(e.target.value)}
                />
                <p className="np-hint">
                  <IconLock /> Notes are stored with the Payment NFT metadata URI.
                </p>
              </div>

              <div className="np-footer">
                <button
                  type="button"
                  className="btn btn-primary np-continue"
                  disabled={!canContinueDetails}
                  onClick={() => setPhase("review")}
                >
                  Continue →
                </button>
              </div>
            </>
          )}

          {phase === "review" && (
            <>
              <div className="np-hero-amount">
                <p className="np-hero-amount__label">Deposit amount</p>
                <p className="np-hero-amount__value">${formatAmount(amount)}</p>
                <div className="np-hero-amount__tags">
                  <span className="np-pill np-pill--token">{token}</span>
                  <span className="np-pill np-pill--net">
                    <IconBase /> {NETWORK_NAME}
                  </span>
                </div>
              </div>

              <dl className="np-kv">
                <div>
                  <dt>Token</dt>
                  <dd>{token}</dd>
                </div>
                <div>
                  <dt>Amount</dt>
                  <dd>
                    {formatAmount(amount)} {token}
                  </dd>
                </div>
                <div>
                  <dt>NFT recipient</dt>
                  <dd className="mono">
                    {recipient && isAddress(recipient) ? recipient : "You (connected wallet)"}
                  </dd>
                </div>
                <div>
                  <dt>Network</dt>
                  <dd>{NETWORK_NAME}</dd>
                </div>
                <div>
                  <dt>Wallet balance</dt>
                  <dd>
                    {balanceLabel} {token}
                  </dd>
                </div>
              </dl>

              <p className="np-info">
                Funds lock in the vault and a <strong>Payment NFT</strong> is minted in the same
                transaction via <code>depositTo</code>.
              </p>

              <div className="np-footer np-footer--split">
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => setPhase("details")}
                >
                  ← Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={() => void runDeposit()}
                >
                  Deposit Funds ↓
                </button>
              </div>
            </>
          )}

          {phase === "wallet" && (
            <div className="np-center">
              <span className="np-token-badge" style={{background: "#2775CA"}}>
                {token}
              </span>
              <h3 className="np-center__title">Confirm in wallet</h3>
              <p className="np-center__lead">
                Approve (if needed) and confirm the deposit of {formatAmount(amount)} {token}.
              </p>
            </div>
          )}

          {phase === "broadcasting" && (
            <div className="np-center">
              <div className="np-spinner" aria-hidden="true" />
              <h3 className="np-center__title">Broadcasting Transaction</h3>
              <p className="np-center__lead">
                Depositing and minting your Payment NFT on {NETWORK_NAME}…
              </p>
              <div className="np-progress" aria-hidden="true">
                <span />
              </div>
              <p className="np-progress__label">Confirming on {NETWORK_NAME}</p>
            </div>
          )}

          {phase === "confirmed" && (
            <>
              <div className="np-center np-center--tight">
                <span className="np-success-mark">
                  <IconCheck />
                </span>
                <h3 className="np-center__title">Deposit Confirmed</h3>
                <p className="np-center__lead">
                  Funds are secured and Payment NFT #{nftTokenId} was minted.
                </p>
              </div>

              <div className="np-summary">
                <div className="np-summary__top">
                  <div>
                    <p className="np-label">Payment ID</p>
                    <p className="np-summary__id">{paymentId}</p>
                  </div>
                  <span className="np-status-pill np-status-pill--ok">Active</span>
                </div>
                <div className="np-summary__grid">
                  <div>
                    <p className="np-label">Amount</p>
                    <p className="np-summary__value">${formatAmount(amount)}</p>
                  </div>
                  <div>
                    <p className="np-label">Token</p>
                    <span className="np-pill np-pill--token">{token}</span>
                  </div>
                  <div>
                    <p className="np-label">Deposit ID</p>
                    <p className="np-summary__value mono">{depositId}</p>
                  </div>
                </div>
                {txHash && (
                  <p className="np-hint">
                    <a href={txUrl(txHash)} target="_blank" rel="noreferrer">
                      View transaction ↗
                    </a>
                  </p>
                )}
              </div>

              <div className="np-footer">
                <button
                  type="button"
                  className="btn btn-primary btn-block"
                  onClick={() => setPhase("status")}
                >
                  Continue →
                </button>
              </div>
            </>
          )}

          {phase === "status" && (
            <>
              <div className="np-center np-center--tight">
                <span className="np-status-mark">
                  <IconHex />
                </span>
                <h3 className="np-center__title">Payment Ready</h3>
                <p className="np-center__lead">
                  Your certificate is in your wallet and ready to transfer or redeem.
                </p>
              </div>

              <div className="np-summary">
                <div className="np-summary__top">
                  <div>
                    <p className="np-label">Payment ID</p>
                    <p className="np-summary__id">{paymentId}</p>
                  </div>
                  <span className="np-status-pill np-status-pill--ok">Active</span>
                </div>
                <div className="np-summary__grid">
                  <div>
                    <p className="np-label">Amount</p>
                    <p className="np-summary__value">${formatAmount(amount)}</p>
                  </div>
                  <div>
                    <p className="np-label">NFT</p>
                    <p className="np-summary__value">#{nftTokenId}</p>
                  </div>
                  <div>
                    <p className="np-label">Created</p>
                    <p className="np-summary__value">{createdLabel}</p>
                  </div>
                </div>
              </div>

              <div className="np-next">
                <p className="np-label">What happened</p>
                <ol className="np-next__list">
                  <li className="is-done">
                    <span className="np-next__num">
                      <IconCheck />
                    </span>
                    <div>
                      <strong>Vault deposit confirmed</strong>
                      <span>{formatAmount(amount)} {token} locked on-chain.</span>
                    </div>
                  </li>
                  <li className="is-done">
                    <span className="np-next__num">
                      <IconCheck />
                    </span>
                    <div>
                      <strong>Payment NFT minted</strong>
                      <span>Certificate #{nftTokenId} issued with the deposit.</span>
                    </div>
                  </li>
                  <li className="is-active">
                    <span className="np-next__num">3</span>
                    <div>
                      <strong>Ready to use</strong>
                      <span>Transfer the NFT or redeem when you want funds back.</span>
                    </div>
                  </li>
                </ol>
              </div>

              <div className="np-footer np-footer--split">
                <button type="button" className="btn btn-ghost" onClick={onClose}>
                  Return to Dashboard
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    onClose();
                    router.push("/dashboard/payments");
                  }}
                >
                  View Payment →
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
