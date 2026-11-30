import { useState } from "react";
import { BookHeart, Sparkles, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface OnboardingViewProps {
  inviteToken: string | null;
  onCreateLedger: (nickname: string) => Promise<void>;
  onJoinLedger: (token: string, nickname: string) => Promise<void>;
  onEnterDemo: () => void;
}

export function OnboardingView({
  inviteToken,
  onCreateLedger,
  onJoinLedger,
  onEnterDemo,
}: OnboardingViewProps) {
  const [nickname, setNickname] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mode, setMode] = useState<"create" | "join">(inviteToken ? "join" : "create");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const clean = nickname.trim();
    if (!clean || clean.length > 20) {
      setErrorMsg("请输入 1～20 个字的昵称");
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      if (mode === "join" && inviteToken) {
        await onJoinLedger(inviteToken, clean);
      } else {
        await onCreateLedger(clean);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "连接失败，请重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-paper px-5 py-10 flex flex-col justify-between max-w-md mx-auto">
      <div className="pt-6 space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-card border border-border shadow-xs">
            <BookHeart className="w-7 h-7 text-primary" strokeWidth={1.7} />
          </div>
          <h1 className="font-techo text-4xl tracking-wide text-foreground">两小账</h1>
          <p className="text-sm text-muted-foreground">
            {mode === "join" && inviteToken
              ? "有人邀请你加入这本双人私密手账"
              : "只属于两个人的云端手账记账本"}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-card border border-border rounded-2xl p-6 space-y-5 shadow-xs"
        >
          <div className="space-y-2">
            <label htmlFor="nickname-input" className="text-sm font-medium text-foreground block">
              {mode === "join" && inviteToken ? "输入你的昵称加入账本" : "先起一个手账昵称"}
            </label>
            <Input
              id="nickname-input"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="例如：小柚、阿桃"
              maxLength={20}
              disabled={submitting}
              className="h-11 bg-background border-border rounded-xl text-base"
              autoFocus
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg">
              {errorMsg}
            </p>
          )}

          <Button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl text-base font-medium"
          >
            {mode === "join" && inviteToken ? (
              <>
                <UserPlus className="w-4 h-4 mr-1.5" />
                {submitting ? "正在加入..." : "加入双人账本"}
              </>
            ) : (
              <>{submitting ? "正在创建..." : "创建我们的账本"}</>
            )}
          </Button>

          {inviteToken && (
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setMode(mode === "join" ? "create" : "join");
              }}
              className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors pt-1"
            >
              {mode === "join" ? "或者，自己新建一本账本" : "返回使用邀请链接加入"}
            </button>
          )}
        </form>

        <div className="text-center">
          <Button
            type="button"
            variant="ghost"
            onClick={onEnterDemo}
            className="text-muted-foreground hover:text-foreground rounded-full px-5"
          >
            <Sparkles className="w-4 h-4 mr-1.5 text-primary" />
            先体验示例账本
          </Button>
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground/80 pt-8">
        私密云端同步 · 最多两位成员 · 无需安装
      </p>
    </main>
  );
}