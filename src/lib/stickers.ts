export interface StickerItem {
  id: string;
  emoji: string;
  label: string;
  group: "食饮" | "日常" | "出游" | "心情";
}

export const STICKERS: StickerItem[] = [
  { id: "coffee", emoji: "☕", label: "咖啡", group: "食饮" },
  { id: "cake", emoji: "🍰", label: "蛋糕", group: "食饮" },
  { id: "flower", emoji: "🌷", label: "小花", group: "日常" },
  { id: "boba", emoji: "🧋", label: "奶茶", group: "食饮" },
  { id: "noodle", emoji: "🍜", label: "拉面", group: "食饮" },
  { id: "bread", emoji: "🥐", label: "面包", group: "食饮" },
  { id: "movie", emoji: "🎬", label: "电影", group: "出游" },
  { id: "bus", emoji: "🚃", label: "出行", group: "出游" },
  { id: "basket", emoji: "🧺", label: "采买", group: "日常" },
  { id: "book", emoji: "📖", label: "书本", group: "日常" },
  { id: "gift", emoji: "🎀", label: "礼物", group: "心情" },
  { id: "cat", emoji: "🐾", label: "日常", group: "日常" },
  { id: "tea", emoji: "🍵", label: "热茶", group: "食饮" },
  { id: "rice", emoji: "🍙", label: "饭团", group: "食饮" },
  { id: "icecream", emoji: "🍦", label: "冰淇淋", group: "食饮" },
  { id: "strawberry", emoji: "🍓", label: "草莓", group: "食饮" },
  { id: "cherry", emoji: "🍒", label: "樱桃", group: "食饮" },
  { id: "peach", emoji: "🍑", label: "蜜桃", group: "食饮" },
  { id: "cookie", emoji: "🍪", label: "饼干", group: "食饮" },
  { id: "pancake", emoji: "🥞", label: "松饼", group: "食饮" },
  { id: "plant", emoji: "🪴", label: "绿植", group: "日常" },
  { id: "candle", emoji: "🕯️", label: "烛光", group: "日常" },
  { id: "yarn", emoji: "🧶", label: "毛线", group: "日常" },
  { id: "soap", emoji: "🫧", label: "泡泡", group: "日常" },
  { id: "letter", emoji: "💌", label: "来信", group: "心情" },
  { id: "teddy", emoji: "🧸", label: "小熊", group: "心情" },
  { id: "rabbit", emoji: "🐰", label: "兔兔", group: "日常" },
  { id: "camera", emoji: "📷", label: "留影", group: "出游" },
  { id: "bicycle", emoji: "🚲", label: "骑行", group: "出游" },
  { id: "tent", emoji: "🏕️", label: "露营", group: "出游" },
  { id: "beach", emoji: "🏖️", label: "海边", group: "出游" },
  { id: "wheel", emoji: "🎡", label: "乐园", group: "出游" },
  { id: "suitcase", emoji: "🧳", label: "旅行", group: "出游" },
  { id: "music", emoji: "🎵", label: "音乐", group: "出游" },
  { id: "sun", emoji: "☀️", label: "晴天", group: "心情" },
  { id: "moon", emoji: "🌙", label: "晚安", group: "心情" },
  { id: "rainbow", emoji: "🌈", label: "彩虹", group: "心情" },
  { id: "heart", emoji: "💗", label: "心动", group: "心情" },
  { id: "sparkle", emoji: "✨", label: "闪光", group: "心情" },
  { id: "clover", emoji: "🍀", label: "幸运", group: "心情" },
];

export const STICKER_GROUPS = ["食饮", "日常", "出游", "心情"] as const;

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