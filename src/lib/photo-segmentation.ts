export function startPhotoSegmentation(image: Blob, onProgress: (message: string) => void) {
  const worker = new Worker(new URL("./photo-segmentation.worker.ts", import.meta.url), { type: "module" });
  let rejectResult: (reason: Error) => void = () => {};
  let settled = false;
  let timer: ReturnType<typeof setTimeout>;
  const result = new Promise<Blob>((resolve, reject) => {
    rejectResult = reject;
    const finish = () => {
      settled = true;
      clearTimeout(timer);
      worker.terminate();
    };
    timer = setTimeout(() => {
      finish();
      reject(new Error("抠图超时，可继续使用原图"));
    }, 180_000);
    worker.onmessage = (event: MessageEvent<{ kind: string; result?: Blob; key?: string; current?: number; total?: number }>) => {
      if (event.data.kind === "progress") {
        onProgress(event.data.key?.startsWith("fetch:") ? "正在下载本地模型…" : "正在本地抠图…");
      } else if (event.data.kind === "done" && event.data.result) {
        finish();
        resolve(event.data.result);
      } else if (event.data.kind === "error") {
        finish();
        reject(new Error("抠图失败，仍可使用原图"));
      }
    };
    worker.onerror = () => {
      finish();
      reject(new Error("此浏览器暂时无法抠图，仍可使用原图"));
    };
    worker.postMessage(image);
  });
  return {
    result,
    cancel: () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      rejectResult(new Error("已取消抠图"));
    },
  };
}