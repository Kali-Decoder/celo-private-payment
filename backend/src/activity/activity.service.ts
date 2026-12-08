import {ActivityTone, type ActivityEvent} from "@prisma/client";
import {prisma} from "../db/prisma.js";
import {formatRelativeTime, httpError} from "../lib/http.js";

export type ActivityDto = {
  id: string;
  title: string;
  meta: string;
  time: string;
  at: number;
  tone: "mint" | "deposit" | "transfer" | "redeem" | "received";
  paymentId: string | null;
  txHash: string | null;
};

function mapTone(tone: ActivityTone): ActivityDto["tone"] {
  return tone.toLowerCase() as ActivityDto["tone"];
}

export function serializeActivity(row: ActivityEvent): ActivityDto {
  return {
    id: row.id,
    title: row.title,
    meta: row.meta,
    time: formatRelativeTime(row.createdAt),
    at: row.createdAt.getTime(),
    tone: mapTone(row.tone),
    paymentId: row.paymentId,
    txHash: row.txHash,
  };
}

export async function recordActivity(params: {
  userId: string;
  paymentId?: string | null;
  tone: keyof typeof ActivityTone | ActivityTone;
  title: string;
  meta: string;
  txHash?: string | null;
}) {
  const tone =
    typeof params.tone === "string" && params.tone in ActivityTone
      ? ActivityTone[params.tone as keyof typeof ActivityTone]
      : (params.tone as ActivityTone);

  return prisma.activityEvent.create({
    data: {
      userId: params.userId,
      paymentId: params.paymentId ?? null,
      tone,
      title: params.title,
      meta: params.meta,
      txHash: params.txHash ?? null,
    },
  });
}

export async function listActivity(params: {
  userId: string;
  tone?: string;
  rangeDays?: number;
  limit?: number;
}) {
  const where: {
    userId: string;
    tone?: ActivityTone;
    createdAt?: {gte: Date};
  } = {userId: params.userId};

  if (params.tone && params.tone !== "all") {
    const key = params.tone.toUpperCase() as keyof typeof ActivityTone;
    if (!(key in ActivityTone)) throw httpError("invalid_tone", 400);
    where.tone = ActivityTone[key];
  }

  if (params.rangeDays && params.rangeDays > 0) {
    where.createdAt = {
      gte: new Date(Date.now() - params.rangeDays * 24 * 60 * 60 * 1000),
    };
  }

  const limit = Math.min(Math.max(params.limit ?? 50, 1), 200);
  const rows = await prisma.activityEvent.findMany({
    where,
    orderBy: {createdAt: "desc"},
    take: limit,
  });

  const items = rows.map(serializeActivity);
  const counts = {
    all: 0,
    mint: 0,
    deposit: 0,
    transfer: 0,
    redeem: 0,
    received: 0,
  };

  const allForCounts = await prisma.activityEvent.groupBy({
    by: ["tone"],
    where: {userId: params.userId},
    _count: {_all: true},
  });

  for (const row of allForCounts) {
    const key = mapTone(row.tone);
    counts[key] = row._count._all;
    counts.all += row._count._all;
  }

  return {items, counts};
}
