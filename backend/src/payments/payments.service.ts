import {
  OwnershipStatus,
  PaymentStatus,
  PrivacyStatus,
  type Payment,
  type Prisma,
} from "@prisma/client";
import {prisma} from "../db/prisma.js";
import {
  NETWORK_NAME,
  formatIssuedDate,
  formatRelativeTime,
  httpError,
  normalizeAmount,
  normalizeCommitment,
  normalizeTokenSymbol,
  normalizeTxHash,
} from "../lib/http.js";
import {recordActivity} from "../activity/activity.service.js";
import {createNotification} from "../notifications/notifications.service.js";

export type PaymentDto = {
  id: string;
  tokenId: string;
  paymentId: string;
  status: "active" | "pending" | "redeemed" | "received" | "transferred";
  issued: string;
  issuedAt: number;
  ownership: "Verified" | "Pending" | "Closed";
  privacy: "Protected" | "Revealed";
  network: string;
  amount: string | null;
  tokenSymbol: string | null;
  commitment: string | null;
  depositId: string | null;
  depositTxHash: string | null;
  mintTxHash: string | null;
  transferTxHash: string | null;
  redeemTxHash: string | null;
};

function mapStatus(
  status: PaymentStatus,
  viewerId: string,
  payment: Pick<Payment, "ownerId" | "creatorId">
): PaymentDto["status"] {
  if (status === PaymentStatus.PENDING) return "pending";
  if (status === PaymentStatus.REDEEMED) return "redeemed";
  if (status === PaymentStatus.TRANSFERRED) return "transferred";
  if (
    status === PaymentStatus.RECEIVED ||
    (status === PaymentStatus.ACTIVE &&
      payment.ownerId === viewerId &&
      payment.creatorId !== viewerId)
  ) {
    return "received";
  }
  return "active";
}

function mapOwnership(o: OwnershipStatus): PaymentDto["ownership"] {
  if (o === OwnershipStatus.VERIFIED) return "Verified";
  if (o === OwnershipStatus.CLOSED) return "Closed";
  return "Pending";
}

function mapPrivacy(p: PrivacyStatus): PaymentDto["privacy"] {
  return p === PrivacyStatus.REVEALED ? "Revealed" : "Protected";
}

export function serializePayment(payment: Payment, viewerId: string): PaymentDto {
  return {
    id: payment.id,
    tokenId: payment.tokenId ? `#${payment.tokenId}` : "—",
    paymentId: payment.paymentId,
    status: mapStatus(payment.status, viewerId, payment),
    issued: formatIssuedDate(payment.issuedAt),
    issuedAt: payment.issuedAt.getTime(),
    ownership: mapOwnership(payment.ownership),
    privacy: mapPrivacy(payment.privacy),
    network: payment.network,
    amount: payment.amount,
    tokenSymbol: payment.tokenSymbol,
    commitment: payment.commitment,
    depositId: payment.depositId,
    depositTxHash: payment.depositTxHash,
    mintTxHash: payment.mintTxHash,
    transferTxHash: payment.transferTxHash,
    redeemTxHash: payment.redeemTxHash,
  };
}

async function nextPaymentId(): Promise<string> {
  const count = await prisma.payment.count();
  return `RSP-${String(count + 1).padStart(4, "0")}`;
}

