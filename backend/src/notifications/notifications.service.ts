import {
  NotificationCategory,
  NotificationState,
  type Notification,
} from "@prisma/client";
import {prisma} from "../db/prisma.js";
import {formatGroupDate, formatRelativeTime, httpError} from "../lib/http.js";

export type NotificationDto = {
  id: string;
  title: string;
  body: string;
  time: string;
  unread: boolean;
  category: "minting" | "transfers" | "redemptions" | "system";
  state: "completed" | "action" | "progress" | "failed" | "info";
  ref: string | null;
  stateLabel: string | null;
  group: string;
  at: number;
  paymentId: string | null;
};

function mapCategory(c: NotificationCategory): NotificationDto["category"] {
  return c.toLowerCase() as NotificationDto["category"];
}

function mapState(s: NotificationState): NotificationDto["state"] {
  return s.toLowerCase() as NotificationDto["state"];
}

export function serializeNotification(row: Notification): NotificationDto {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    time: formatRelativeTime(row.createdAt),
    unread: row.unread,
    category: mapCategory(row.category),
    state: mapState(row.state),
    ref: row.ref,
    stateLabel: row.stateLabel,
    group: formatGroupDate(row.createdAt),
    at: row.createdAt.getTime(),
    paymentId: row.paymentId,
  };
}

export async function createNotification(params: {
  userId: string;
  paymentId?: string | null;
  title: string;
  body: string;
  category?: keyof typeof NotificationCategory | NotificationCategory;
  state?: keyof typeof NotificationState | NotificationState;
  stateLabel?: string | null;
  ref?: string | null;
}) {
  const category =
    typeof params.category === "string" && params.category in NotificationCategory
      ? NotificationCategory[params.category as keyof typeof NotificationCategory]
      : ((params.category as NotificationCategory | undefined) ??
        NotificationCategory.SYSTEM);

  const state =
    typeof params.state === "string" && params.state in NotificationState
      ? NotificationState[params.state as keyof typeof NotificationState]
      : ((params.state as NotificationState | undefined) ?? NotificationState.INFO);

  return prisma.notification.create({
    data: {
      userId: params.userId,
      paymentId: params.paymentId ?? null,
      title: params.title,
      body: params.body,
      category,
      state,
      stateLabel: params.stateLabel ?? null,
      ref: params.ref ?? null,
      unread: true,
    },
  });
}

export async function listNotifications(params: {
  userId: string;
  filter?: string;
  limit?: number;
}) {
  const where: {
    userId: string;
    unread?: boolean;
    category?: NotificationCategory;
  } = {userId: params.userId};

  const filter = (params.filter || "all").toLowerCase();
  if (filter === "unread") where.unread = true;
  else if (filter !== "all") {
    const key = filter.toUpperCase() as keyof typeof NotificationCategory;
    if (!(key in NotificationCategory)) throw httpError("invalid_filter", 400);
    where.category = NotificationCategory[key];
  }

  const limit = Math.min(Math.max(params.limit ?? 50, 1), 200);
  const rows = await prisma.notification.findMany({
    where,
    orderBy: {createdAt: "desc"},
    take: limit,
  });

  const items = rows.map(serializeNotification);
  const [unread, total] = await Promise.all([
    prisma.notification.count({where: {userId: params.userId, unread: true}}),
    prisma.notification.count({where: {userId: params.userId}}),
  ]);

  const byCategory = await prisma.notification.groupBy({
    by: ["category"],
    where: {userId: params.userId},
    _count: {_all: true},
  });

  const counts = {
    all: total,
    unread,
    minting: 0,
    transfers: 0,
    redemptions: 0,
    system: 0,
  };
  for (const row of byCategory) {
    counts[mapCategory(row.category)] = row._count._all;
  }

  return {items, counts};
}

export async function markNotificationRead(userId: string, id: string) {
  const row = await prisma.notification.findFirst({where: {id, userId}});
  if (!row) throw httpError("notification_not_found", 404);
  const updated = await prisma.notification.update({
    where: {id},
    data: {unread: false},
  });
  return serializeNotification(updated);
}

export async function markAllNotificationsRead(userId: string) {
  const result = await prisma.notification.updateMany({
    where: {userId, unread: true},
    data: {unread: false},
  });
  return {updated: result.count};
}
