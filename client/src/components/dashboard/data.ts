export type PaymentStatus = "active" | "pending" | "redeemed" | "received" | "transferred";

export type Payment = {
  id: string;
  tokenId: string;
  paymentId: string;
  status: PaymentStatus;
  issued: string;
  issuedAt: number;
  ownership: "Verified" | "Pending" | "Closed";
  privacy: "Protected" | "Revealed";
  network: "Celo Sepolia";
  /** On-chain deposit id (stringified uint) when created via vault.depositTo */
  depositId?: string;
  /** NFT token id without # */
  nftTokenId?: string;
  tokenSymbol?: string;
  amountLabel?: string;
  txHash?: string;
  transferTxHash?: string;
  redeemTxHash?: string;
  /** True when local note secrets exist for redeem */
  hasNote?: boolean;
};

export type ActivityTone = "mint" | "deposit" | "transfer" | "redeem" | "received";

export type ActivityItem = {
  id: string;
  title: string;
  meta: string;
  time: string;
  at: number;
  tone: ActivityTone;
};

export type NotificationCategory = "minting" | "transfers" | "redemptions" | "system";
export type NotificationState = "completed" | "action" | "progress" | "failed" | "info";

export type NotificationItem = {
  id: string;
  title: string;
  body: string;
  time: string;
  unread?: boolean;
  /** Rich fields for /dashboard/notifications */
  category?: NotificationCategory;
  state?: NotificationState;
  ref?: string;
  stateLabel?: string;
  group?: string;
  at?: number;
};

export const MOCK_PAYMENTS: Payment[] = [
  {
    id: "4921",
    tokenId: "#4921",
    paymentId: "RSP-0012",
    status: "active",
    issued: "Jul 28, 2026",
    issuedAt: Date.parse("2026-07-28"),
    ownership: "Verified",
    privacy: "Protected",
    network: "Celo Sepolia",
  },
  {
    id: "4918",
    tokenId: "#4918",
    paymentId: "RSP-0011",
    status: "pending",
    issued: "Jul 28, 2026",
    issuedAt: Date.parse("2026-07-28"),
    ownership: "Pending",
    privacy: "Protected",
    network: "Celo Sepolia",
  },
  {
    id: "4902",
    tokenId: "#4902",
    paymentId: "RSP-0010",
    status: "received",
    issued: "Jul 26, 2026",
    issuedAt: Date.parse("2026-07-26"),
    ownership: "Verified",
    privacy: "Protected",
    network: "Celo Sepolia",
  },
  {
    id: "4895",
    tokenId: "#4895",
    paymentId: "RSP-0009",
    status: "active",
    issued: "Jul 24, 2026",
    issuedAt: Date.parse("2026-07-24"),
    ownership: "Verified",
    privacy: "Protected",
    network: "Celo Sepolia",
  },
  {
    id: "4887",
    tokenId: "#4887",
    paymentId: "RSP-0008",
    status: "redeemed",
    issued: "Jul 20, 2026",
    issuedAt: Date.parse("2026-07-20"),
    ownership: "Closed",
    privacy: "Protected",
    network: "Celo Sepolia",
  },
  {
    id: "4871",
    tokenId: "#4871",
    paymentId: "RSP-0007",
    status: "received",
    issued: "Jul 18, 2026",
    issuedAt: Date.parse("2026-07-18"),
    ownership: "Verified",
    privacy: "Protected",
    network: "Celo Sepolia",
  },
];

