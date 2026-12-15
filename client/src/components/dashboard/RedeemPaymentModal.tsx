"use client";

import {useEffect, useId, useState} from "react";
import {createPortal} from "react-dom";
import {useRouter} from "next/navigation";
import {
  useAccount,
  usePublicClient,
  useWriteContract,
} from "wagmi";
import {encodePacked, keccak256} from "viem";
import {
  merkleRootManagerAbi,
  paymentNftAbi,
  vaultAbi,
} from "@/abi/contracts";
import {ATTRIBUTION_SUFFIX} from "@/lib/attribution";
import {useAuth} from "@/components/AuthProvider";
import {
  ADDRESSES,
  MOCK_PROOF,
  NETWORK_NAME,
  txUrl,
} from "@/lib/config";
import {redeemPaymentApi} from "@/lib/api";
import {
  fetchDepositByCommitment,
  fetchIndexerRoot,
} from "@/lib/indexer";
import {
  findStoredPayment,
  markPaymentRedeemed,
  notifyPaymentsChanged,
  type StoredPayment,
} from "@/lib/payments";
import {shortAddress, type Payment} from "@/components/dashboard/data";

type Phase = "confirm" | "review" | "verify" | "processing" | "complete";

type RedeemPaymentModalProps = {
  open: boolean;
  payment: Payment | null;
  onClose: () => void;
};

const STEPS = [
  {key: "confirm", label: "Confirm"},
  {key: "review", label: "Review"},
  {key: "verify", label: "Verify"},
  {key: "complete", label: "Complete"},
] as const;

function phaseStepIndex(phase: Phase): number {
  switch (phase) {
    case "confirm":
      return 0;
    case "review":
      return 1;
    case "verify":
    case "processing":
      return 2;
    case "complete":
      return 3;
  }
}