/** Create a payment after vault deposit (optionally already minted via depositTo). */
export async function createPayment(params: {
  userId: string;
  amount?: string;
  tokenSymbol?: string;
  commitment?: string;
  depositId?: string;
  depositTxHash?: string;
  tokenId?: string;
  mintTxHash?: string;
  encryptedNote?: string;
  network?: string;
  /** On-chain NFT recipient (depositTo). If set and ≠ depositor, owner = recipient. */
  recipientWallet?: string;
}) {
  const user = await prisma.user.findUnique({where: {id: params.userId}});
  if (!user) throw httpError("session_expired", 401);

  const amount = normalizeAmount(params.amount);
  const tokenSymbol = normalizeTokenSymbol(params.tokenSymbol) ?? "USDC";
  const commitment = normalizeCommitment(params.commitment);
  const depositTxHash = normalizeTxHash(params.depositTxHash);
  const mintTxHash = normalizeTxHash(params.mintTxHash) ?? depositTxHash;
  const tokenId = params.tokenId?.replace(/^#/, "").trim() || null;
  const depositId = params.depositId?.trim() || null;
  const minted = Boolean(tokenId);

  let ownerId = params.userId;
  let status: PaymentStatus = minted ? PaymentStatus.ACTIVE : PaymentStatus.PENDING;
  let giftedToRecipient = false;

  const rawRecipient = params.recipientWallet?.trim().toLowerCase() || "";
  if (
    rawRecipient &&
    /^0x[a-f0-9]{40}$/.test(rawRecipient) &&
    rawRecipient !== "0x0000000000000000000000000000000000000000" &&
    rawRecipient !== user.wallet.toLowerCase()
  ) {
    const recipient = await resolveRecipient(rawRecipient);
    ownerId = recipient.id;
    giftedToRecipient = true;
    if (minted) status = PaymentStatus.RECEIVED;
  }

  if (commitment) {
    const existing = await prisma.payment.findFirst({where: {commitment}});
    if (existing) {
      if (existing.creatorId !== params.userId) {
        throw httpError("commitment_already_used", 409);
      }
      // Idempotent: if depositTo already minted, upgrade pending → active/received.
      if (minted && !existing.tokenId) {
        const upgraded = await prisma.payment.update({
          where: {id: existing.id},
          data: {
            tokenId,
            depositId: depositId ?? existing.depositId,
            mintTxHash: mintTxHash ?? existing.mintTxHash,
            depositTxHash: depositTxHash ?? existing.depositTxHash,
            ownerId,
            status,
            ownership: OwnershipStatus.VERIFIED,
          },
        });
        if (giftedToRecipient && ownerId !== params.userId) {
          await notifyRecipientGift({
            creatorId: params.userId,
            recipientId: ownerId,
            payment: upgraded,
            tokenId: tokenId!,
            mintTxHash: mintTxHash ?? null,
          });
        }
        return serializePayment(upgraded, params.userId);
      }
      return serializePayment(existing, params.userId);
    }
  }

  const paymentId = await nextPaymentId();
  const payment = await prisma.payment.create({
    data: {
      paymentId,
      ownerId,
      creatorId: params.userId,
      status,
      ownership: minted ? OwnershipStatus.VERIFIED : OwnershipStatus.PENDING,
      amount,
      tokenSymbol,
      commitment,
      depositId,
      depositTxHash,
      tokenId,
      mintTxHash: minted ? mintTxHash : null,
      encryptedNote: params.encryptedNote?.trim() || null,
      network: params.network?.trim() || NETWORK_NAME,
    },
  });

  const metaParts = [
    payment.paymentId,
    amount ? `${amount} ${tokenSymbol}` : null,
    payment.network,
  ].filter(Boolean);

  await recordActivity({
    userId: params.userId,
    paymentId: payment.id,
    tone: "DEPOSIT",
    title: "Funds Deposited",
    meta: metaParts.join(" · "),
    txHash: depositTxHash,
  });

  if (minted && giftedToRecipient) {
    await recordActivity({
      userId: params.userId,
      paymentId: payment.id,
      tone: "TRANSFER",
      title: "Certificate Sent",
      meta: `${payment.paymentId} · #${tokenId} · minted to recipient`,
      txHash: mintTxHash,
    });
    await createNotification({
      userId: params.userId,
      paymentId: payment.id,
      title: "Payment sent",
      body: `${payment.paymentId} (#${tokenId}) was minted directly to the recipient wallet.`,
      category: "TRANSFERS",
      state: "COMPLETED",
      stateLabel: "Sent",
      ref: payment.paymentId,
    });
    await notifyRecipientGift({
      creatorId: params.userId,
      recipientId: ownerId,
      payment,
      tokenId: tokenId!,
      mintTxHash: mintTxHash ?? null,
    });
  } else if (minted) {
    await recordActivity({
      userId: params.userId,
      paymentId: payment.id,
      tone: "MINT",
      title: "Certificate Minted",
      meta: `${payment.paymentId} · #${tokenId}`,
      txHash: mintTxHash,
    });
    await createNotification({
      userId: params.userId,
      paymentId: payment.id,
      title: "Payment ready",
      body: `${payment.paymentId} (#${tokenId}) is active — deposit and NFT confirmed.`,
      category: "MINTING",
      state: "COMPLETED",
      stateLabel: "Completed",
      ref: payment.paymentId,
    });
  } else {
    await createNotification({
      userId: params.userId,
      paymentId: payment.id,
      title: "Deposit submitted",
      body: `Your deposit for ${payment.paymentId} is confirming on ${payment.network}.`,
      category: "MINTING",
      state: "PROGRESS",
      stateLabel: "In Progress",
      ref: payment.paymentId,
    });
  }

  return serializePayment(payment, params.userId);
}

async function notifyRecipientGift(params: {
  creatorId: string;
  recipientId: string;
  payment: Payment;
  tokenId: string;
  mintTxHash: string | null;
}) {
  const {recipientId, payment, tokenId, mintTxHash} = params;
  await recordActivity({
    userId: recipientId,
    paymentId: payment.id,
    tone: "RECEIVED",
    title: "Payment Received",
    meta: `${payment.paymentId} · #${tokenId}`,
    txHash: mintTxHash,
  });
  await createNotification({
    userId: recipientId,
    paymentId: payment.id,
    title: "Payment received",
    body: `You received ${payment.paymentId} (#${tokenId}). It appears under Received — you can transfer or redeem it.`,
    category: "TRANSFERS",
    state: "COMPLETED",
    stateLabel: "Received",
    ref: payment.paymentId,
  });
}

/** Mark mint confirmed — sets token id and activates certificate. */
export async function confirmMint(params: {
  userId: string;
  paymentId: string;
  tokenId: string;
  mintTxHash?: string;
}) {
  const payment = await requireOwnedPayment(params.paymentId, params.userId);
  const tokenId = params.tokenId.replace(/^#/, "").trim();
  if (!tokenId) throw httpError("invalid_token_id", 400);
  const mintTxHash = normalizeTxHash(params.mintTxHash);

  const updated = await prisma.payment.update({
    where: {id: payment.id},
    data: {
      tokenId,
      mintTxHash: mintTxHash ?? payment.mintTxHash,
      status: PaymentStatus.ACTIVE,
      ownership: OwnershipStatus.VERIFIED,
    },
  });

  await recordActivity({
    userId: params.userId,
    paymentId: payment.id,
    tone: "MINT",
    title: "Certificate Minted",
    meta: `${updated.paymentId} · #${tokenId}`,
    txHash: mintTxHash,
  });

  await createNotification({
    userId: params.userId,
    paymentId: payment.id,
    title: "Certificate minted",
    body: `${updated.paymentId} (#${tokenId}) is active and ready to transfer or redeem.`,
    category: "MINTING",
    state: "COMPLETED",
    stateLabel: "Completed",
    ref: updated.paymentId,
  });

  return serializePayment(updated, params.userId);
}

/** Transfer ownership to another registered wallet user. */
export async function transferPayment(params: {
  userId: string;
  paymentId: string;
  toWallet?: string;
  toUsername?: string;
  transferTxHash?: string;
  message?: string;
}) {
  const payment = await requireOwnedPayment(params.paymentId, params.userId);
  if (
    payment.status !== PaymentStatus.ACTIVE &&
    payment.status !== PaymentStatus.RECEIVED
  ) {
    throw httpError("payment_not_transferable", 400);
  }

  const recipient = await resolveRecipient(params.toWallet, params.toUsername);
  if (recipient.id === params.userId) {
    throw httpError("cannot_transfer_to_self", 400);
  }

  const transferTxHash = normalizeTxHash(params.transferTxHash);

  const [updated] = await prisma.$transaction([
    prisma.payment.update({
      where: {id: payment.id},
      data: {
        ownerId: recipient.id,
        status: PaymentStatus.RECEIVED,
        ownership: OwnershipStatus.VERIFIED,
        transferTxHash: transferTxHash ?? payment.transferTxHash,
      },
    }),
  ]);

  // Sender sees transferred activity; keep a TRANSFERRED trail via activity only.
  // Owner row is now recipient with RECEIVED status for their dashboard.
  await recordActivity({
    userId: params.userId,
    paymentId: payment.id,
    tone: "TRANSFER",
    title: "Certificate Transferred",
    meta: `${payment.paymentId} · to @${recipient.username}`,
    txHash: transferTxHash,
  });

  await recordActivity({
    userId: recipient.id,
    paymentId: payment.id,
    tone: "RECEIVED",
    title: "Payment Received",
    meta: `${payment.paymentId}${payment.tokenId ? ` · #${payment.tokenId}` : ""}`,
    txHash: transferTxHash,
  });

  await createNotification({
    userId: params.userId,
    paymentId: payment.id,
    title: "Transfer complete",
    body: `You transferred ${payment.paymentId} to @${recipient.username}.`,
    category: "TRANSFERS",
    state: "COMPLETED",
    stateLabel: "Completed",
    ref: payment.paymentId,
  });

  await createNotification({
    userId: recipient.id,
    paymentId: payment.id,
    title: "Payment received",
    body: `You received ${payment.paymentId}. You can transfer or redeem it from My Payments.`,
    category: "TRANSFERS",
    state: "ACTION",
    stateLabel: "Action Required",
    ref: payment.paymentId,
  });

  // Mark sender's historical ownership view: create a shadow? Instead return
  // transferred status when listing payments the user created but no longer owns.
  void updated;
  void params.message;

  return {
    payment: serializePayment(
      {...updated, status: PaymentStatus.RECEIVED},
      recipient.id
    ),
    transferred: true,
  };
}

export async function redeemPayment(params: {
  userId: string;
  paymentId: string;
  redeemTxHash?: string;
}) {
  const payment = await requireOwnedPayment(params.paymentId, params.userId);
  if (
    payment.status !== PaymentStatus.ACTIVE &&
    payment.status !== PaymentStatus.RECEIVED
  ) {
    throw httpError("payment_not_redeemable", 400);
  }

  const redeemTxHash = normalizeTxHash(params.redeemTxHash);
  const updated = await prisma.payment.update({
    where: {id: payment.id},
    data: {
      status: PaymentStatus.REDEEMED,
      ownership: OwnershipStatus.CLOSED,
      redeemTxHash: redeemTxHash ?? payment.redeemTxHash,
      privacy: PrivacyStatus.REVEALED,
    },
  });

  const amountLabel =
    payment.amount && payment.tokenSymbol
      ? `${payment.amount} ${payment.tokenSymbol}`
      : payment.paymentId;

  await recordActivity({
    userId: params.userId,
    paymentId: payment.id,
    tone: "REDEEM",
    title: "Funds Redeemed",
    meta: `${amountLabel} · ${payment.network}`,
    txHash: redeemTxHash,
  });

  await createNotification({
    userId: params.userId,
    paymentId: payment.id,
    title: "Redemption complete",
    body: `${payment.paymentId} was burned and funds were released to your wallet.`,
    category: "REDEMPTIONS",
    state: "COMPLETED",
    stateLabel: "Completed",
    ref: payment.paymentId,
  });

  return serializePayment(updated, params.userId);
}

export async function listPayments(userId: string, status?: string) {
  const where: Prisma.PaymentWhereInput = {
    OR: [{ownerId: userId}, {creatorId: userId}],
  };

  const rows = await prisma.payment.findMany({
    where,
    orderBy: {issuedAt: "desc"},
  });

  let items = rows.map((p) => {
    // If viewer created it but no longer owns it (and not redeemed by them), show transferred.
    if (
      p.creatorId === userId &&
      p.ownerId !== userId &&
      p.status !== PaymentStatus.REDEEMED
    ) {
      return {
        ...serializePayment(p, userId),
        status: "transferred" as const,
        ownership: "Closed" as const,
      };
    }
    return serializePayment(p, userId);
  });

  // Prefer owner-side view when both match (dedupe)
  const byKey = new Map<string, PaymentDto>();
  for (const item of items) {
    const prev = byKey.get(item.id);
    if (!prev || item.status === "received" || item.status === "active") {
      byKey.set(item.id, item);
    }
  }
  items = [...byKey.values()].sort((a, b) => b.issuedAt - a.issuedAt);

  const counts = {
    all: items.length,
    active: items.filter((p) => p.status === "active").length,
    pending: items.filter((p) => p.status === "pending").length,
    received: items.filter((p) => p.status === "received").length,
    redeemed: items.filter((p) => p.status === "redeemed").length,
    transferred: items.filter((p) => p.status === "transferred").length,
  };

  if (status && status !== "all") {
    const wanted = status.toLowerCase();
    items = items.filter((p) => p.status === wanted);
  }

  return {items, counts};
}

export async function getPayment(userId: string, idOrPaymentId: string) {
  const payment = await prisma.payment.findFirst({
    where: {
      OR: [{id: idOrPaymentId}, {paymentId: idOrPaymentId}],
      AND: [{OR: [{ownerId: userId}, {creatorId: userId}]}],
    },
  });
  if (!payment) throw httpError("payment_not_found", 404);

  if (
    payment.creatorId === userId &&
    payment.ownerId !== userId &&
    payment.status !== PaymentStatus.REDEEMED
  ) {
    return {
      ...serializePayment(payment, userId),
      status: "transferred" as const,
      ownership: "Closed" as const,
    };
  }
  return serializePayment(payment, userId);
}

async function requireOwnedPayment(paymentId: string, userId: string) {
  const payment = await prisma.payment.findFirst({
    where: {
      OR: [{id: paymentId}, {paymentId}],
      ownerId: userId,
    },
  });
  if (!payment) throw httpError("payment_not_found", 404);
  return payment;
}

async function resolveRecipient(toWallet?: string, toUsername?: string) {
  if (toUsername?.trim()) {
    const username = toUsername.trim().toLowerCase().replace(/^@/, "");
    const user = await prisma.user.findUnique({where: {username}});
    if (!user) throw httpError("recipient_not_found", 404);
    return user;
  }
  if (toWallet?.trim()) {
    const wallet = toWallet.trim().toLowerCase();
    if (!/^0x[a-f0-9]{40}$/.test(wallet)) {
      throw httpError("invalid_wallet", 400);
    }
    const existing = await prisma.user.findUnique({where: {wallet}});
    if (existing) return existing;

    // Auto-provision so on-chain NFT transfers can sync even before the
    // recipient has signed into the dashboard.
    let username = `rs_${wallet.slice(2, 10)}`;
    const taken = await prisma.user.findUnique({where: {username}});
    if (taken) {
      username = `w_${wallet.slice(2, 12)}`;
    }
    return prisma.user.create({
      data: {
        wallet,
        username,
        envelopePublicKey: `0x${"00".repeat(32)}`,
      },
    });
  }
  throw httpError("recipient_required", 400);
}
