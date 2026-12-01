import { fitPhotoDimensions, getPhotoEncoding, MAX_PHOTO_PIXELS, MAX_UPLOAD_BYTES } from "./photo-rules";

/** Resize locally; PNG/WebP retain alpha, old JPEG uploads remain JPEG. */
export async function compressImageFile(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("无法读取这张图片，请选择 JPG、PNG 或 WebP 图片");
  }
  if (bitmap.width * bitmap.height > MAX_PHOTO_PIXELS) {
    bitmap.close();
    throw new Error("图片尺寸过大，请选择较小的图片");
  }
  const { width, height } = fitPhotoDimensions(bitmap.width, bitmap.height);
  const encoding = getPhotoEncoding(file.type);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("此浏览器无法处理图片，请换一张或更换浏览器");
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob && blob.size > MAX_UPLOAD_BYTES) reject(new Error("图片仍然过大，请选择较小的图片"));
        else if (blob) resolve(blob);
        else reject(new Error("图片压缩失败"));
      },
      encoding.type,
      0.78
    );
  });
}