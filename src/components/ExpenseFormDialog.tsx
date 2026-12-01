import { useEffect, useRef, useState } from "react";
import { Camera, Image as ImageIcon, Loader2, RotateCcw, Scissors, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CATEGORIES, STICKERS, STICKER_GROUPS } from "@/lib/stickers";
import { useExpensePhoto } from "@/hooks/use-expense-photo";
import { formatYuanFromCents, getNowTimeShanghai, parseYuanToCents } from "@/lib/date";
import type { ExpenseRecord } from "@/lib/demo-data";

export interface ExpenseSubmitPayload {
  title: string;
  amount_cents: number;
  category: string;
  expense_date: string;
  expense_time: string;
  sticker: string | null;
  photoFile: File | null;
  removeExistingPhoto: boolean;
}

interface ExpenseFormDialogProps {
  open: boolean;
  onClose: () => void;
  selectedDate: string;
  editingExpense: ExpenseRecord | null;
  existingPhotoUrl?: string | null;
  onSubmit: (payload: ExpenseSubmitPayload) => Promise<void>;
  onDelete?: (expense: ExpenseRecord) => Promise<void>;
}

export function ExpenseFormDialog({
  open,
  onClose,
  selectedDate,
  editingExpense,
  existingPhotoUrl,
  onSubmit,
  onDelete,
}: ExpenseFormDialogProps) {
  const [title, setTitle] = useState("");
  const [amountStr, setAmountStr] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [timeStr, setTimeStr] = useState("12:00");
  const [sticker, setSticker] = useState<string | null>(null);
  const photo = useExpensePhoto();
  const { reset: resetPhoto } = photo;
  const [stickerGroup, setStickerGroup] = useState<(typeof STICKER_GROUPS)[number]>("食饮");
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const albumInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) { resetPhoto(); return; }
    setErrorMsg(null);
    setRemoveExistingPhoto(false);
    if (editingExpense) {
      setTitle(editingExpense.title);
      setAmountStr(formatYuanFromCents(editingExpense.amount_cents, false));
      setCategory(editingExpense.category);
      setTimeStr(editingExpense.expense_time);
      setSticker(editingExpense.sticker);
      resetPhoto(existingPhotoUrl ?? editingExpense.photo_preview_url ?? null);
      setStickerGroup(STICKERS.find((s) => s.id === editingExpense.sticker)?.group ?? "食饮");
    } else {
      setTitle("");
      setAmountStr("");
      setCategory(CATEGORIES[0]);
      setTimeStr(getNowTimeShanghai());
      setSticker(null);
      resetPhoto();
      setStickerGroup("食饮");
    }
  }, [open, editingExpense, existingPhotoUrl, resetPhoto]);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const error = photo.select(file);
    setErrorMsg(error);
    if (!error) setRemoveExistingPhoto(false);
    e.target.value = "";
  };

  const handleRemovePhoto = () => {
    resetPhoto();
    setRemoveExistingPhoto(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || deleting) return;

    const cleanTitle = title.trim();
    if (!cleanTitle || cleanTitle.length > 60) {
      setErrorMsg("请填写项目名称（1～60字）");
      return;
    }
    const cents = parseYuanToCents(amountStr);
    if (cents === null) {
      setErrorMsg("请输入正确的金额（大于 0，最多两位小数）");
      return;
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr)) {
      setErrorMsg("请选择正确的时间");
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    if (photo.processing) photo.restore();
    else photo.stop();
    try {
      await onSubmit({
        title: cleanTitle,
        amount_cents: cents,
        category,
        expense_date: editingExpense ? editingExpense.expense_date : selectedDate,
        expense_time: timeStr,
        sticker,
        photoFile: photo.file,
        removeExistingPhoto,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "保存失败，请点击重试");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingExpense || !onDelete || deleting || submitting) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      await onDelete(editingExpense);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "删除失败，请重试");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-foreground/25 backdrop-blur-[2px]">
      <div role="dialog" aria-modal="true" aria-label={editingExpense ? "修改这笔账" : "记一笔"} className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-card border-t sm:border border-border rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-techo text-2xl text-foreground">
            {editingExpense ? "修改这笔账" : "记一笔"}
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={submitting || deleting}
            onClick={onClose}
            aria-label="关闭"
            className="p-1.5 rounded-full text-muted-foreground hover:bg-muted"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1.5">
              <label className="text-xs text-muted-foreground">项目名称</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：冰美式、晚饭"
                maxLength={60}
                disabled={submitting}
                className="h-11 rounded-xl bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">时间</label>
              <Input
                type="time"
                value={timeStr}
                onChange={(e) => setTimeStr(e.target.value)}
                disabled={submitting}
                className="h-11 rounded-xl bg-background px-2.5 price-num"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground">金额（人民币）</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-medium text-muted-foreground">
                ¥
              </span>
              <Input
                type="text"
                inputMode="decimal"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0.00"
                disabled={submitting}
                className="h-12 pl-8 text-xl font-semibold price-num rounded-xl bg-background"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground">分类</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                    category === cat
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-foreground border-border hover:bg-muted"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground">手账贴纸（可选）</label>
            <div className="flex gap-1" aria-label="贴纸分组">
              {STICKER_GROUPS.map((group) => (
                <Button key={group} type="button" variant={stickerGroup === group ? "secondary" : "ghost"} size="sm" aria-pressed={stickerGroup === group} onClick={() => setStickerGroup(group)} className="flex-1 text-xs" disabled={submitting || deleting}>{group}</Button>
              ))}
            </div>
            <div className="grid grid-cols-5 gap-1.5 max-h-52 overflow-y-auto py-1">
              {STICKERS.filter((s) => s.group === stickerGroup).map((s) => {
                const active = sticker === s.id;
                return (
                  <Button
                    key={s.id}
                    type="button"
                    variant="ghost"
                    aria-label={s.label}
                    aria-pressed={active}
                    disabled={submitting || deleting}
                    onClick={() => setSticker(active ? null : s.id)}
                    title={s.label}
                    className={`flex h-16 flex-col gap-0 items-center justify-center px-1 py-1.5 rounded-lg border text-center transition-all ${
                      active
                        ? "bg-accent border-primary scale-105"
                        : "bg-background border-border/70 hover:bg-muted"
                    }`}
                  >
                    <span className="sticker-art text-2xl leading-none">{s.emoji}</span>
                    <span className="text-[10px] text-muted-foreground mt-1">{s.label}</span>
                  </Button>
                );
              })}
            </div>
            {sticker && (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>已选：{STICKERS.find((s) => s.id === sticker)?.emoji} {STICKERS.find((s) => s.id === sticker)?.label}</span>
                <Button type="button" variant="ghost" size="sm" disabled={submitting || deleting} onClick={() => setSticker(null)}>清除</Button>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">照片（可选，自动压缩）</label>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
              disabled={submitting || deleting}
            />
            <input
              ref={albumInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              disabled={submitting || deleting}
            />
            {photo.preview ? (
              <div className="space-y-2">
              <div className="relative w-36 h-36 rounded-lg overflow-hidden border border-border transparency-grid">
                <img src={photo.preview} alt="消费照片预览" className="w-full h-full object-contain" />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={submitting || deleting}
                  onClick={handleRemovePhoto}
                  aria-label="移除照片"
                  className="absolute top-1 right-1 w-6 h-6 rounded-full bg-foreground/70 text-background flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
              {photo.hasOriginal && (
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" disabled={submitting || deleting || photo.useOriginal} onClick={photo.restore} className="text-xs"><RotateCcw className="w-3.5 h-3.5" />{photo.processing ? "使用原图保存" : "恢复原图"}</Button>
                  {!photo.processing && photo.useOriginal && <Button type="button" size="sm" variant="outline" disabled={submitting || deleting} onClick={photo.showCutout} className="text-xs"><Scissors className="w-3.5 h-3.5" />{photo.hasCutout ? "使用抠图" : "重新抠图"}</Button>}
                  <Button type="button" size="sm" variant="ghost" disabled={submitting || deleting} onClick={() => albumInputRef.current?.click()} className="text-xs"><ImageIcon className="w-3.5 h-3.5" />换一张</Button>
                </div>
              )}
              {photo.message && <p role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">{photo.processing && <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none shrink-0" />}{photo.message}</p>}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => cameraInputRef.current?.click()}
                  className="rounded-xl h-10 text-xs"
                >
                  <Camera className="w-4 h-4 mr-1.5" />
                  拍照
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => albumInputRef.current?.click()}
                  className="rounded-xl h-10 text-xs"
                >
                  <ImageIcon className="w-4 h-4 mr-1.5" />
                  从相册选择
                </Button>
              </div>
            )}
          </div>

          {errorMsg && (
            <p className="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg">
              {errorMsg}
            </p>
          )}

          <div className="flex gap-2.5 pt-2">
            {editingExpense && onDelete && (
              <Button
                type="button"
                variant="outline"
                onClick={handleDelete}
                disabled={deleting || submitting}
                className="rounded-xl h-11 px-4 text-destructive border-destructive/30 hover:bg-destructive/10"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
            <Button type="submit" disabled={submitting || deleting} className="flex-1 h-11 rounded-xl text-base">
              {submitting ? "正在保存..." : errorMsg ? "重试保存" : photo.processing ? "直接保存原图" : editingExpense ? "保存修改" : "记下来"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}