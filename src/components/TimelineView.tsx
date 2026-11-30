import { useEffect, useState } from "react";
import { AlertCircle, BookOpen, Pencil, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DateSwitcher } from "./DateSwitcher";
import { formatYuanFromCents } from "@/lib/date";
import { getStickerById } from "@/lib/stickers";
import { getSignedPhotoUrl } from "@/lib/ledger-api";
import type { ExpenseRecord, LedgerMember } from "@/lib/demo-data";

interface TimelineViewProps {
  selectedDate: string;
  onChangeDate: (ymd: string) => void;
  members: LedgerMember[];
  currentUserId: string;
  expenses: ExpenseRecord[];
  loading: boolean;
  errorMsg: string | null;
  onRetry: () => void;
  onEditExpense: (expense: ExpenseRecord, signedUrl: string | null) => void;
  isDemo: boolean;
}

export function TimelineView({
  selectedDate,
  onChangeDate,
  members,
  currentUserId,
  expenses,
  loading,
  errorMsg,
  onRetry,
  onEditExpense,
  isDemo,
}: TimelineViewProps) {
  const [filterUserId, setFilterUserId] = useState<string>("all");
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const memberByUserId = new Map(members.map((m) => [m.user_id, m]));
  const memberA = members.find((m) => m.color_slot === 1);
  const memberB = members.find((m) => m.color_slot === 2);

  const totalCents = expenses.reduce((sum, e) => sum + e.amount_cents, 0);
  const totalA = memberA
    ? expenses.filter((e) => e.user_id === memberA.user_id).reduce((s, e) => s + e.amount_cents, 0)
    : 0;
  const totalB = memberB
    ? expenses.filter((e) => e.user_id === memberB.user_id).reduce((s, e) => s + e.amount_cents, 0)
    : 0;

  const filtered =
    filterUserId === "all" ? expenses : expenses.filter((e) => e.user_id === filterUserId);

  useEffect(() => {
    if (isDemo) return;
    let cancelled = false;
    const pathsToLoad = expenses
      .map((e) => e.photo_path)
      .filter((p): p is string => Boolean(p) && !photoUrls[p!]);

    if (pathsToLoad.length === 0) return;
    Promise.all(
      pathsToLoad.map(async (p) => {
        const url = await getSignedPhotoUrl(p);
        return [p, url] as const;
      })
    ).then((pairs) => {
      if (cancelled) return;
      setPhotoUrls((prev) => {
        const next = { ...prev };
        for (const [p, url] of pairs) {
          if (url) next[p] = url;
        }
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [expenses, isDemo]);

  return (
    <div className="space-y-5 pb-28">
      <DateSwitcher selectedDate={selectedDate} onChangeDate={onChangeDate} />

      <section className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-muted-foreground">当日双人共支出</span>
          <span className="text-xs text-muted-foreground">{expenses.length} 笔</span>
        </div>
        <div className="text-3xl font-semibold text-foreground price-num">
          {formatYuanFromCents(totalCents)}
        </div>
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="rounded-xl bg-member-a/70 px-3.5 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-2 h-2 rounded-full bg-member-a-dot shrink-0" />
              <span className="text-xs text-member-a-ink truncate">
                {memberA?.nickname ?? "成员一"}
              </span>
            </div>
            <span className="text-sm font-medium text-member-a-ink price-num">
              {formatYuanFromCents(totalA)}
            </span>
          </div>
          <div className="rounded-xl bg-member-b/70 px-3.5 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-2 h-2 rounded-full bg-member-b-dot shrink-0" />
              <span className="text-xs text-member-b-ink truncate">
                {memberB?.nickname ?? "待加入"}
              </span>
            </div>
            <span className="text-sm font-medium text-member-b-ink price-num">
              {formatYuanFromCents(totalB)}
            </span>
          </div>
        </div>
      </section>

      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
        <button
          type="button"
          onClick={() => setFilterUserId("all")}
          className={`px-3.5 py-1.5 rounded-full text-xs border transition-colors shrink-0 ${
            filterUserId === "all"
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-card text-muted-foreground border-border hover:text-foreground"
          }`}
        >
          全部
        </button>
        {members.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setFilterUserId(m.user_id)}
            className={`px-3.5 py-1.5 rounded-full text-xs border transition-colors shrink-0 inline-flex items-center gap-1.5 ${
              filterUserId === m.user_id
                ? m.color_slot === 1
                  ? "bg-member-a text-member-a-ink border-member-a-dot font-medium"
                  : "bg-member-b text-member-b-ink border-member-b-dot font-medium"
                : "bg-card text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                m.color_slot === 1 ? "bg-member-a-dot" : "bg-member-b-dot"
              }`}
            />
            {m.nickname}
          </button>
        ))}
      </div>

      {errorMsg ? (
        <div className="bg-card border border-border rounded-2xl p-8 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-destructive mx-auto" strokeWidth={1.6} />
          <p className="text-sm text-foreground font-medium">账单加载失败</p>
          <p className="text-xs text-muted-foreground">{errorMsg}</p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry} className="rounded-xl">
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            重新加载
          </Button>
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 rounded-2xl bg-card border border-border animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-card border border-dashed border-border rounded-2xl py-12 px-6 text-center space-y-2.5">
          <BookOpen className="w-8 h-8 text-muted-foreground/60 mx-auto" strokeWidth={1.5} />
          <p className="font-techo text-lg text-foreground">这一页还是空白的</p>
          <p className="text-xs text-muted-foreground">点右下角「记一笔」，写下今天的小开销</p>
        </div>
      ) : (
        <ol className="relative pl-5 space-y-3 before:content-[''] before:absolute before:left-[7px] before:top-3 before:bottom-3 before:w-px before:bg-paper-line">
          {filtered.map((item) => {
            const owner = memberByUserId.get(item.user_id);
            const isSlotA = (owner?.color_slot ?? 1) === 1;
            const isMine = item.user_id === currentUserId;
            const stickerObj = getStickerById(item.sticker);
            const photoUrl = item.photo_preview_url ?? (item.photo_path ? photoUrls[item.photo_path] : null);

            return (
              <li key={item.id} className="relative">
                <span
                  className={`absolute -left-5 top-4 w-3.5 h-3.5 rounded-full border-2 border-paper ${
                    isSlotA ? "bg-member-a-dot" : "bg-member-b-dot"
                  }`}
                />
                <div className="bg-card border border-border rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="price-num">{item.expense_time}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            isSlotA
                              ? "bg-member-a text-member-a-ink"
                              : "bg-member-b text-member-b-ink"
                          }`}
                        >
                          {owner?.nickname ?? "成员"}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[11px]">
                          {item.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {stickerObj && (
                          <span className="text-base leading-none" title={stickerObj.label}>
                            {stickerObj.emoji}
                          </span>
                        )}
                        <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-base font-semibold text-foreground price-num">
                        {formatYuanFromCents(item.amount_cents)}
                      </span>
                      {isMine && (
                        <button
                          type="button"
                          onClick={() => onEditExpense(item, photoUrl ?? null)}
                          aria-label={`编辑 ${item.title}`}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {photoUrl && (
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(photoUrl)}
                      className="block rounded-xl overflow-hidden border border-border w-24 h-24 hover:opacity-90 transition-opacity"
                    >
                      <img
                        src={photoUrl}
                        alt={`${item.title}照片`}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-foreground/80 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            aria-label="关闭预览"
            className="absolute top-4 right-4 p-2 rounded-full bg-card/90 text-foreground"
            onClick={() => setLightboxUrl(null)}
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="大图预览"
            className="max-w-full max-h-[85vh] rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}