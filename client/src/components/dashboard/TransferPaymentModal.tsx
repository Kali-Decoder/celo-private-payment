"use client";

import {useEffect, useId, useState} from "react";
import {createPortal} from "react-dom";
import {useRouter} from "next/navigation";
import {
  useAccount,
  usePublicClient,
  useWriteContract,
} from "wagmi";
import {getAddress, isAddress} from "viem";
import {paymentNftAbi} from "@/abi/contracts";
import {ATTRIBUTION_SUFFIX} from "@/lib/attribution";
import {useAuth} from "@/components/AuthProvider";
import {transferPaymentApi} from "@/lib/api";
import {ADDRESSES, txUrl} from "@/lib/config";
import {notifyPaymentsChanged} from "@/lib/payments";
import {shortAddress, type Payment} from "@/components/dashboard/data";
import {CeloIcon} from "@/components/TokenIcon";

type Phase = "setup" | "review" | "wallet" | "transferring" | "complete";

type TransferPaymentModalProps = {
  open: boolean;
  payment: Payment | null;
  onClose: () => void;
};

const STEPS = [
  {key: "setup", label: "Setup"},
  {key: "review", label: "Review"},
  {key: "confirm", label: "Confirm"},
  {key: "complete", label: "Complete"},
] as const;

function phaseStepIndex(phase: Phase): number {
  switch (phase) {
    case "setup":
      return 0;
    case "review":
      return 1;
    case "wallet":
    case "transferring":
      return 2;
    case "complete":
      return 3;
  }
}

function titleForPhase(phase: Phase): string {
  switch (phase) {
    case "setup":
      return "Transfer Ownership";
    case "review":
      return "Review Transfer";
    case "wallet":
    case "transferring":
      return "Wallet Confirmation";
    case "complete":
      return "Transfer Complete";
  }
}

function shortAddr(addr: string): string {
  if (addr.length < 12) return addr;
  return `${addr.slice(0, 8)}…${addr.slice(-5)}`;
}

function errMessage(err: unknown): string {
  if (err && typeof err === "object" && "shortMessage" in err) {
    return String((err as {shortMessage: string}).shortMessage);
  }
  if (err instanceof Error) return err.message;
  return String(err);
}

