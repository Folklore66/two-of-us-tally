export interface StickerItem {
  id: string;
  emoji: string;
  label: string;
}

export const STICKERS: StickerItem[] = [
  { id: "coffee", emoji: "☕", label: "咖啡" },
  { id: "cake", emoji: "🍰", label: "蛋糕" },
  { id: "flower", emoji: "🌷", label: "小花" },
  { id: "boba", emoji: "🧋", label: "奶茶" },
  { id: "noodle", emoji: "🍜", label: "拉面" },
  { id: "bread", emoji: "🥐", label: "面包" },
  { id: "movie", emoji: "🎬", label: "电影" },
  { id: "bus", emoji: "🚃", label: "出行" },
  { id: "basket", emoji: "🧺", label: "采买" },
  { id: "book", emoji: "📖", label: "书本" },
  { id: "gift", emoji: "🎀", label: "礼物" },
  { id: "cat", emoji: "🐾", label: "日常" },
];

export const CATEGORIES = [
  "餐饮",
  "饮品",
  "零食",
  "交通",
  "日用",
  "娱乐",
  "购物",
  "其他",
] as const;

export type ExpenseCategory = (typeof CATEGORIES)[number];

export function getStickerById(id: string | null | undefined): StickerItem | undefined {
  if (!id) return undefined;
  return STICKERS.find((s) => s.id === id);
}