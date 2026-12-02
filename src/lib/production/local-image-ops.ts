/**
 * Deterministic Local Image Operations (0 AI Credits — Browser Canvas 2D).
 *
 * Keeps ordinary geometric/tonal edits (`crop`, `resize`, `rotate`, `flip`,
 * `brightness_boost`) strictly offline and non-destructive, generating derived
 * data-URLs while preserving the original source image reference.
 */
import type { LocalDeterministicImageOp } from "./studio-models";

export async function runLocalDeterministicImageEdit(
  sourceUrl: string,
  op: LocalDeterministicImageOp,
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Could not decode source image for local edit."));
    el.src = sourceUrl;
  });

  const srcW = img.naturalWidth || img.width || 512;
  const srcH = img.naturalHeight || img.height || 512;
  let dstW = srcW;
  let dstH = srcH;
  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (op === "crop_square") {
    const side = Math.min(srcW, srcH);
    sx = Math.floor((srcW - side) / 2);
    sy = Math.floor((srcH - side) / 2);
    sw = side;
    sh = side;
    dstW = side;
    dstH = side;
  } else if (op === "crop_16_9") {
    const targetH = Math.min(srcH, Math.floor((srcW * 9) / 16));
    const targetW = Math.min(srcW, Math.floor((targetH * 16) / 9));
    sx = Math.floor((srcW - targetW) / 2);
    sy = Math.floor((srcH - targetH) / 2);
    sw = targetW;
    sh = targetH;
    dstW = targetW;
    dstH = targetH;
  } else if (op === "resize_half") {
    dstW = Math.max(64, Math.floor(srcW / 2));
    dstH = Math.max(64, Math.floor(srcH / 2));
  } else if (op === "rotate_90") {
    dstW = srcH;
    dstH = srcW;
  }

  const canvas = document.createElement("canvas");
  canvas.width = dstW;
  canvas.height = dstH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D Canvas unavailable");

  if (op === "brightness_boost") {
    ctx.filter = "brightness(1.15) contrast(1.05)";
  }

  if (op === "rotate_90") {
    ctx.translate(dstW / 2, dstH / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, -srcW / 2, -srcH / 2, srcW, srcH);
  } else if (op === "flip_h") {
    ctx.translate(dstW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0, dstW, dstH);
  } else if (op === "flip_v") {
    ctx.translate(0, dstH);
    ctx.scale(1, -1);
    ctx.drawImage(img, 0, 0, dstW, dstH);
  } else {
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dstW, dstH);
  }

  return {
    dataUrl: canvas.toDataURL("image/png"),
    width: dstW,
    height: dstH,
  };
}
