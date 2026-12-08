"use client";

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Raw camera/gallery images can be several MB, which is slow to upload on a
// clinic's connection and risks exceeding a server size cap. Downscale to a
// reasonable max dimension before storing it.
//
// JPEG has no transparency, so forcing it onto a logo with a transparent
// background would bake in an opaque fill behind it. Default to PNG (lossless,
// keeps transparency) and only use JPEG for photos, which don't need it and
// benefit from the smaller file size.
export function compressImage(
  dataUrl: string,
  maxDim = 1600,
  quality = 0.75,
  format: "image/png" | "image/jpeg" = "image/png"
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      if (format === "image/jpeg") {
        // JPEG has no alpha channel — fill white first so transparent source
        // pixels don't render as black.
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL(format, format === "image/jpeg" ? quality : undefined));
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}
