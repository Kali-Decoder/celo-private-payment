import type {Prisma} from "@prisma/client";
import {prisma} from "../db/prisma.js";
import {DEFAULT_NOTIFICATION_PREFS, NETWORK_NAME, httpError} from "../lib/http.js";

export type SettingsDto = {
  displayName: string;
  email: string;
  username: string;
  wallet: string;
  prefs: Record<string, boolean>;
  accountType: string;
  protocol: string;
  network: string;
  memberSince: string;
};

function mergePrefs(raw: unknown): Record<string, boolean> {
  const base = {...DEFAULT_NOTIFICATION_PREFS};
  if (!raw || typeof raw !== "object") return base;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === "boolean" && key in DEFAULT_NOTIFICATION_PREFS) {
      base[key] = value;
    }
  }
  return base;
}

function memberSince(d: Date): string {
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export async function getSettings(userId: string): Promise<SettingsDto> {
  const user = await prisma.user.findUnique({where: {id: userId}});
  if (!user) throw httpError("session_expired", 401);

  return {
    displayName: user.displayName ?? "",
    email: user.email ?? "",
    username: user.username,
    wallet: user.wallet,
    prefs: mergePrefs(user.notificationPrefs),
    accountType: "Wallet",
    protocol: "Envelope v1.0",
    network: NETWORK_NAME,
    memberSince: memberSince(user.createdAt),
  };
}

export async function updateSettings(
  userId: string,
  body: {
    displayName?: string;
    email?: string;
    prefs?: Record<string, boolean>;
  }
): Promise<SettingsDto> {
  const user = await prisma.user.findUnique({where: {id: userId}});
  if (!user) throw httpError("session_expired", 401);

  const nextPrefs = mergePrefs({
    ...mergePrefs(user.notificationPrefs),
    ...(body.prefs ?? {}),
  });

  const displayName =
    body.displayName !== undefined
      ? body.displayName.trim().slice(0, 64)
      : user.displayName;
  const email =
    body.email !== undefined ? body.email.trim().slice(0, 120) : user.email;

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw httpError("invalid_email", 400);
  }

  await prisma.user.update({
    where: {id: userId},
    data: {
      displayName: displayName || null,
      email: email || null,
      notificationPrefs: nextPrefs as Prisma.InputJsonValue,
    },
  });

  return getSettings(userId);
}
