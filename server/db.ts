import { and, eq, lt, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, jinaSearchUsage, users } from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch {
      console.warn("[Database] Failed to connect");
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user");
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export const JINA_DAILY_SEARCH_LIMIT = 20;
export const JINA_QUOTA_TIME_ZONE = "Europe/Rome";

export function getJinaUsageDate(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: JINA_QUOTA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function getAffectedRows(result: unknown): number {
  const row = Array.isArray(result) ? result[0] : result;
  if (!row || typeof row !== "object") return 0;
  const affectedRows = (row as { affectedRows?: unknown }).affectedRows;
  return typeof affectedRows === "number" ? affectedRows : Number(affectedRows ?? 0);
}

export async function getJinaDailyUsage(userId: number, now = new Date()) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");

  const usageDate = getJinaUsageDate(now);
  const rows = await db
    .select({ searchCount: jinaSearchUsage.searchCount })
    .from(jinaSearchUsage)
    .where(
      and(
        eq(jinaSearchUsage.userId, userId),
        eq(jinaSearchUsage.usageDate, usageDate),
      ),
    )
    .limit(1);
  const used = rows[0]?.searchCount ?? 0;

  return {
    day: usageDate,
    timeZone: JINA_QUOTA_TIME_ZONE,
    used,
    limit: JINA_DAILY_SEARCH_LIMIT,
    remaining: Math.max(0, JINA_DAILY_SEARCH_LIMIT - used),
  };
}

export async function consumeJinaSearch(userId: number, now = new Date()) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");

  const usageDate = getJinaUsageDate(now);
  await db
    .insert(jinaSearchUsage)
    .values({ userId, usageDate, searchCount: 0 })
    .onDuplicateKeyUpdate({
      set: { searchCount: sql`${jinaSearchUsage.searchCount}` },
    });

  const updateResult = await db
    .update(jinaSearchUsage)
    .set({ searchCount: sql`${jinaSearchUsage.searchCount} + 1` })
    .where(
      and(
        eq(jinaSearchUsage.userId, userId),
        eq(jinaSearchUsage.usageDate, usageDate),
        lt(jinaSearchUsage.searchCount, JINA_DAILY_SEARCH_LIMIT),
      ),
    );
  const allowed = getAffectedRows(updateResult) === 1;
  const usage = await getJinaDailyUsage(userId, now);
  return { ...usage, allowed };
}

// TODO: add feature queries here as your schema grows.
