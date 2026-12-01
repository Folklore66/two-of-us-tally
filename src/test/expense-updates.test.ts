import { describe, expect, it } from "vitest";
import { STICKERS, STICKER_GROUPS } from "@/lib/stickers";
import { createInitialDemoState } from "@/lib/demo-data";
import { getDayTotals } from "@/lib/day-totals";
import { fitPhotoDimensions, getPhotoEncoding, PhotoRequestGate } from "@/lib/photo-rules";

describe("增量更新规则", () => {
  it("保留全部12个旧贴纸ID", () => {
    for (const id of ["coffee", "cake", "flower", "boba", "noodle", "bread", "movie", "bus", "basket", "book", "gift", "cat"]) {
      expect(STICKERS.some((s) => s.id === id)).toBe(true);
    }
  });
  it("提供40款不同贴纸，分组完整且无重复ID", () => {
    expect(STICKERS).toHaveLength(40);
    expect(new Set(STICKERS.map((s) => s.id)).size).toBe(40);
    expect(STICKERS.every((s) => STICKER_GROUPS.includes(s.group))).toBe(true);
    for (const group of STICKER_GROUPS) expect(STICKERS.filter((s) => s.group === group).length).toBeGreaterThan(0);
  });
  it("透明PNG和WebP不会转成不透明JPEG，历史JPEG仍可上传", () => {
    expect(getPhotoEncoding("image/png")).toEqual({ type: "image/png", extension: "png" });
    expect(getPhotoEncoding("image/webp")).toEqual({ type: "image/png", extension: "png" });
    expect(getPhotoEncoding("image/jpeg")).toEqual({ type: "image/jpeg", extension: "jpg" });
  });
  it("限制照片长边1080且保持比例，不放大小图", () => {
    expect(fitPhotoDimensions(6000, 4000)).toEqual({ width: 1080, height: 720 });
    expect(fitPhotoDimensions(4000, 6000)).toEqual({ width: 720, height: 1080 });
    expect(fitPhotoDimensions(100, 200)).toEqual({ width: 100, height: 200 });
  });
  it("新图片、恢复或关闭后旧抠图结果失效", () => {
    const gate = new PhotoRequestGate();
    const old = gate.next();
    const current = gate.next();
    expect(gate.isCurrent(old)).toBe(false);
    expect(gate.isCurrent(current)).toBe(true);
    gate.next();
    expect(gate.isCurrent(current)).toBe(false);
  });
  it("成员零支出以及未加入成员都有零元小计", () => {
    const { members } = createInitialDemoState();
    expect(getDayTotals([], members)).toMatchObject({ totalA: 0, totalB: 0, totalCents: 0 });
    expect(getDayTotals([], members.slice(0, 1)).totalB).toBe(0);
  });
  it("小计使用完整当日数据，不因另建筛选列表改变", () => {
    const { expenses, members } = createInitialDemoState();
    const filtered = expenses.filter((e) => e.user_id === members[0]?.user_id);
    expect(filtered).toHaveLength(2);
    expect(getDayTotals(expenses, members)).toMatchObject({ totalA: 13000, totalB: 6590, totalCents: 19590 });
  });
});