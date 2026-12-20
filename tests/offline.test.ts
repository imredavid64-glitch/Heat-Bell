import { describe, expect, it } from "vitest";
import { DROP_AFTER_MS, STALE_AFTER_MS, coversToday, formatAge, isStale, parseSnapshot, snapshotKey } from "@/lib/offline";

const isNum = (d: unknown): d is number => typeof d === "number";

describe("formatAge", () => {
  it("reads naturally at each scale", () => {
    expect(formatAge(5_000)).toBe("just now");
    expect(formatAge(12 * 60_000)).toBe("12 min ago");
    expect(formatAge(3 * 3_600_000)).toBe("3 h ago");
    expect(formatAge(24 * 3_600_000 * 2)).toBe("2 days ago");
    expect(formatAge(40 * 3_600_000)).toBe("2 days ago");
  });
  it("never goes negative", () => {
    expect(formatAge(-50_000)).toBe("just now");
  });
});

describe("parseSnapshot", () => {
  const now = 1_700_000_000_000;
  it("accepts a fresh, well-formed copy", () => {
    expect(parseSnapshot({ at: now - 1000, days: [1, 2] }, now, isNum)).toEqual({ at: now - 1000, days: [1, 2] });
  });
  it("rejects malformed, empty, future and expired copies", () => {
    expect(parseSnapshot(null, now, isNum)).toBeNull();
    expect(parseSnapshot("x", now, isNum)).toBeNull();
    expect(parseSnapshot({ at: now, days: [] }, now, isNum)).toBeNull();
    expect(parseSnapshot({ at: now, days: ["a"] }, now, isNum)).toBeNull();
    expect(parseSnapshot({ at: now + 3_600_000, days: [1] }, now, isNum)).toBeNull();
    expect(parseSnapshot({ at: now - DROP_AFTER_MS - 1, days: [1] }, now, isNum)).toBeNull();
    expect(parseSnapshot({ at: NaN, days: [1] }, now, isNum)).toBeNull();
  });
});

describe("staleness", () => {
  it("flags copies older than the threshold", () => {
    expect(isStale(0, STALE_AFTER_MS)).toBe(false);
    expect(isStale(0, STALE_AFTER_MS + 1)).toBe(true);
  });
  it("knows whether a plan still covers today", () => {
    expect(coversToday("2026-12-20", "2026-12-20")).toBe(true);
    expect(coversToday("2026-12-19", "2026-12-20")).toBe(false);
  });
  it("keys per school", () => {
    expect(snapshotKey("abc")).toBe("hb:fc:abc");
  });
});