export const MOCK_ACTIVITY: ActivityItem[] = [
  {
    id: "a1",
    title: "Certificate Minted",
    meta: "RSP-0012 · #4921",
    time: "2h ago",
    at: Date.parse("2026-08-02T19:00:00Z"),
    tone: "mint",
  },
  {
    id: "a2",
    title: "Vault Deposit Confirmed",
    meta: "1,000 USDC · Celo Sepolia",
    time: "2h ago",
    at: Date.parse("2026-08-02T18:55:00Z"),
    tone: "deposit",
  },
  {
    id: "a3",
    title: "NFT Mint Submitted",
    meta: "RSP-0011 · awaiting confirmation",
    time: "5h ago",
    at: Date.parse("2026-08-02T16:00:00Z"),
    tone: "mint",
  },
  {
    id: "a4",
    title: "Vault Deposit Confirmed",
    meta: "500 USDC · Celo Sepolia",
    time: "1d ago",
    at: Date.parse("2026-08-01T12:00:00Z"),
    tone: "deposit",
  },
  {
    id: "a5",
    title: "Ownership Received",
    meta: "RSP-0010 · #4902",
    time: "Jul 26",
    at: Date.parse("2026-07-26T15:00:00Z"),
    tone: "received",
  },
  {
    id: "a6",
    title: "Ownership Transferred",
    meta: "RSP-0009 sent to 0x8a2D…",
    time: "Jul 25",
    at: Date.parse("2026-07-25T11:00:00Z"),
    tone: "transfer",
  },
  {
    id: "a7",
    title: "Certificate Minted",
    meta: "RSP-0009 · #4895",
    time: "Jul 24",
    at: Date.parse("2026-07-24T10:00:00Z"),
    tone: "mint",
  },
  {
    id: "a8",
    title: "Vault Deposit Confirmed",
    meta: "2,500 USDC · Celo Sepolia",
    time: "Jul 24",
    at: Date.parse("2026-07-24T09:30:00Z"),
    tone: "deposit",
  },
  {
    id: "a9",
    title: "Certificate Redeemed",
    meta: "RSP-0008 · #4887",
    time: "Jul 22",
    at: Date.parse("2026-07-22T14:00:00Z"),
    tone: "redeem",
  },
  {
    id: "a10",
    title: "Certificate Minted",
    meta: "RSP-0008 · #4887",
    time: "Jul 20",
    at: Date.parse("2026-07-20T12:00:00Z"),
    tone: "mint",
  },
  {
    id: "a11",
    title: "Vault Deposit Confirmed",
    meta: "750 USDC · Celo Sepolia",
    time: "Jul 20",
    at: Date.parse("2026-07-20T11:40:00Z"),
    tone: "deposit",
  },
  {
    id: "a12",
    title: "Vault Deposit Confirmed",
    meta: "1,200 USDC · Celo Sepolia",
    time: "Jul 18",
    at: Date.parse("2026-07-18T09:00:00Z"),
    tone: "deposit",
  },
];

export function activityCounts() {
  return {
    total: MOCK_ACTIVITY.length,
    deposit: MOCK_ACTIVITY.filter((a) => a.tone === "deposit").length,
    mint: MOCK_ACTIVITY.filter((a) => a.tone === "mint").length,
    transfer: MOCK_ACTIVITY.filter((a) => a.tone === "transfer").length,
    received: MOCK_ACTIVITY.filter((a) => a.tone === "received").length,
    redeem: MOCK_ACTIVITY.filter((a) => a.tone === "redeem").length,
  };
}

