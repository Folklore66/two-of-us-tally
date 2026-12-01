import { Gift, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatYuanFromCents, getTodayShanghai, shiftDate } from "@/lib/date";
import type { LedgerMember } from "@/lib/demo-data";

const stickers = [
  ["月亮猫", "☾"], ["奶油猫", "✦"], ["草莓猫", "🍓"], ["花园猫", "✿"],
  ["面包猫", "🥐"], ["星星猫", "★"], ["蓝莓猫", "🫐"], ["小鱼猫", "🐟"],
] as const;

type Reward = { winnerId: string | null; centsA: number; centsB: number; sticker: number | null };
type RewardState = { key: string; reward: Reward | null; failed?: boolean };
const rewardRpc = supabase.rpc.bind(supabase) as unknown as (
  name: "read_daily_cat_reward" | "open_daily_cat_reward",
  args: { p_ledger: string; p_day: string },
) => Promise<{ data: Reward | null; error: unknown }>;

export function DailyCatReward({ ledgerId, date, members, userId }: {
  ledgerId: string;
  date: string;
  members: LedgerMember[];
  userId: string | null;
}) {
  const [today, setToday] = useState(getTodayShanghai);
  const [state, setState] = useState<RewardState>();
  const [opening, setOpening] = useState(false);
  const [openedKey, setOpenedKey] = useState("");
  const [openError, setOpenError] = useState("");
  const day = date >= today ? shiftDate(today, -1) : date;
  const key = ledgerId + ":" + day;
  const eligible = members.length === 2;

  useEffect(() => {
    const syncDate = () => setToday(getTodayShanghai());
    const timer = window.setInterval(syncDate, 15000);
    window.addEventListener("focus", syncDate);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", syncDate);
    };
  }, []);

  useEffect(() => {
    if (!eligible) return;
    let active = true;
    let inFlight = false;
    async function refresh() {
      if (inFlight) return;
      inFlight = true;
      try {
        const { data, error } = await rewardRpc("read_daily_cat_reward", { p_ledger: ledgerId, p_day: day });
        if (active) setState((previous) => {
          if (previous?.key === key && previous.reward?.sticker != null && (error || data?.sticker == null)) return previous;
          return { key, reward: data, failed: Boolean(error) };
        });
      } catch {
        if (active) setState((previous) => previous?.key === key && previous.reward
          ? previous : { key, reward: null, failed: true });
      } finally {
        inFlight = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 20000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [day, eligible, key, ledgerId]);

  const current = state?.key === key ? state : undefined;
  const reward = current?.reward;
  const winner = members.find((member) => member.user_id === reward?.winnerId);
  const sticker = reward?.sticker == null ? undefined : stickers[reward.sticker];

  async function open() {
    if (opening || !winner || winner.user_id !== userId) return;
    setOpening(true);
    setOpenError("");
    try {
      const { data, error } = await rewardRpc("open_daily_cat_reward", { p_ledger: ledgerId, p_day: day });
      if (error || data?.sticker == null) throw new Error("Could not open reward");
      setState((previous) => previous?.key === key ? { key, reward: data } : previous);
      setOpenedKey(key);
    } catch {
      setOpenError(key);
    } finally {
      setOpening(false);
    }
  }

  return (
    <section className="cat-reward bg-card p-4" aria-label="每日猫猫盲盒">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-techo text-lg flex items-center gap-2"><Gift size={17} aria-hidden="true" />猫猫盲盒</h2>
        <span className="text-xs text-muted-foreground">{day}</span>
      </div>
      <div className="mt-2 space-y-2 text-sm" aria-live="polite">
        {!eligible ? <p>两个人都加入后，才能参加零点复盘。</p>
          : !current ? <p>正在翻开零点复盘…</p>
          : current.failed ? <p>暂时读不到复盘，页面会自动重试。</p>
          : !reward ? <p>这天还没有结算记录。每天北京时间 00:00 结算前一天。</p>
          : !winner ? <p>两个人打平啦，这天没有盲盒。</p>
          : <p><strong>{winner.nickname}</strong> 赢得今天的猫猫盲盒！</p>}
        {reward && (
          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {members.map((member) => (
              <li key={member.user_id}>{member.nickname} {formatYuanFromCents(member.color_slot === 1 ? reward.centsA : reward.centsB)}</li>
            ))}
          </ul>
        )}
        {sticker ? (
          <div className={openedKey === key ? "cat-reward-sticker cat-reward-sticker--reveal" : "cat-reward-sticker"} data-sticker={reward?.sticker}>
            <span className="journal-cat" aria-hidden="true" /><span aria-hidden="true">{sticker[1]}</span>
            <strong>{sticker[0]}</strong>
          </div>
        ) : winner ? winner.user_id === userId ? (
          <Button type="button" className="min-h-11" onClick={open} disabled={opening}>
            <Sparkles size={16} aria-hidden="true" />{opening ? "正在拆盒…" : "拆开盲盒"}
          </Button>
        ) : <p className="text-xs text-muted-foreground">等获胜的人拆盒后，你也能看到贴纸。</p> : null}
        {openError === key && <p className="text-destructive" role="alert">拆盒失败，请再试一次。</p>}
      </div>
    </section>
  );
}