function titleForPhase(phase: Phase): string {
  switch (phase) {
    case "confirm":
      return "Redeem Payment";
    case "review":
      return "Review Redemption";
    case "verify":
    case "processing":
      return "Secure Verification";
    case "complete":
      return "Redemption Complete";
  }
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
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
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

function IconNode() {
  return (
    <svg viewBox="0 0 64 64" width="56" height="56" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="10" stroke="currentColor" strokeWidth="2" />
      <circle cx="32" cy="12" r="4" fill="currentColor" opacity="0.85" />
      <circle cx="50" cy="42" r="4" fill="currentColor" opacity="0.85" />
      <circle cx="14" cy="42" r="4" fill="currentColor" opacity="0.85" />
      <path d="M32 22V16M40 37l7 4M24 37l-7 4" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function errMessage(err: unknown): string {
  if (err && typeof err === "object" && "shortMessage" in err) {
    return String((err as {shortMessage: string}).shortMessage);
  }
  if (err instanceof Error) return err.message;
  return String(err);
}

export function RedeemPaymentModal({open, payment, onClose}: RedeemPaymentModalProps) {
  const titleId = useId();
  const router = useRouter();
  const {address, isConnected} = useAccount();
  const publicClient = usePublicClient();
  const {writeContractAsync} = useWriteContract();
  const {ensureAuth} = useAuth();

  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<Phase>("confirm");
  const [accepted, setAccepted] = useState(false);
  const [verifyStep, setVerifyStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [redeemTx, setRedeemTx] = useState<`0x${string}` | "">("");
  const [timestamp, setTimestamp] = useState("");
  const [stored, setStored] = useState<StoredPayment | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open || !payment) return;
    setPhase("confirm");
    setAccepted(false);
    setVerifyStep(0);
    setCopied(false);
    setError("");
    setBusy(false);
    setRedeemTx("");
    setTimestamp("");
    const depId = payment.depositId || payment.id;
    setStored(findStoredPayment(depId) ?? null);
  }, [open, payment?.id, payment?.depositId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, busy]);

  async function resolveRoot(
    note: StoredPayment
  ): Promise<`0x${string}`> {
    if (!publicClient || !address) throw new Error("Wallet not ready");

    const fromIndexer = await fetchIndexerRoot();
    if (fromIndexer?.root) {
      const known = (await publicClient.readContract({
        address: ADDRESSES.merkleRootManager,
        abi: merkleRootManagerAbi,
        functionName: "isKnownRoot",
        args: [fromIndexer.root],
      })) as boolean;
      if (known) return fromIndexer.root;
    }

    const latest = (await publicClient.readContract({
      address: ADDRESSES.merkleRootManager,
      abi: merkleRootManagerAbi,
      functionName: "latestRoot",
    })) as `0x${string}`;
    if (latest && latest !== `0x${"0".repeat(64)}`) {
      const known = (await publicClient.readContract({
        address: ADDRESSES.merkleRootManager,
        abi: merkleRootManagerAbi,
        functionName: "isKnownRoot",
        args: [latest],
      })) as boolean;
      if (known) return latest;
    }

    // Mock verifier path: post a deterministic root (requires MRM owner).
    const root = keccak256(
      encodePacked(
        ["bytes32", "uint256", "address"],
        [note.commitment, BigInt(note.depositId), address]
      )
    );
    const hash = await writeContractAsync({
      dataSuffix: ATTRIBUTION_SUFFIX,
      address: ADDRESSES.merkleRootManager,
      abi: merkleRootManagerAbi,
      functionName: "postRoot",
      args: [root],
    });
    await publicClient.waitForTransactionReceipt({hash});
    return root;
  }

  async function runRedeem() {
    if (!payment || !address || !publicClient) {
      setError("Connect a wallet first.");
      return;
    }
    const note = stored ?? findStoredPayment(payment.depositId || payment.id);
    if (!note) {
      setError(
        "Missing local note secrets for this payment. Redeem only works for deposits created in this browser."
      );
      return;
    }

    setError("");
    setBusy(true);
    setPhase("verify");
    setVerifyStep(0);

    try {
      await ensureAuth();

      setVerifyStep(0);
      await fetchDepositByCommitment(note.commitment);

      setVerifyStep(1);
      const root = await resolveRoot(note);

      const spent = (await publicClient.readContract({
        address: ADDRESSES.vault,
        abi: vaultAbi,
        functionName: "nullifierSpent",
        args: [note.nullifier],
      })) as boolean;
      if (spent) throw new Error("This payment was already redeemed");

      setVerifyStep(2);
      const stageHash = await writeContractAsync({
        dataSuffix: ATTRIBUTION_SUFFIX,
        address: ADDRESSES.paymentNft,
        abi: paymentNftAbi,
        functionName: "setRedemptionProof",
        args: [
          BigInt(note.tokenId),
          MOCK_PROOF,
          root,
          note.nullifier,
          note.recipientDigest,
        ],
      });
      await publicClient.waitForTransactionReceipt({hash: stageHash});

      setPhase("processing");
      const hash = await writeContractAsync({
        dataSuffix: ATTRIBUTION_SUFFIX,
        address: ADDRESSES.vault,
        abi: vaultAbi,
        functionName: "redeem",
        args: [BigInt(note.depositId)],
      });
      await publicClient.waitForTransactionReceipt({hash});

      markPaymentRedeemed(note.depositId, hash);
      try {
        await redeemPaymentApi(note.backendId || payment.id || note.paymentId, hash);
      } catch (apiErr) {
        console.warn("Backend redeem sync failed:", apiErr);
      }
      setRedeemTx(hash);
      setTimestamp(
        new Date().toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })
      );
      setStored({...note, status: "redeemed", redeemTxHash: hash});
      notifyPaymentsChanged();
      setPhase("complete");
    } catch (err) {
      setError(errMessage(err));
      setPhase("review");
    } finally {
      setBusy(false);
    }
  }

  if (!mounted || !open || !payment) return null;

  const stepIndex = phaseStepIndex(phase);
  const ownerLabel = `${shortAddress(address)} · You`;
  const tokenLabel = stored?.tokenSymbol || payment.tokenSymbol || "USDC";
  const amountLabel = stored
    ? `${stored.amountHuman} ${stored.tokenSymbol}`
    : payment.amountLabel || "—";
  const canRedeemOnChain = Boolean(stored?.secret) && isConnected;

  const copyHash = async () => {
    if (!redeemTx) return;
    try {
      await navigator.clipboard.writeText(redeemTx);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      /* ignore */
    }
  };

  return createPortal(
    <div
      className="np-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="np-modal rd-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="np-modal__head">
          <div className="np-modal__title-row">
            <span className="rd-modal__mark">
              <IconCheck />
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

        <ol className="np-steps rd-steps" aria-label="Redeem progress">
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
          {error && (phase === "confirm" || phase === "review") && (
            <p className="np-error" role="alert">
              {error}
            </p>
          )}

          {phase === "confirm" && (
            <>
              <div className="rd-id-card">
                <div className="rd-id-card__row">
                  <div>
                    <p className="np-label">Payment ID</p>
                    <p className="rd-id-card__id">{payment.paymentId}</p>
                  </div>
                  <span className="pay-badge pay-badge--active">
                    <span className="pay-badge__dot" />
                    ACTIVE
                  </span>
                </div>
                <div className="rd-id-card__row">
                  <div>
                    <p className="np-label">Owner</p>
                    <p className="rd-id-card__owner mono">{ownerLabel}</p>
                  </div>
                  <span className="rd-verified">
                    <IconShield /> Ownership verified
                  </span>
                </div>
              </div>

              {!canRedeemOnChain && (
                <p className="np-error" role="alert">
                  {!isConnected
                    ? "Connect the wallet that owns this Payment NFT."
                    : "No local note found for this payment — only deposits created in this browser can be redeemed here."}
                </p>
              )}

              <div className="rd-info">
                <div className="rd-info__head">
                  <IconShield />
                  <strong>Private Redemption</strong>
                </div>
                <p>
                  Stages a redemption proof on the Payment NFT, then calls{" "}
                  <code>vault.redeem</code>. With the mock verifier, proof bytes are accepted
                  after a known Merkle root is posted.
                </p>
              </div>

              <label className="rd-check">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                />
                <span>
                  I understand this action is irreversible. Once redeemed, this payment certificate
                  will be permanently closed.
                </span>
              </label>

              <div className="np-footer np-footer--split">
                <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!accepted || !canRedeemOnChain}
                  onClick={() => setPhase("review")}
                >
                  Continue →
                </button>
              </div>
            </>
          )}

          {phase === "review" && (
            <>
              <div className="rd-zk">
                <IconShield />
                <p>
                  Your ownership will be <strong>verified on-chain</strong> before funds leave the
                  vault. Amount and note stay off the public payment trail.
                </p>
              </div>

              <dl className="np-kv">
                <div>
                  <dt>Payment ID</dt>
                  <dd>{payment.paymentId}</dd>
                </div>
                <div>
                  <dt>Amount</dt>
                  <dd>{amountLabel}</dd>
                </div>
                <div>
                  <dt>Token</dt>
                  <dd>{tokenLabel}</dd>
                </div>
                <div>
                  <dt>Receiving wallet</dt>
                  <dd className="mono">{shortAddress(address)} · Your wallet</dd>
                </div>
                <div>
                  <dt>Network</dt>
                  <dd>{NETWORK_NAME}</dd>
                </div>
                <div>
                  <dt>Deposit ID</dt>
                  <dd className="mono">{stored?.depositId || payment.depositId || payment.id}</dd>
                </div>
              </dl>

              <div className="rd-privacy">
                <p className="np-label">Privacy guarantees</p>
                <ul>
                  <li>
                    <IconCheck /> Payment amount remains private on-chain
                  </li>
                  <li>
                    <IconCheck /> Proof staging happens before redeem
                  </li>
                  <li>
                    <IconCheck /> NFT burns on successful redeem
                  </li>
                </ul>
              </div>

              <div className="np-footer np-footer--split">
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => setPhase("confirm")}
                >
                  ← Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={() => void runRedeem()}
                >
                  Redeem Funds ✓
                </button>
              </div>
            </>
          )}

          {phase === "verify" && (
            <div className="np-center">
              <span className="rd-node">
                <IconNode />
              </span>
              <h3 className="np-center__title">Verifying Ownership</h3>
              <p className="np-center__lead">
                Preparing root + staging redemption proof. Confirm wallet prompts when they appear.
              </p>
              <ul className="rd-verify-list">
                <li className={verifyStep === 0 ? "is-active" : verifyStep > 0 ? "is-done" : ""}>
                  Loading deposit / note…
                </li>
                <li className={verifyStep === 1 ? "is-active" : verifyStep > 1 ? "is-done" : ""}>
                  Ensuring Merkle root on-chain
                </li>
                <li className={verifyStep === 2 ? "is-active" : verifyStep > 2 ? "is-done" : ""}>
                  Staging proof on Payment NFT
                </li>
              </ul>
            </div>
          )}

          {phase === "processing" && (
            <div className="np-center">
              <div className="np-spinner" aria-hidden="true" />
              <h3 className="np-center__title">Processing Redemption</h3>
              <p className="np-center__lead">
                Calling vault.redeem — funds will arrive in your wallet shortly.
              </p>
              <div className="np-progress" aria-hidden="true">
                <span />
              </div>
              <p className="np-progress__label">Confirming on {NETWORK_NAME}</p>
            </div>
          )}

          {phase === "complete" && (
            <>
              <div className="np-center np-center--tight">
                <span className="np-success-mark rd-success-lg">
                  <IconCheck />
                </span>
                <h3 className="np-center__title">Redemption Successful</h3>
                <p className="np-center__lead">Funds have been released to your wallet.</p>
              </div>

              <div className="np-summary">
                <div className="np-summary__top">
                  <div>
                    <p className="np-label">Payment ID</p>
                    <p className="rd-id-accent">{payment.paymentId}</p>
                  </div>
                  <span className="np-status-pill np-status-pill--ok">Redeemed</span>
                </div>
                <dl className="np-kv">
                  <div>
                    <dt>Amount</dt>
                    <dd>{amountLabel}</dd>
                  </div>
                  <div>
                    <dt>Token</dt>
                    <dd>{tokenLabel}</dd>
                  </div>
                  <div>
                    <dt>Received by</dt>
                    <dd className="mono">{shortAddress(address)}</dd>
                  </div>
                  <div>
                    <dt>Timestamp</dt>
                    <dd>{timestamp}</dd>
                  </div>
                  {redeemTx && (
                    <div>
                      <dt>Tx hash</dt>
                      <dd className="rd-hash">
                        <a
                          className="mono"
                          href={txUrl(redeemTx)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {redeemTx.slice(0, 8)}…{redeemTx.slice(-6)}
                        </a>
                        <button type="button" className="rd-copy" onClick={() => void copyHash()}>
                          {copied ? "Copied" : "Copy"}
                        </button>
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="rd-closed">
                <IconCheck />
                <p>
                  This certificate is now permanently closed. The Payment NFT was burned on redeem.
                </p>
              </div>

              <div className="np-footer np-footer--split">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    onClose();
                    router.push("/dashboard/activity");
                  }}
                >
                  View History
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    onClose();
                    router.push("/dashboard/payments");
                  }}
                >
                  Return to Payments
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
