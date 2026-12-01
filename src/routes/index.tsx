import { createFileRoute } from "@tanstack/react-router";
import { NightJournalScene } from "@/components/NightJournalScene";
import { DailyCatReward } from "@/components/DailyCatReward";
import { JournalThemeToggle } from "@/components/JournalThemeToggle";
import { useCallback, useEffect, useState } from "react";
import { BarChart3, BookOpen, LogOut, Plus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getTodayShanghai } from "@/lib/date";
import {
  createInitialDemoState,
  DEMO_LEDGER_ID,
  DEMO_USER_A,
  type DailyReviewRecord,
  type ExpenseRecord,
} from "@/lib/demo-data";
import {
  createExpense,
  createLedger,
  deleteExpense,
  fetchDayExpenses,
  fetchDayReviews,
  fetchMyLedger,
  getCurrentUserId,
  joinLedgerByInvite,
  regenerateInvite,
  updateExpense,
  uploadExpensePhoto,
  upsertMyReview,
  type LedgerBundle,
} from "@/lib/ledger-api";
import { OnboardingView } from "@/components/OnboardingView";
import { InviteDialog } from "@/components/InviteDialog";
import { ExpenseFormDialog, type ExpenseSubmitPayload } from "@/components/ExpenseFormDialog";
import { TimelineView } from "@/components/TimelineView";
import { ReviewView } from "@/components/ReviewView";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "两小账 · 双人私密手账记账" },
      { name: "description", content: "为两个人准备的日系手账共享记账本，云端同步，私密记录每一笔日常。" },
      { property: "og:title", content: "两小账 · 双人私密手账记账" },
      { property: "og:description", content: "为两个人准备的日系手账共享记账本，云端同步，私密记录每一笔日常。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);
  const [inviteParam, setInviteParam] = useState<string | null>(null);

  const [isDemo, setIsDemo] = useState(false);
  const [demoState, setDemoState] = useState(() => createInitialDemoState());

  const [userId, setUserId] = useState<string | null>(null);
  const [bundle, setBundle] = useState<LedgerBundle | null>(null);

  const [selectedDate, setSelectedDate] = useState(() => getTodayShanghai());
  const [activeTab, setActiveTab] = useState<"timeline" | "review">("timeline");

  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [reviews, setReviews] = useState<DailyReviewRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);
  const [editingPhotoUrl, setEditingPhotoUrl] = useState<string | null>(null);

  const loadLedger = useCallback(async () => {
    setBooting(true);
    setBootError(null);
    try {
      const uid = await getCurrentUserId();
      setUserId(uid);
      const myLedger = await fetchMyLedger();
      setBundle(myLedger);
    } catch (err) {
      setBootError(err instanceof Error ? err.message : "连接云端失败，请检查网络");
    } finally {
      setBooting(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("invite");
    if (token) setInviteParam(token);
    loadLedger();
  }, [loadLedger]);

  const loadDayData = useCallback(async () => {
    if (isDemo || !bundle) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const [expList, revList] = await Promise.all([
        fetchDayExpenses(bundle.ledger.id, selectedDate),
        fetchDayReviews(bundle.ledger.id, selectedDate),
      ]);
      setExpenses(expList);
      setReviews(revList);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "数据读取失败，请重试");
    } finally {
      setDataLoading(false);
    }
  }, [isDemo, bundle, selectedDate]);

  useEffect(() => {
    loadDayData();
  }, [loadDayData]);

  // Realtime cross-device sync for real ledger
  useEffect(() => {
    if (isDemo || !bundle) return;
    const ledgerId = bundle.ledger.id;
    const channel = supabase
      .channel(`ledger-sync-${ledgerId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "expenses", filter: `ledger_id=eq.${ledgerId}` },
        () => {
          loadDayData();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "daily_reviews", filter: `ledger_id=eq.${ledgerId}` },
        () => {
          loadDayData();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "ledger_members", filter: `ledger_id=eq.${ledgerId}` },
        () => {
          fetchMyLedger().then((next) => {
            if (next) setBundle(next);
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isDemo, bundle, loadDayData]);

  const clearInviteFromUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("invite");
    window.history.replaceState({}, "", url.pathname + url.search);
    setInviteParam(null);
  };

  const handleCreateLedger = async (nickname: string) => {
    await createLedger(nickname);
    clearInviteFromUrl();
    const uid = await getCurrentUserId();
    setUserId(uid);
    const next = await fetchMyLedger();
    setBundle(next);
    setInviteOpen(true);
    toast.success("账本已创建，可以邀请另一位加入啦");
  };

  const handleJoinLedger = async (token: string, nickname: string) => {
    await joinLedgerByInvite(token, nickname);
    clearInviteFromUrl();
    const uid = await getCurrentUserId();
    setUserId(uid);
    const next = await fetchMyLedger();
    setBundle(next);
    toast.success("已成功加入双人账本");
  };

  const handleRegenerateInvite = async () => {
    if (!bundle) return;
    const newToken = await regenerateInvite(bundle.ledger.id);
    setBundle((prev) => (prev ? { ...prev, activeInviteToken: newToken } : prev));
  };

  const handleSubmitExpense = async (payload: ExpenseSubmitPayload) => {
    if (isDemo) {
      const previewUrl = payload.photoFile ? URL.createObjectURL(payload.photoFile) : null;
      if (editingExpense) {
        setDemoState((prev) => ({
          ...prev,
          expenses: prev.expenses.map((e) =>
            e.id === editingExpense.id
              ? {
                  ...e,
                  title: payload.title,
                  amount_cents: payload.amount_cents,
                  category: payload.category,
                  expense_date: payload.expense_date,
                  expense_time: payload.expense_time,
                  sticker: payload.sticker,
                  photo_preview_url: payload.removeExistingPhoto
                    ? null
                    : previewUrl ?? e.photo_preview_url ?? null,
                }
              : e
          ),
        }));
        toast.success("已更新示例记录");
      } else {
        const created: ExpenseRecord = {
          id: `de-${Date.now()}`,
          ledger_id: DEMO_LEDGER_ID,
          user_id: DEMO_USER_A,
          title: payload.title,
          amount_cents: payload.amount_cents,
          category: payload.category,
          expense_date: payload.expense_date,
          expense_time: payload.expense_time,
          sticker: payload.sticker,
          photo_path: null,
          photo_preview_url: previewUrl,
        };
        setDemoState((prev) => ({ ...prev, expenses: [...prev.expenses, created] }));
        toast.success("已记入示例账本");
      }
      return;
    }

    if (!bundle || !userId) throw new Error("未连接到账本");

    let photoPath = editingExpense?.photo_path ?? null;
    if (payload.removeExistingPhoto) {
      photoPath = null;
    }
    if (payload.photoFile) {
      photoPath = await uploadExpensePhoto(bundle.ledger.id, userId, payload.photoFile);
    }

    if (editingExpense) {
      await updateExpense(editingExpense.id, {
        title: payload.title,
        amount_cents: payload.amount_cents,
        category: payload.category,
        expense_date: payload.expense_date,
        expense_time: payload.expense_time,
        sticker: payload.sticker,
        photo_path: photoPath,
      });
      toast.success("已修改记录");
    } else {
      await createExpense({
        ledger_id: bundle.ledger.id,
        user_id: userId,
        title: payload.title,
        amount_cents: payload.amount_cents,
        category: payload.category,
        expense_date: payload.expense_date,
        expense_time: payload.expense_time,
        sticker: payload.sticker,
        photo_path: photoPath,
      });
      toast.success("已记下一笔");
    }
    await loadDayData();
  };

  const handleDeleteExpense = async (expense: ExpenseRecord) => {
    if (isDemo) {
      setDemoState((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== expense.id),
      }));
      toast.success("已删除示例记录");
      return;
    }
    await deleteExpense(expense.id, expense.photo_path);
    toast.success("已删除记录");
    await loadDayData();
  };

  const handleSaveMyNote = async (note: string) => {
    if (isDemo) {
      setDemoState((prev) => {
        const existing = prev.reviews.find(
          (r) => r.user_id === DEMO_USER_A && r.review_date === selectedDate
        );
        if (existing) {
          return {
            ...prev,
            reviews: prev.reviews.map((r) =>
              r.id === existing.id ? { ...r, note, updated_at: new Date().toISOString() } : r
            ),
          };
        }
        return {
          ...prev,
          reviews: [
            ...prev.reviews,
            {
              id: `dr-${Date.now()}`,
              ledger_id: DEMO_LEDGER_ID,
              user_id: DEMO_USER_A,
              review_date: selectedDate,
              note,
              updated_at: new Date().toISOString(),
            },
          ],
        };
      });
      return;
    }
    if (!bundle || !userId) throw new Error("未连接到账本");
    const saved = await upsertMyReview(bundle.ledger.id, userId, selectedDate, note);
    setReviews((prev) => {
      const idx = prev.findIndex((r) => r.user_id === saved.user_id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = saved;
        return copy;
      }
      return [...prev, saved];
    });
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-paper flex flex-col items-center justify-center gap-3">
        <div className="font-techo text-2xl text-foreground">两小账</div>
        <p className="text-xs text-muted-foreground">正在翻开手账...</p>
      </div>
    );
  }

  if (bootError && !isDemo) {
    return (
      <div className="min-h-screen bg-paper flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="font-techo text-xl text-foreground">暂时连不上云端</p>
        <p className="text-xs text-muted-foreground max-w-xs">{bootError}</p>
        <Button onClick={loadLedger} className="rounded-xl">
          重新连接
        </Button>
      </div>
    );
  }

  if (!isDemo && (!bundle || inviteParam)) {
    return (
      <OnboardingView
        inviteToken={inviteParam}
        onCreateLedger={handleCreateLedger}
        onJoinLedger={handleJoinLedger}
        onEnterDemo={() => {
          setDemoState(createInitialDemoState());
          setSelectedDate(getTodayShanghai());
          setIsDemo(true);
        }}
      />
    );
  }

  const activeMembers = isDemo ? demoState.members : bundle?.members ?? [];
  const activeUserId = isDemo ? DEMO_USER_A : userId ?? "";
  const activeExpenses = isDemo
    ? demoState.expenses
        .filter((e) => e.expense_date === selectedDate)
        .sort((a, b) => a.expense_time.localeCompare(b.expense_time))
    : expenses;
  const activeReviews = isDemo
    ? demoState.reviews.filter((r) => r.review_date === selectedDate)
    : reviews;

  return (
    <div className="journal-shell min-h-screen bg-paper">
      <header className="journal-header sticky top-0 z-30 bg-paper/90 backdrop-blur-md border-b border-border/80">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="journal-cat" aria-hidden="true" />
            <h1 className="font-techo text-2xl text-foreground tracking-wide">两小账</h1>
            {isDemo && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-accent text-accent-foreground">
                体验示例
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <JournalThemeToggle />
            {isDemo ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsDemo(false)}
                className="rounded-full h-8 text-xs"
              >
                <LogOut className="w-3.5 h-3.5 mr-1" />
                退出示例
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setInviteOpen(true)}
                className="rounded-full h-8 text-xs"
              >
                <UserPlus className="w-3.5 h-3.5 mr-1 text-primary" />
                {activeMembers.length < 2 ? "邀请 TA" : "2/2 成员"}
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-4">
        <NightJournalScene />
        {activeTab === "review" && !isDemo && bundle && (
          <DailyCatReward
            ledgerId={bundle.ledger.id}
            date={selectedDate}
            members={activeMembers}
            userId={userId}
          />
        )}
        {activeTab === "timeline" ? (
          <TimelineView
            selectedDate={selectedDate}
            onChangeDate={setSelectedDate}
            members={activeMembers}
            currentUserId={activeUserId}
            expenses={activeExpenses}
            loading={!isDemo && dataLoading}
            errorMsg={!isDemo ? dataError : null}
            onRetry={loadDayData}
            onEditExpense={(exp, signedUrl) => {
              setEditingExpense(exp);
              setEditingPhotoUrl(signedUrl);
              setFormOpen(true);
            }}
            isDemo={isDemo}
          />
        ) : (
          <ReviewView
            selectedDate={selectedDate}
            onChangeDate={setSelectedDate}
            members={activeMembers}
            currentUserId={activeUserId}
            expenses={activeExpenses}
            reviews={activeReviews}
            onSaveMyNote={handleSaveMyNote}
          />
        )}
      </main>

      <div className="fixed bottom-0 inset-x-0 z-30 pointer-events-none">
        <div className="max-w-lg mx-auto px-4 pb-5 flex items-end justify-between gap-3">
          <nav
            aria-label="主导航"
            className="journal-nav pointer-events-auto bg-card/95 backdrop-blur-md border border-border rounded-full p-1 flex items-center gap-1 shadow-sm"
          >
            <button
              type="button"
              onClick={() => setActiveTab("timeline")}
              className={`px-4 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                activeTab === "timeline"
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              手账
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("review")}
              className={`px-4 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                activeTab === "review"
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              复盘
            </button>
          </nav>

          <Button
            type="button"
            onClick={() => {
              setEditingExpense(null);
              setEditingPhotoUrl(null);
              setFormOpen(true);
            }}
            className="pointer-events-auto h-12 px-5 rounded-full shadow-md text-sm font-medium"
          >
            <Plus className="w-4 h-4 mr-1" />
            记一笔
          </Button>
        </div>
      </div>

      <InviteDialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        members={activeMembers}
        inviteToken={bundle?.activeInviteToken ?? null}
        isDemo={isDemo}
        onRegenerate={handleRegenerateInvite}
      />

      <ExpenseFormDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingExpense(null);
          setEditingPhotoUrl(null);
        }}
        selectedDate={selectedDate}
        editingExpense={editingExpense}
        existingPhotoUrl={editingPhotoUrl}
        onSubmit={handleSubmitExpense}
        onDelete={handleDeleteExpense}
      />
    </div>
  );
}
