import { describe, expect, it } from "vitest";
import { formatYuanFromCents, getTodayShanghai, parseYuanToCents, shiftDate } from "@/lib/date";

describe("两小账核心规则", () => {
  it("按 Asia/Shanghai 计算自然日", () => {
    // 2026-11-30 17:30 UTC is 2026-12-01 01:30 Asia/Shanghai
    const utcDate = new Date("2026-11-30T17:30:00Z");
    expect(getTodayShanghai(utcDate)).toBe("2026-12-01");
    expect(shiftDate("2026-12-01", -1)).toBe("2026-11-30");
  });

  it("金额正确转换为整数分并拒绝非法值", () => {
    expect(parseYuanToCents("12.5")).toBe(1250);
    expect(parseYuanToCents("88.00")).toBe(8800);
    expect(parseYuanToCents("0.01")).toBe(1);
    expect(parseYuanToCents("0")).toBeNull();
    expect(parseYuanToCents("-5")).toBeNull();
    expect(parseYuanToCents("12.345")).toBeNull();
    expect(parseYuanToCents("abc")).toBeNull();
    expect(formatYuanFromCents(4200)).toBe("¥42.00");
  });
});