function IconClose() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
      <path
        d="m6.5 12.5 3.2 3.2 7.8-7.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconShield() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path
        d="M12 3 5 6v5c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="m9.5 12 1.8 1.8 3.4-3.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconWarn() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
      <path d="M12 4 3.5 19h17L12 4Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 10v4.5M12 17.5h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function IconWallet() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
      <rect x="3" y="6" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3 10h18" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="16.5" cy="14" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function TransferPaymentModal({open, payment, onClose}: TransferPaymentModalProps) {
  const titleId = useId();
  const router = useRouter();
  const {address, isConnected} = useAccount();
  const publicClient = usePublicClient();
  const {writeContractAsync} = useWriteContract();
  const {ensureAuth} = useAuth();

  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<Phase>("setup");
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | "">("");
  const [timestamp, setTimestamp] = useState("");

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setPhase("setup");
    setRecipient("");
    setMessage("");
    setCopied(false);
    setBusy(false);
    setError("");
    setTxHash("");
    setTimestamp("");
  }, [open, payment?.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, busy]);

  if (!mounted || !open || !payment) return null;

  const stepIndex = phaseStepIndex(phase);
  const recipientTrim = recipient.trim();
  const recipientOk = isAddress(recipientTrim);
  const nftTokenId = (payment.nftTokenId || payment.tokenId || "").replace(/^#/, "");
  const canContinueSetup =
    recipientOk &&
    Boolean(nftTokenId) &&
    isConnected &&
    (!address || getAddress(recipientTrim) !== getAddress(address));

  const copyHash = async () => {
    if (!txHash) return;
    try {
      await navigator.clipboard.writeText(txHash);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      /* ignore */
    }
  };

  async function runTransfer() {
    if (!payment || !address || !publicClient) {
      setError("Connect a wallet first.");
      return;
    }
    if (!recipientOk) {
      setError("Enter a valid recipient address.");
      return;
    }
    if (!nftTokenId) {
      setError("Missing NFT token id for this payment.");
      return;
    }

    const to = getAddress(recipientTrim);
    if (to === getAddress(address)) {
      setError("Cannot transfer to your own wallet.");
      return;
    }

    setError("");
    setBusy(true);
    setPhase("wallet");

    try {
      await ensureAuth();

      const owner = (await publicClient.readContract({
        address: ADDRESSES.paymentNft,
        abi: paymentNftAbi,
        functionName: "ownerOf",
        args: [BigInt(nftTokenId)],
      })) as `0x${string}`;

      if (getAddress(owner) !== getAddress(address)) {
        throw new Error("Connected wallet does not own this Payment NFT");
      }

      const hash = await writeContractAsync({
        dataSuffix: ATTRIBUTION_SUFFIX,
        address: ADDRESSES.paymentNft,
        abi: paymentNftAbi,
        functionName: "safeTransferFrom",
        args: [address, to, BigInt(nftTokenId)],
      });
      setTxHash(hash);
      setPhase("transferring");
      await publicClient.waitForTransactionReceipt({hash});

      try {
        await transferPaymentApi(payment.id, {
          toWallet: to,
          transferTxHash: hash,
          message: message.trim() || undefined,
        });
      } catch (apiErr) {
        console.warn("Backend transfer sync failed:", apiErr);
      }
      notifyPaymentsChanged();

      setTimestamp(
        new Date().toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })
      );
      setPhase("complete");
    } catch (err) {
      setError(errMessage(err));
      setPhase("review");
    } finally {
      setBusy(false);
    }
  }

  return createPortal(
    <div
      className="np-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="np-modal tf-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="np-modal__head">
          <div className="np-modal__title-row">
            {(phase === "review" || phase === "complete") && (
              <button
                type="button"
                className="tf-back-icon"
                aria-label="Back"
                disabled={busy}
                onClick={() => {
                  if (phase === "review") setPhase("setup");
                  else onClose();
                }}
              >
                ←
              </button>
            )}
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

        <ol className="np-steps rd-steps" aria-label="Transfer progress">
          {STEPS.map((step, i) => {
            const done = i < stepIndex || (phase === "complete" && i <= stepIndex);
            const active = i === stepIndex && phase !== "complete";
            const completeActive = phase === "complete" && i === 3;
            return (
              <li
                key={step.key}
                className={`np-step${done || completeActive ? " is-done" : ""}${
                  active ? " is-active" : ""
                }`}
              >
                <span className="np-step__dot">
                  {done || completeActive ? <IconCheck /> : i + 1}
                </span>
                <span className="np-step__label">{step.label}</span>
              </li>
            );
          })}
        </ol>

        <div className="np-body">
          {error && (phase === "setup" || phase === "review") && (
            <p className="np-error" role="alert">
              {error}
            </p>
          )}

          {phase === "setup" && (
            <>
              <div className="tf-asset">
                <span className="tf-asset__icon">
                  <IconShield />
                </span>
                <div>
                  <p className="np-label">Transferring ownership of</p>
                  <p className="tf-asset__id">{payment.paymentId}</p>
                  <p className="tf-asset__sub">
                    Payment NFT {payment.tokenId} · Celo Sepolia
                  </p>
                </div>
              </div>

              {!nftTokenId && (
                <p className="np-error" role="alert">
                  This payment has no on-chain NFT id yet, so it cannot be transferred.
                </p>
              )}

              <div className="np-section">
                <p className="np-label">Recipient wallet address</p>
                <input
                  className="np-input mono"
                  value={recipient}
                  placeholder="0x…"
                  spellCheck={false}
                  autoComplete="off"
                  onChange={(e) => setRecipient(e.target.value.trim())}
                />
                <p className="np-hint">
                  This wallet will receive Payment NFT #{nftTokenId || "—"} via{" "}
                  <code>safeTransferFrom</code>.
                </p>
                {recipientTrim && !recipientOk && (
                  <p className="np-hint np-hint--error">Enter a valid 0x address</p>
                )}
                {recipientOk &&
                  address &&
                  getAddress(recipientTrim) === getAddress(address) && (
                    <p className="np-hint np-hint--error">Cannot transfer to yourself</p>
                  )}
              </div>

              <div className="np-section">
                <div className="np-label-row">
                  <p className="np-label">Transfer message</p>
                  <span className="np-optional">Optional</span>
                </div>
                <textarea
                  className="np-textarea"
                  rows={3}
                  value={message}
                  placeholder="Add a note for the new owner…"
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              <div className="np-footer np-footer--split">
                <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!canContinueSetup}
                  onClick={() => setPhase("review")}
                >
                  Continue →
                </button>
              </div>
            </>
          )}

          {phase === "review" && (
            <>
              <div className="tf-asset">
                <span className="tf-asset__icon">
                  <IconShield />
                </span>
                <div>
                  <p className="np-label">Transferring ownership of</p>
                  <p className="tf-asset__id">{payment.paymentId}</p>
                  <p className="tf-asset__sub">
                    NFT #{nftTokenId} · {payment.amountLabel || "Vault locked"}
                  </p>
                </div>
              </div>

              <dl className="np-kv">
                <div>
                  <dt>Payment ID</dt>
                  <dd>{payment.paymentId}</dd>
                </div>
                <div>
                  <dt>NFT token</dt>
                  <dd>#{nftTokenId}</dd>
                </div>
                <div>
                  <dt>From</dt>
                  <dd className="mono">{shortAddress(address)}</dd>
                </div>
                <div>
                  <dt>Recipient</dt>
                  <dd className="mono tf-recipient">{recipientTrim}</dd>
                </div>
                <div>
                  <dt>Network</dt>
                  <dd className="rd-network">
                    <CeloIcon size={14} />
                    Celo Sepolia
                  </dd>
                </div>
                <div>
                  <dt>Message</dt>
                  <dd className="tf-msg">
                    {message.trim() ? "Included" : "None"}
                    {message.trim() ? <IconCheck /> : null}
                  </dd>
                </div>
              </dl>

              <div className="tf-warn">
                <IconWarn />
                <div>
                  <strong>This action is irreversible</strong>
                  <p>
                    After transfer, {shortAddr(recipientTrim)} owns the certificate and can redeem
                    the locked funds. You will no longer control this NFT.
                  </p>
                </div>
              </div>

              <div className="np-footer np-footer--split">
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => setPhase("setup")}
                >
                  ← Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={() => void runTransfer()}
                >
                  Confirm Transfer →
                </button>
              </div>
            </>
          )}

          {phase === "wallet" && (
            <div className="np-center">
              <span className="tf-wallet-mark">
                <IconWallet />
              </span>
              <h3 className="np-center__title">Confirm in wallet</h3>
              <p className="np-center__lead">
                Approve <code>safeTransferFrom</code> for NFT #{nftTokenId} to{" "}
                {shortAddr(recipientTrim)}.
              </p>
              <p className="np-progress__label">Waiting for approval</p>
            </div>
          )}

          {phase === "transferring" && (
            <div className="np-center">
              <div className="np-spinner" aria-hidden="true" />
              <h3 className="np-center__title">Transferring Ownership</h3>
              <p className="np-center__lead">
                Submitting to Celo Sepolia. This usually takes under 30 seconds.
              </p>
              <div className="np-progress tf-progress" aria-hidden="true">
                <span />
              </div>
              <p className="np-progress__label">Confirming on Celo Sepolia</p>
            </div>
          )}

          {phase === "complete" && (
            <>
              <div className="np-center np-center--tight">
                <span className="np-success-mark">
                  <IconCheck />
                </span>
                <h3 className="np-center__title">Transfer Successful</h3>
                <p className="np-center__lead">
                  Payment NFT #{nftTokenId} was transferred on Celo Sepolia.
                </p>
              </div>

              <div className="np-summary">
                <div className="np-summary__top">
                  <div>
                    <p className="np-label">Payment ID</p>
                    <p className="rd-id-accent">{payment.paymentId}</p>
                  </div>
                  <span className="tf-transferred">Transferred</span>
                </div>
                <dl className="np-kv">
                  <div>
                    <dt>NFT</dt>
                    <dd>#{nftTokenId}</dd>
                  </div>
                  <div>
                    <dt>Recipient</dt>
                    <dd className="mono">{shortAddress(recipientTrim)}</dd>
                  </div>
                  <div>
                    <dt>Timestamp</dt>
                    <dd>{timestamp}</dd>
                  </div>
                  {txHash && (
                    <div>
                      <dt>Tx hash</dt>
                      <dd className="rd-hash">
                        <a
                          className="mono"
                          href={txUrl(txHash)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {txHash.slice(0, 8)}…{txHash.slice(-6)}
                        </a>
                        <button type="button" className="rd-copy" onClick={() => void copyHash()}>
                          {copied ? "Copied" : "Copy"}
                        </button>
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="tf-note">
                <p>
                  You no longer hold this certificate. The recipient now controls the payment and
                  can redeem or transfer it at any time.
                </p>
              </div>

              <div className="np-footer np-footer--split">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    onClose();
                    router.push("/dashboard/payments");
                  }}
                >
                  Return to Payments
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    onClose();
                    router.push("/dashboard/payments");
                  }}
                >
                  View Payments →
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
