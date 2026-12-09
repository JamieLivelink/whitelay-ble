/**
 * Run after adding or changing images in sprites/originals/:
 *   npm run sprites
 *
 * Expects one folder per day, holding one image per clue key in contest.config.ts, e.g.:
 *   sprites/originals/day-01/character.png
 *   sprites/originals/day-01/platform.jpg
 * (png, jpg, jpeg or webp)
 *
 * Generates 6 levels for each into sprites/generated/day-NN/<category>/level-N.png
 * (level 0 = hardest, level 5 = original). Each clue is blurred by default, or pixelated if its
 * `effect` in prisma/seed.ts is "pixelate". Strengths are in lib/game.ts; processing is in sprite-effects.ts.
 *
 * Every image is first scaled to 256px on its longest side, so a given strength obscures a large
 * photo as much as a small sprite.
 */
import sharp from "sharp";
import fs from "fs";
import path from "path";
import { CATEGORIES } from "../lib/categories";
import { TARGET_SIZE, LEVEL_COUNT, effectFor, renderLevels } from "./sprite-effects";

const ORIGINALS_DIR = path.join(process.cwd(), "sprites", "originals");
const GENERATED_DIR = path.join(process.cwd(), "sprites", "generated");
const IMAGE_EXT = /\.(png|jpg|jpeg|webp)$/i;

async function main() {
  if (!fs.existsSync(ORIGINALS_DIR)) {
    console.error("sprites/originals/ does not exist. Add your images first.");
    process.exit(1);
  }

  const days = fs
    .readdirSync(ORIGINALS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^day-\d{2}$/.test(d.name))
    .map((d) => d.name)
    .sort();

  if (days.length === 0) {
    console.log(`No day folders found in sprites/originals/. Expected e.g. day-01/${CATEGORIES[0]}.png`);
    return;
  }

  const missing: string[] = [];

  for (const day of days) {
    const files = fs.readdirSync(path.join(ORIGINALS_DIR, day)).filter((f) => IMAGE_EXT.test(f));

    for (const category of CATEGORIES) {
      const file = files.find((f) => path.parse(f).name === category);
      if (!file) {
        missing.push(`${day}/${category}`);
        continue;
      }

      const inputPath = path.join(ORIGINALS_DIR, day, file);
      const input = await sharp(inputPath).metadata();
      const effect = effectFor(day, category);
      const outputDir = path.join(GENERATED_DIR, day, category);
      fs.mkdirSync(outputDir, { recursive: true });

      const levels = await renderLevels(inputPath, effect);
      for (const [level, png] of levels.entries()) {
        fs.writeFileSync(path.join(outputDir, `level-${level}.png`), png);
      }
      console.log(`  ${day}/${category} (${input.width}×${input.height} → ≤${TARGET_SIZE}px, ${effect}, ${LEVEL_COUNT} levels)`);
    }
  }

  if (missing.length) {
    console.warn(`\nMissing images (these clues will show "Image unavailable"):\n  ${missing.join("\n  ")}`);
  }
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
