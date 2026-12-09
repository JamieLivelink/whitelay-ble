// Shared image processing for generate-sprites.ts and preview-sprites.ts.
import sharp from "sharp";
import { BLUR_SIGMAS, PIXEL_BLOCK_SIZES, type ImageEffect } from "../lib/game";
import { days } from "../prisma/seed";
import type { Category } from "../lib/categories";

export const TARGET_SIZE = 256;
export const LEVEL_COUNT = BLUR_SIGMAS.length;

if (PIXEL_BLOCK_SIZES.length !== LEVEL_COUNT) {
  throw new Error("BLUR_SIGMAS and PIXEL_BLOCK_SIZES in lib/game.ts must have the same number of levels");
}

// The effect chosen for a clue in prisma/seed.ts; blur unless set otherwise.
// `day` is a folder name like "day-01".
export function effectFor(day: string, category: Category): ImageEffect {
  const dayNumber = Number(day.slice(4));
  return days.find((d) => d.day === dayNumber)?.clues[category]?.effect ?? "blur";
}

// Short description of a level's strength, e.g. "σ30" or "16px blocks"
export function levelStrength(effect: ImageEffect, level: number): string {
  if (effect === "blur") return `σ${BLUR_SIGMAS[level]}`;
  const size = PIXEL_BLOCK_SIZES[level];
  return size <= 1 ? "original" : `${size}px blocks`;
}

// Scale an original to TARGET_SIZE on its longest side, so each level's strength means the same for
// every image. Upscaling uses nearest-neighbour so pixel art stays crisp.
async function normalise(inputPath: string): Promise<{ data: Buffer; width: number; height: number }> {
  const meta = await sharp(inputPath).metadata();
  const upscaling = Math.max(meta.width ?? 0, meta.height ?? 0) < TARGET_SIZE;
  const { data, info } = await sharp(inputPath)
    .resize(TARGET_SIZE, TARGET_SIZE, { fit: "inside", kernel: upscaling ? "nearest" : "lanczos3" })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

// Render every level of an image with the given effect, as PNG buffers (level 0 = hardest).
export async function renderLevels(inputPath: string, effect: ImageEffect): Promise<Buffer[]> {
  const base = await normalise(inputPath);
  const levels: Buffer[] = [];

  for (let level = 0; level < LEVEL_COUNT; level++) {
    if (effect === "blur") {
      const sigma = BLUR_SIGMAS[level];
      levels.push(sigma > 0 ? await sharp(base.data).blur(sigma).png().toBuffer() : base.data);
      continue;
    }

    const block = PIXEL_BLOCK_SIZES[level];
    if (block <= 1) {
      levels.push(base.data);
      continue;
    }
    // Average down to one pixel per block, then scale back up with hard edges
    const small = await sharp(base.data)
      .resize(Math.max(1, Math.round(base.width / block)), Math.max(1, Math.round(base.height / block)), { fit: "fill" })
      .toBuffer();
    levels.push(await sharp(small).resize(base.width, base.height, { fit: "fill", kernel: "nearest" }).png().toBuffer());
  }
  return levels;
}
