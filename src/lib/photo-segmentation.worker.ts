import { removeBackground } from "@imgly/background-removal";

// Real IS-Net subject segmentation; network requests only download public model/runtime files.
self.onmessage = async (event: MessageEvent<Blob>) => {
  try {
    const result = await removeBackground(event.data, {
      model: "isnet_quint8",
      device: "cpu",
      output: { format: "image/png", quality: 1 },
      progress: (key, current, total) => {
        self.postMessage({ kind: "progress", key, current, total });
      },
    });
    self.postMessage({ kind: "done", result });
  } catch {
    self.postMessage({ kind: "error" });
  }
};