export const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n1",
    title: "Mint Completed",
    body: "Your private payment asset is ready.",
    time: "Jul 31",
    group: "JULY 31",
    at: Date.parse("2026-07-31T18:00:00Z"),
    unread: true,
    category: "minting",
    state: "completed",
    ref: "RS-4412",
    stateLabel: "Completed",
  },
  {
    id: "n2",
    title: "Action Required",
    body: "Your payment asset requires attention.",
    time: "Jul 31",
    group: "JULY 31",
    at: Date.parse("2026-07-31T14:00:00Z"),
    unread: true,
    category: "transfers",
    state: "action",
    ref: "RS-4408",
    stateLabel: "Action Required",
  },
  {
    id: "n3",
    title: "Mint In Progress",
    body: "RSP-0011 is awaiting on-chain confirmation.",
    time: "Jul 31",
    group: "JULY 31",
    at: Date.parse("2026-07-31T11:00:00Z"),
    unread: true,
    category: "minting",
    state: "progress",
    ref: "RS-4401",
    stateLabel: "In Progress",
  },
  {
    id: "n4",
    title: "Payment Received",
    body: "RSP-0010 ownership was transferred to you.",
    time: "Jul 30",
    group: "JULY 30",
    at: Date.parse("2026-07-30T16:00:00Z"),
    unread: true,
    category: "transfers",
    state: "completed",
    ref: "RS-4390",
    stateLabel: "Completed",
  },
  {
    id: "n5",
    title: "Redemption Completed",
    body: "Funds were released to your wallet.",
    time: "Jul 30",
    group: "JULY 30",
    at: Date.parse("2026-07-30T12:00:00Z"),
    unread: false,
    category: "redemptions",
    state: "completed",
    ref: "RS-4382",
    stateLabel: "Completed",
  },
  {
    id: "n6",
    title: "Transfer Sent",
    body: "You transferred payment ownership to another wallet.",
    time: "Jul 29",
    group: "JULY 29",
    at: Date.parse("2026-07-29T15:00:00Z"),
    unread: false,
    category: "transfers",
    state: "completed",
    ref: "RS-4375",
    stateLabel: "Completed",
  },
  {
    id: "n7",
    title: "System Update",
    body: "Celo Sepolia indexer synced successfully.",
    time: "Jul 29",
    group: "JULY 29",
    at: Date.parse("2026-07-29T09:00:00Z"),
    unread: false,
    category: "system",
    state: "info",
    ref: "SYS-102",
    stateLabel: "Info",
  },
  {
    id: "n8",
    title: "Transfer Completed",
    body: "Incoming ownership transfer settled on-chain.",
    time: "Jul 28",
    group: "JULY 28",
    at: Date.parse("2026-07-28T17:00:00Z"),
    unread: false,
    category: "transfers",
    state: "completed",
    ref: "RS-4360",
    stateLabel: "Completed",
  },
  {
    id: "n9",
    title: "Mint Failed",
    body: "Mint transaction reverted — try again from console.",
    time: "Jul 27",
    group: "JULY 27",
    at: Date.parse("2026-07-27T13:00:00Z"),
    unread: false,
    category: "minting",
    state: "failed",
    ref: "RS-4344",
    stateLabel: "Failed",
  },
  {
    id: "n10",
    title: "Redemption Completed",
    body: "RSP-0008 redeem proof verified and paid out.",
    time: "Jul 26",
    group: "JULY 26",
    at: Date.parse("2026-07-26T10:00:00Z"),
    unread: false,
    category: "redemptions",
    state: "completed",
    ref: "RS-4331",
    stateLabel: "Completed",
  },
  {
    id: "n11",
    title: "Payment Received",
    body: "A Payment NFT was transferred into your wallet.",
    time: "Jul 26",
    group: "JULY 26",
    at: Date.parse("2026-07-26T08:00:00Z"),
    unread: false,
    category: "transfers",
    state: "completed",
    ref: "RS-4320",
    stateLabel: "Completed",
  },
  {
    id: "n12",
    title: "Redemption Failed",
    body: "Nullifier already spent — redeem blocked.",
    time: "Jul 25",
    group: "JULY 25",
    at: Date.parse("2026-07-25T14:00:00Z"),
    unread: false,
    category: "redemptions",
    state: "failed",
    ref: "RS-4312",
    stateLabel: "Failed",
  },
];

export function notificationCounts(items: NotificationItem[] = MOCK_NOTIFICATIONS) {
  return {
    all: items.length,
    unread: items.filter((n) => n.unread).length,
    minting: items.filter((n) => n.category === "minting").length,
    transfers: items.filter((n) => n.category === "transfers").length,
    redemptions: items.filter((n) => n.category === "redemptions").length,
    system: items.filter((n) => n.category === "system").length,
  };
}

export function statusLabel(status: PaymentStatus): string {
  switch (status) {
    case "active":
      return "Active";
    case "pending":
      return "Pending Mint";
    case "received":
      return "Received";
    case "redeemed":
      return "Redeemed";
    case "transferred":
      return "Transferred";
  }
}

export function statusBadgeLabel(status: PaymentStatus): string {
  switch (status) {
    case "active":
      return "ACTIVE";
    case "pending":
      return "PENDING";
    case "received":
      return "RECEIVED";
    case "redeemed":
      return "REDEEMED";
    case "transferred":
      return "TRANSFERRED";
  }
}

export function shortAddress(address?: string): string {
  if (!address) return "—";
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function countByStatus(status?: PaymentStatus): number {
  if (!status) return MOCK_PAYMENTS.length;
  return MOCK_PAYMENTS.filter((p) => p.status === status).length;
}
