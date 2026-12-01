import { useEffect, useState } from "react";
import { Check, NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DateSwitcher } from "./DateSwitcher";
import { formatYuanFromCents } from "@/lib/date";
import type { DailyReviewRecord, ExpenseRecord, LedgerMember } from "@/lib/demo-data";

interface ReviewViewProps {
  selectedDate: string;
  onChangeDate: (ymd: string) => void;
  members: LedgerMember[];
  currentUserId: string;
  expenses: ExpenseRecord[];
  reviews: DailyReviewRecord[];
  onSaveMyNote: (note: string) => Promise<void>;
}

export function ReviewView({
  selectedDate,
  onChangeDate,
  members,
  currentUserId,
  expenses,
  reviews,
  onSaveMyNote,
}: ReviewViewProps) {
  const myReview = reviews.find((r) => r.user_id === currentUserId);
  const partner = members.find((m) => m.user_id !== currentUserId);
  const partnerReview = partner ? reviews.find((r) => r.user_id === partner.user_id) : undefined;

  const [draft, setDraft] = useState(myReview?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(myReview?.note ?? "");
    setSaveError(null);
  }, [myReview?.note, selectedDate]);

  const memberA = members.find((m) => m.color_slot === 1);
  const memberB = members.find((m) => m.color_slot === 2);

  const sumA = memberA
    ? expenses.filter((e) => e.user_id === memberA.user_id).reduce((s, e) => s + e.amount_cents, 0)
    : 0;
  const countA = memberA ? expenses.filter((e) => e.user_id === memberA.user_id).length : 0;

  const sumB = memberB
    ? expenses.filter((e) => e.user_id === memberB.user_id).reduce((s, e) => s + e.amount_cents, 0)
    : 0;
  const countB = memberB ? expenses.filter((e) => e.user_id === memberB.user_id).length : 0;

  const maxMemberSum = Math.max(sumA, sumB, 1);
  const totalCents = sumA + sumB;

  const categoryMap = new Map<string, { cents: number; count: number }>();
  for (const e of expenses) {
    const cur = categoryMap.get(e.category) ?? { cents: 0, count: 0 };
    cur.cents += e.amount_cents;
    cur.count += 1;
    categoryMap.set(e.category, cur);
  }
  const categoryStats = Array.from(categoryMap.entries()).sort((a, b) => b[1].cents - a[1].cents);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      await onSaveMyNote(draft.trim());
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "保存失败，请重试");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="journal-review space-y-5 pb-28">
      <DateSwitcher selectedDate={selectedDate} onChangeDate={onChangeDate} />

      <section className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-techo text-lg text-foreground">两人支出对比</h2>
          <span className="text-xs text-muted-foreground price-num">
            共 {expenses.length} 笔 · {formatYuanFromCents(totalCents)}
          </span>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-member-a-ink font-medium">
                {memberA?.nickname ?? "成员一"}（{countA} 笔）
              </span>
              <span className="price-num font-medium text-foreground">
                {formatYuanFromCents(sumA)}
              </span>
            </div>
            <div className="h-3 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-member-a-dot transition-all duration-300"
                style={{ width: `${sumA === 0 ? 0 : Math.max(6, (sumA / maxMemberSum) * 100)}%` }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-member-b-ink font-medium">
                {memberB?.nickname ?? "待加入"}（{countB} 笔）
              </span>
              <span className="price-num font-medium text-foreground">
                {formatYuanFromCents(sumB)}
              </span>
            </div>
            <div className="h-3 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-member-b-dot transition-all duration-300"
                style={{ width: `${sumB === 0 ? 0 : Math.max(6, (sumB / maxMemberSum) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-card border border-border rounded-2xl p-5 space-y-3.5">
        <h2 className="font-techo text-lg text-foreground">按分类分布</h2>
        {categoryStats.length === 0 ? (
          <p className="text-xs text-muted-foreground py-3 text-center">当日暂无分类支出记录</p>
        ) : (
          <div className="space-y-2.5">
            {categoryStats.map(([cat, stat]) => {
              const pct = totalCents > 0 ? Math.round((stat.cents / totalCents) * 100) : 0;
              return (
                <div key={cat} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-foreground">
                      {cat} <span className="text-muted-foreground">· {stat.count} 笔</span>
                    </span>
                    <span className="price-num text-foreground font-medium">
                      {formatYuanFromCents(stat.cents)}{" "}
                      <span className="text-muted-foreground font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary/75 transition-all duration-300"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <NotebookPen className="w-4 h-4 text-primary" />
          <h2 className="font-techo text-lg text-foreground">当日手账复盘</h2>
        </div>

        <div className="space-y-2">
          <label className="text-xs text-muted-foreground block">
            我的复盘笔记（保存后对方可见）
          </label>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="写下今天的花销感受、开心的小事或明日小计划..."
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 resize-none"
          />
          {saveError && <p className="text-xs text-destructive">{saveError}</p>}
          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={saving}
              className="rounded-xl px-4"
            >
              {savedToast ? (
                <>
                  <Check className="w-3.5 h-3.5 mr-1" />
                  已保存
                </>
              ) : saving ? (
                "保存中..."
              ) : saveError ? (
                "重试保存"
              ) : (
                "保存笔记"
              )}
            </Button>
          </div>
        </div>

        <div className="pt-3 border-t border-border space-y-1.5">
          <p className="text-xs text-muted-foreground">
            {partner ? `${partner.nickname} 的当日笔记` : "另一位的当日笔记"}
          </p>
          <div className="rounded-xl bg-background border border-border/70 px-3.5 py-3 text-sm text-foreground/90 min-h-[56px] whitespace-pre-wrap">
            {partnerReview?.note ? (
              partnerReview.note
            ) : (
              <span className="text-xs text-muted-foreground">
                {partner ? "TA 还没有写今天的复盘笔记" : "等待另一位加入账本后即可互相看到笔记"}
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}