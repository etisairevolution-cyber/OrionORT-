import { describe, expect, it } from "vitest";

import {
  DAILY_CREDIT_LIMIT,
  MONTHLY_CREDIT_LIMIT,
  estimateCreditCost,
  getCreditBalance,
  restoreCreditUsage,
  spendCredits,
} from "../lib/credits";

describe("smart credit limits", () => {
  it("is 50 credits per day and 1500 per month", () => {
    expect(DAILY_CREDIT_LIMIT).toBe(50);
    expect(MONTHLY_CREDIT_LIMIT).toBe(1500);
  });

  it("charges more for API channel and long texts", () => {
    const localShort = estimateCreditCost({ userText: "ciao", channel: "local" });
    const apiShort = estimateCreditCost({ userText: "ciao", channel: "api" });
    const localLong = estimateCreditCost({ userText: "x".repeat(900), assistantText: "y".repeat(900), channel: "local" });
    expect(localShort).toBe(1);
    expect(apiShort).toBeGreaterThan(localShort);
    expect(localLong).toBeGreaterThan(localShort);
  });

  it("spends from both daily and monthly counters", () => {
    const start = restoreCreditUsage(null, new Date(2026, 11, 28));
    const after = spendCredits(start, 5, new Date(2026, 11, 28));
    const balance = getCreditBalance(after);
    expect(balance.usedToday).toBe(5);
    expect(balance.usedThisMonth).toBe(5);
    expect(balance.remainingToday).toBe(45);
    expect(balance.remainingMonth).toBe(1495);
    expect(balance.canUse).toBe(true);
  });

  it("renews the daily counter on a new day and monthly on a new month", () => {
    const saved = JSON.stringify({ version: 1, day: "2026-12-28", usedToday: 50, month: "2026-12", usedThisMonth: 1400 });
    const nextDay = restoreCreditUsage(saved, new Date(2026, 11, 29));
    expect(nextDay.usedToday).toBe(0);
    expect(nextDay.usedThisMonth).toBe(1400);
    const nextMonth = restoreCreditUsage(saved, new Date(2027, 0, 1));
    expect(nextMonth.usedToday).toBe(0);
    expect(nextMonth.usedThisMonth).toBe(0);
  });

  it("blocks when the daily or monthly limit is exhausted", () => {
    const saved = JSON.stringify({ version: 1, day: "2026-12-28", usedToday: 50, month: "2026-12", usedThisMonth: 60 });
    const balance = getCreditBalance(restoreCreditUsage(saved, new Date(2026, 11, 28)));
    expect(balance.canUse).toBe(false);
    expect(balance.exhaustedToday).toBe(true);
    expect(balance.exhaustedMonth).toBe(false);
  });
});
