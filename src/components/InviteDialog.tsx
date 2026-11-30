import { useState } from "react";
import { Check, Copy, RefreshCw, Share2, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LedgerMember } from "@/lib/demo-data";
import { toast } from "sonner";

interface InviteDialogProps {
  open: boolean;
  onClose: () => void;
  members: LedgerMember[];
  inviteToken: string | null;
  isDemo: boolean;
  onRegenerate: () => Promise<void>;
}

export function InviteDialog({
  open,
  onClose,
  members,
  inviteToken,
  isDemo,
  onRegenerate,
}: InviteDialogProps) {
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  if (!open) return null;

  const isFull = members.length >= 2;
  const inviteUrl =
    !isDemo && inviteToken && typeof window !== "undefined"
      ? `${window.location.origin}/?invite=${encodeURIComponent(inviteToken)}`
      : "";

  const handleCopy = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      toast.success("邀请链接已复制，发给微信里的 TA 吧");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("复制失败，请长按链接手动复制");
    }
  };

  const handleNativeShare = async () => {
    if (!inviteUrl) return;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "两小账 · 邀请你一起记账",
          text: "打开这个一次性链接，加入我们的双人私密手账",
          url: inviteUrl,
        });
        return;
      } catch {
        // User cancelled or share unsupported; fall back to copy
      }
    }
    await handleCopy();
  };

  const handleRegen = async () => {
    if (regenerating || isDemo) return;
    setRegenerating(true);
    try {
      await onRegenerate();
      toast.success("已生成新的一次性邀请链接");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "重新生成失败");
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-foreground/25 backdrop-blur-[2px] p-0 sm:p-4">
      <div className="w-full max-w-md bg-card border-t sm:border border-border rounded-t-3xl sm:rounded-2xl p-6 space-y-5 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            <h2 className="font-techo text-xl text-foreground">双人成员</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="p-1.5 rounded-full text-muted-foreground hover:bg-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-2.5">
          {members.map((m) => (
            <div
              key={m.id}
              className={`flex-1 rounded-xl px-3.5 py-2.5 border border-border flex items-center gap-2 ${
                m.color_slot === 1 ? "bg-member-a text-member-a-ink" : "bg-member-b text-member-b-ink"
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  m.color_slot === 1 ? "bg-member-a-dot" : "bg-member-b-dot"
                }`}
              />
              <span className="text-sm font-medium truncate">{m.nickname}</span>
            </div>
          ))}
          {!isFull && (
            <div className="flex-1 rounded-xl px-3.5 py-2.5 border border-dashed border-border text-muted-foreground text-sm flex items-center justify-center">
              等待另一位加入
            </div>
          )}
        </div>

        {isDemo ? (
          <p className="text-xs text-muted-foreground bg-muted px-3.5 py-3 rounded-xl">
            当前为体验示例模式。退出示例并创建真实账本后，即可生成专属一次性邀请链接发给微信好友。
          </p>
        ) : isFull ? (
          <p className="text-xs text-muted-foreground bg-muted px-3.5 py-3 rounded-xl">
            两位成员已全部加入，账本现已私密锁定，无法再通过邀请链接加入第三人。
          </p>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              以下为高熵一次性邀请链接，对方打开输入昵称后即失效，7 天内有效。
            </p>
            <div className="bg-background border border-border rounded-xl px-3 py-2.5 text-xs text-muted-foreground break-all select-all">
              {inviteUrl || "暂无可用邀请链接，请点击下方重新生成"}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Button type="button" variant="outline" onClick={handleCopy} disabled={!inviteUrl} className="rounded-xl">
                {copied ? <Check className="w-4 h-4 mr-1.5" /> : <Copy className="w-4 h-4 mr-1.5" />}
                {copied ? "已复制" : "复制链接"}
              </Button>
              <Button type="button" onClick={handleNativeShare} disabled={!inviteUrl} className="rounded-xl">
                <Share2 className="w-4 h-4 mr-1.5" />
                分享给 TA
              </Button>
            </div>
            <button
              type="button"
              onClick={handleRegen}
              disabled={regenerating}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground pt-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? "animate-spin" : ""}`} />
              重新生成链接（旧链接立即作废）
            </button>
          </div>
        )}
      </div>
    </div>
  );
}