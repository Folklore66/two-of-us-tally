export const MAX_PHOTO_BYTES = 20 * 1024 * 1024;
export const MAX_PHOTO_PIXELS = 48_000_000;
export const MAX_PHOTO_SIDE = 1080;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export function getPhotoEncoding(type: string) {
  return type === "image/png" || type === "image/webp"
    ? { type: "image/png", extension: "png" }
    : { type: "image/jpeg", extension: "jpg" };
}

export function fitPhotoDimensions(width: number, height: number) {
  const ratio = Math.min(1, MAX_PHOTO_SIDE / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) };
}

// Invalidating before cancellation makes late completions harmless, even on rapid reselection.
export class PhotoRequestGate {
  private revision = 0;
  next() { return ++this.revision; }
  isCurrent(revision: number) { return revision === this.revision; }
}