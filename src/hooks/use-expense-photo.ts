import { useCallback, useEffect, useRef, useState } from "react";
import { compressImageFile } from "@/lib/image-compress";
import { MAX_PHOTO_BYTES, PhotoRequestGate } from "@/lib/photo-rules";
import { startPhotoSegmentation } from "@/lib/photo-segmentation";

export function useExpensePhoto() {
  const [original, setOriginal] = useState<File | null>(null);
  const [cutout, setCutout] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null);
  const [useOriginal, setUseOriginal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const gate = useRef(new PhotoRequestGate());
  const cancel = useRef<(() => void) | null>(null);
  const urls = useRef(new Set<string>());

  const stop = useCallback(() => {
    gate.current.next();
    cancel.current?.();
    cancel.current = null;
  }, []);
  const dispose = useCallback(() => {
    stop();
    for (const url of urls.current) URL.revokeObjectURL(url);
    urls.current.clear();
  }, [stop]);
  useEffect(() => dispose, [dispose]);

  const reset = useCallback((existingUrl: string | null = null) => {
    dispose();
    setOriginal(null);
    setCutout(null);
    setOriginalUrl(existingUrl);
    setCutoutUrl(null);
    setUseOriginal(false);
    setProcessing(false);
    setMessage(null);
  }, [dispose]);

  const process = async (file: File) => {
    stop();
    const revision = gate.current.next();
    setProcessing(true);
    setUseOriginal(false);
    setMessage("正在准备图片…");
    try {
      const smallImage = await compressImageFile(file);
      if (!gate.current.isCurrent(revision)) return;
      const task = startPhotoSegmentation(smallImage, (text) => {
        if (gate.current.isCurrent(revision)) setMessage(text);
      });
      cancel.current = task.cancel;
      setMessage("正在本地抠图…");
      const blob = await task.result;
      if (!gate.current.isCurrent(revision)) return;
      const result = new File([blob], "subject.png", { type: "image/png" });
      const url = URL.createObjectURL(result);
      urls.current.add(url);
      setCutout(result);
      setCutoutUrl(url);
      setMessage(null);
    } catch (error) {
      if (!gate.current.isCurrent(revision)) return;
      setUseOriginal(true);
      setMessage(error instanceof Error ? error.message : "抠图失败，仍可使用原图");
    } finally {
      if (gate.current.isCurrent(revision)) {
        cancel.current = null;
        setProcessing(false);
      }
    }
  };

  const select = (file: File) => {
    if (!file.type.startsWith("image/")) return "请选择图片文件";
    if (file.size > MAX_PHOTO_BYTES) return "图片文件过大，请选择 20MB 以内的图片";
    reset();
    const url = URL.createObjectURL(file);
    urls.current.add(url);
    setOriginal(file);
    setOriginalUrl(url);
    void process(file);
    return null;
  };
  const restore = () => {
    stop();
    setUseOriginal(true);
    setProcessing(false);
    setMessage(null);
  };
  const showCutout = () => {
    if (cutout) setUseOriginal(false);
    else if (original) void process(original);
  };
  return {
    file: !useOriginal && cutout ? cutout : original,
    preview: !useOriginal && cutoutUrl ? cutoutUrl : originalUrl,
    hasOriginal: Boolean(original), hasCutout: Boolean(cutout),
    useOriginal, processing, message, select, reset, restore, showCutout, stop,
  };
}