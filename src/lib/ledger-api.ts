import { supabase } from "@/integrations/supabase/client";
import { compressImageFile } from "./image-compress";
import { getPhotoEncoding } from "./photo-rules";
import type { DailyReviewRecord, ExpenseRecord, LedgerMember } from "./demo-data";

export interface LedgerBundle {
  ledger: { id: string; name: string; created_by: string };
  members: LedgerMember[];
  activeInviteToken: string | null;
}

export async function ensureAnonymousSession(): Promise<string> {
  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  if (sessionErr) throw new Error("无法连接认证服务，请稍后重试");
  if (sessionData.session?.user?.id) {
    return sessionData.session.user.id;
  }
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user?.id) {
    throw new Error(error?.message || "匿名登录暂不可用，请检查网络后重试");
  }
  return data.user.id;
}

export async function getCurrentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

export async function fetchMyLedger(): Promise<LedgerBundle | null> {
  const uid = await getCurrentUserId();
  if (!uid) return null;

  const { data: myMembership, error: memErr } = await supabase
    .from("ledger_members")
    .select("ledger_id")
    .eq("user_id", uid)
    .order("joined_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (memErr) throw memErr;
  if (!myMembership) return null;

  const ledgerId = myMembership.ledger_id;
  const [ledgerRes, membersRes, inviteRes] = await Promise.all([
    supabase.from("ledgers").select("id, name, created_by").eq("id", ledgerId).single(),
    supabase
      .from("ledger_members")
      .select("id, ledger_id, user_id, nickname, color_slot")
      .eq("ledger_id", ledgerId)
      .order("color_slot", { ascending: true }),
    supabase
      .from("ledger_invites")
      .select("token, expires_at, used_at")
      .eq("ledger_id", ledgerId)
      .is("used_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (ledgerRes.error) throw ledgerRes.error;
  if (membersRes.error) throw membersRes.error;

  return {
    ledger: ledgerRes.data,
    members: (membersRes.data ?? []).map((m) => ({
      ...m,
      color_slot: m.color_slot === 2 ? 2 : 1,
    })),
    activeInviteToken: inviteRes.data?.token ?? null,
  };
}

export async function createLedger(nickname: string): Promise<{ ledger_id: string; invite_token: string }> {
  await ensureAnonymousSession();
  const { data, error } = await supabase.rpc("create_ledger_with_invite", {
    p_nickname: nickname.trim(),
    p_ledger_name: "两小账",
  });
  if (error) throw new Error(mapRpcError(error.message));
  const res = data as { ledger_id: string; invite_token: string };
  return res;
}

export async function joinLedgerByInvite(token: string, nickname: string): Promise<{ ledger_id: string; already_member: boolean }> {
  await ensureAnonymousSession();
  const { data, error } = await supabase.rpc("join_ledger_by_invite", {
    p_token: token.trim(),
    p_nickname: nickname.trim(),
  });
  if (error) throw new Error(mapRpcError(error.message));
  return data as { ledger_id: string; already_member: boolean };
}

export async function regenerateInvite(ledgerId: string): Promise<string> {
  const { data, error } = await supabase.rpc("regenerate_ledger_invite", {
    p_ledger_id: ledgerId,
  });
  if (error) throw new Error(mapRpcError(error.message));
  return String(data);
}

export async function fetchDayExpenses(ledgerId: string, ymd: string): Promise<ExpenseRecord[]> {
  const { data, error } = await supabase
    .from("expenses")
    .select("id, ledger_id, user_id, title, amount_cents, category, expense_date, expense_time, sticker, photo_path")
    .eq("ledger_id", ledgerId)
    .eq("expense_date", ymd)
    .order("expense_time", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) throw error;
  return data ?? [];
}

export async function uploadExpensePhoto(ledgerId: string, userId: string, file: File): Promise<string> {
  const compressed = await compressImageFile(file);
  const encoding = getPhotoEncoding(compressed.type);
  const path = `${ledgerId}/${userId}/${crypto.randomUUID()}.${encoding.extension}`;
  const { error } = await supabase.storage.from("expense-photos").upload(path, compressed, {
    contentType: encoding.type,
    upsert: false,
  });
  if (error) throw new Error("照片上传失败，请重试");
  return path;
}

export async function getSignedPhotoUrl(photoPath: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from("expense-photos").createSignedUrl(photoPath, 3600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export async function createExpense(payload: {
  ledger_id: string;
  user_id: string;
  title: string;
  amount_cents: number;
  category: string;
  expense_date: string;
  expense_time: string;
  sticker: string | null;
  photo_path: string | null;
}): Promise<ExpenseRecord> {
  const { data, error } = await supabase
    .from("expenses")
    .insert(payload)
    .select("id, ledger_id, user_id, title, amount_cents, category, expense_date, expense_time, sticker, photo_path")
    .single();
  if (error) throw error;
  return data;
}

export async function updateExpense(
  id: string,
  payload: {
    title: string;
    amount_cents: number;
    category: string;
    expense_date: string;
    expense_time: string;
    sticker: string | null;
    photo_path: string | null;
  }
): Promise<ExpenseRecord> {
  const { data, error } = await supabase
    .from("expenses")
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id, ledger_id, user_id, title, amount_cents, category, expense_date, expense_time, sticker, photo_path")
    .single();
  if (error) throw error;
  return data;
}

export async function deleteExpense(id: string, photoPath?: string | null): Promise<void> {
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) throw error;
  if (photoPath) {
    await supabase.storage.from("expense-photos").remove([photoPath]);
  }
}

export async function fetchDayReviews(ledgerId: string, ymd: string): Promise<DailyReviewRecord[]> {
  const { data, error } = await supabase
    .from("daily_reviews")
    .select("id, ledger_id, user_id, review_date, note, updated_at")
    .eq("ledger_id", ledgerId)
    .eq("review_date", ymd)
    .limit(10);
  if (error) throw error;
  return data ?? [];
}

export async function upsertMyReview(
  ledgerId: string,
  userId: string,
  ymd: string,
  note: string
): Promise<DailyReviewRecord> {
  const { data, error } = await supabase
    .from("daily_reviews")
    .upsert(
      {
        ledger_id: ledgerId,
        user_id: userId,
        review_date: ymd,
        note,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "ledger_id,user_id,review_date" }
    )
    .select("id, ledger_id, user_id, review_date, note, updated_at")
    .single();
  if (error) throw error;
  return data;
}

function mapRpcError(raw: string): string {
  if (raw.includes("INVALID_NICKNAME")) return "请输入 1 到 20 字的昵称";
  if (raw.includes("INVITE_NOT_FOUND")) return "邀请链接无效或已失效";
  if (raw.includes("INVITE_ALREADY_USED")) return "这个一次性邀请链接已被使用";
  if (raw.includes("INVITE_EXPIRED")) return "邀请链接已过期，请让对方重新生成";
  if (raw.includes("LEDGER_FULL")) return "这个账本已经有两位成员了";
  if (raw.includes("AUTH_REQUIRED")) return "请先完成身份验证";
  return "操作失败，请检查网络后重试";
}