import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useExpensePhoto } from "@/hooks/use-expense-photo";

const mocks = vi.hoisted(() => ({ process: vi.fn(), compress: vi.fn() }));
vi.mock("@/lib/photo-segmentation", () => ({ startPhotoSegmentation: mocks.process }));
vi.mock("@/lib/image-compress", () => ({ compressImageFile: mocks.compress }));

function deferred() {
  let resolve: (value: Blob) => void = () => {};
  let reject: (reason: Error) => void = () => {};
  const result = new Promise<Blob>((yes, no) => { resolve = yes; reject = no; });
  return { result, resolve, reject, cancel: vi.fn() };
}
const original = new File(["photo"], "original.jpg", { type: "image/jpeg" });

describe("照片处理与回退", () => {
  beforeEach(() => {
    mocks.compress.mockResolvedValue(original);
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => `blob:${Math.random()}`), revokeObjectURL: vi.fn() }));
  });
  afterEach(() => { vi.clearAllMocks(); vi.unstubAllGlobals(); });

  it("抠图期间原图可保存，完成后默认透明图，可恢复原图", async () => {
    const task = deferred();
    mocks.process.mockReturnValue(task);
    const { result } = renderHook(() => useExpensePhoto());
    act(() => { result.current.select(original); });
    expect(result.current.file).toBe(original);
    await waitFor(() => expect(mocks.process).toHaveBeenCalledOnce());
    await act(async () => { task.resolve(new Blob(["png"], { type: "image/png" })); });
    expect(result.current.file?.type).toBe("image/png");
    expect(result.current.processing).toBe(false);
    act(() => { result.current.restore(); });
    expect(result.current.file).toBe(original);
    act(() => { result.current.showCutout(); });
    expect(result.current.file?.type).toBe("image/png");
  });
  it("失败可继续使用原图", async () => {
    const task = deferred();
    mocks.process.mockReturnValue(task);
    const { result } = renderHook(() => useExpensePhoto());
    act(() => { result.current.select(original); });
    await waitFor(() => expect(mocks.process).toHaveBeenCalledOnce());
    await act(async () => { task.reject(new Error("抠图失败")); });
    expect(result.current.file).toBe(original);
    expect(result.current.processing).toBe(false);
    expect(result.current.useOriginal).toBe(true);
  });
  it("快速换图会取消前一任务，迟到结果不能覆盖新照片", async () => {
    const first = deferred();
    const second = deferred();
    mocks.process.mockReturnValueOnce(first).mockReturnValueOnce(second);
    const { result } = renderHook(() => useExpensePhoto());
    act(() => { result.current.select(original); });
    await waitFor(() => expect(mocks.process).toHaveBeenCalledTimes(1));
    const next = new File(["next"], "next.jpg", { type: "image/jpeg" });
    act(() => { result.current.select(next); });
    await waitFor(() => expect(mocks.process).toHaveBeenCalledTimes(2));
    expect(first.cancel).toHaveBeenCalledOnce();
    await act(async () => { first.resolve(new Blob(["obsolete"], { type: "image/png" })); });
    expect(result.current.file).toBe(next);
    await act(async () => { second.resolve(new Blob(["current"], { type: "image/png" })); });
    expect(result.current.file?.size).toBe(7);
  });
  it("处理时恢复原图后迟到结果不再替换原图", async () => {
    const task = deferred();
    mocks.process.mockReturnValue(task);
    const { result } = renderHook(() => useExpensePhoto());
    act(() => { result.current.select(original); });
    await waitFor(() => expect(mocks.process).toHaveBeenCalledOnce());
    act(() => { result.current.restore(); });
    await act(async () => { task.resolve(new Blob(["late"], { type: "image/png" })); });
    expect(result.current.file).toBe(original);
    expect(result.current.processing).toBe(false);
    expect(task.cancel).toHaveBeenCalledOnce();
  });
  it("关闭清理临时地址和任务，不影响原有历史图片", async () => {
    const task = deferred();
    mocks.process.mockReturnValue(task);
    const { result } = renderHook(() => useExpensePhoto());
    act(() => { result.current.reset("https://existing-photo.example/image.jpg"); });
    expect(result.current.file).toBeNull();
    act(() => { result.current.select(original); });
    await waitFor(() => expect(mocks.process).toHaveBeenCalledOnce());
    act(() => { result.current.reset(); });
    expect(result.current.file).toBeNull();
    expect(result.current.preview).toBeNull();
    expect(task.cancel).toHaveBeenCalledOnce();
    expect(URL.revokeObjectURL).not.toHaveBeenCalledWith("https://existing-photo.example/image.jpg");
  });
  it("拒绝超过20MB的照片并保留已有选择", () => {
    const { result } = renderHook(() => useExpensePhoto());
    const large = new File([], "large.jpg", { type: "image/jpeg" });
    Object.defineProperty(large, "size", { value: 20 * 1024 * 1024 + 1 });
    act(() => { result.current.reset("existing"); });
    expect(result.current.select(large)).toContain("20MB");
    expect(result.current.preview).toBe("existing");
  });
});