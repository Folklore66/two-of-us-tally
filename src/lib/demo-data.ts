import { getTodayShanghai } from "./date";

export interface LedgerMember {
  id: string;
  ledger_id: string;
  user_id: string;
  nickname: string;
  color_slot: 1 | 2;
}

export interface ExpenseRecord {
  id: string;
  ledger_id: string;
  user_id: string;
  title: string;
  amount_cents: number;
  category: string;
  expense_date: string;
  expense_time: string;
  sticker: string | null;
  photo_path: string | null;
  photo_preview_url?: string | null;
}

export interface DailyReviewRecord {
  id: string;
  ledger_id: string;
  user_id: string;
  review_date: string;
  note: string;
  updated_at: string;
}

export const DEMO_LEDGER_ID = "demo-ledger-isolated";
export const DEMO_USER_A = "demo-user-a";
export const DEMO_USER_B = "demo-user-b";

export function createInitialDemoState() {
  const today = getTodayShanghai();
  const members: LedgerMember[] = [
    { id: "dm-1", ledger_id: DEMO_LEDGER_ID, user_id: DEMO_USER_A, nickname: "小柚", color_slot: 1 },
    { id: "dm-2", ledger_id: DEMO_LEDGER_ID, user_id: DEMO_USER_B, nickname: "阿桃", color_slot: 2 },
  ];
  const expenses: ExpenseRecord[] = [
    { id: "de-1", ledger_id: DEMO_LEDGER_ID, user_id: DEMO_USER_A, title: "手冲美式与可颂", amount_cents: 4200, category: "饮品", expense_date: today, expense_time: "09:15", sticker: "coffee", photo_path: null },
    { id: "de-2", ledger_id: DEMO_LEDGER_ID, user_id: DEMO_USER_B, title: "楼下花店小束洋桔梗", amount_cents: 2990, category: "购物", expense_date: today, expense_time: "12:30", sticker: "flower", photo_path: null },
    { id: "de-3", ledger_id: DEMO_LEDGER_ID, user_id: DEMO_USER_A, title: "双人豚骨拉面", amount_cents: 8800, category: "餐饮", expense_date: today, expense_time: "18:45", sticker: "noodle", photo_path: null },
    { id: "de-4", ledger_id: DEMO_LEDGER_ID, user_id: DEMO_USER_B, title: "草莓奶油小蛋糕", amount_cents: 3600, category: "零食", expense_date: today, expense_time: "20:10", sticker: "cake", photo_path: null },
  ];
  const reviews: DailyReviewRecord[] = [
    { id: "dr-1", ledger_id: DEMO_LEDGER_ID, user_id: DEMO_USER_A, review_date: today, note: "今天两顿都吃得很满足，咖啡自己冲的话明天可以省一点。", updated_at: new Date().toISOString() },
    { id: "dr-2", ledger_id: DEMO_LEDGER_ID, user_id: DEMO_USER_B, review_date: today, note: "花束放在餐桌上心情很好，周末去超市集中采买下周食材。", updated_at: new Date().toISOString() },
  ];
  return { members, expenses, reviews };
}