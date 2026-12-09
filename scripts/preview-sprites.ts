/**
 * Build a contact sheet per day showing every level of each clue image, as players will see them:
 *   npm run preview-sprites                    # every generated day
 *   npm run preview-sprites -- 1 5             # just days 1 and 5
 *   npm run preview-sprites -- 1 --compare     # blur and pixelate side by side, to choose an effect
 *   npm run preview-sprites -- 1 --open        # and open the result (macOS)
 *
 * Normal mode reads sprites/generated/ (run `npm run sprites` first), so it shows exactly what's served.
 * --compare renders both effects straight from sprites/originals/ and marks the one set in the seed.
 * Writes sprites/previews/day-NN.png (or day-NN-compare.png), which is gitignored.
 */
import sharp from "sharp";
import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { MAX_GUESSES, type ImageEffect } from "../lib/game";
import { CATEGORIES, CATEGORY_INFO, type Category } from "../lib/categories";
import { LEVEL_COUNT, TARGET_SIZE, effectFor, levelStrength, renderLevels } from "./sprite-effects";

const ORIGINALS_DIR = path.join(process.cwd(), "sprites", "originals");
const GENERATED_DIR = path.join(process.cwd(), "sprites", "generated");
const PREVIEWS_DIR = path.join(process.cwd(), "sprites", "previews");
const IMAGE_EXT = /\.(png|jpg|jpeg|webp)$/i;
const EFFECTS: ImageEffect[] = ["blur", "pixelate"];

const CELL = TARGET_SIZE;
const GAP = 16;
const ROW_LABEL_WIDTH = 170;
const HEADER_HEIGHT = 70;
const COL_LABEL_HEIGHT = 30;
const ROW_CAPTION_HEIGHT = 22; // per-level strength under each row

interface Row {
  title: string       // e.g. "Character"
  subtitle: string    // e.g. "blur" or "pixelate ✓ in seed"
  effect: ImageEffect
  images: Buffer[] | null  // null = no image
}

const cellX = (level: number) => ROW_LABEL_WIDTH + GAP + level * (CELL + GAP);
const rowY = (row: number) => HEADER_HEIGHT + COL_LABEL_HEIGHT + row * (CELL + ROW_CAPTION_HEIGHT + GAP);

// When each level is on screen: level N is shown after N wrong guesses; the last is the reveal
function levelCaption(level: number): string {
  if (level === 0) return "start";
  if (level === LEVEL_COUNT - 1) return "revealed";
  return `after ${level} wrong${level === MAX_GUESSES - 1 ? " (last try)" : ""}`;
}

function sheetSvg(title: string, rows: Row[], width: number, height: number): string {
  const text = (x: number, y: number, s: string, size: number, fill: string, anchor = "start") =>
    `<text x="${x}" y="${y}" font-family="Menlo, monospace" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${s}</text>`;

  const parts = [
    `<rect width="100%" height="100%" fill="#0a0a26"/>`,
    `<defs><pattern id="checker" width="16" height="16" patternUnits="userSpaceOnUse">
       <rect width="16" height="16" fill="#1c1c44"/><rect width="8" height="8" fill="#26265a"/><rect x="8" y="8" width="8" height="8" fill="#26265a"/>
     </pattern></defs>`,
    text(GAP, 44, title, 28, "#ffd23f"),
  ];

  for (let level = 0; level < LEVEL_COUNT; level++) {
    parts.push(text(cellX(level) + CELL / 2, HEADER_HEIGHT + 14, `Level ${level} · ${levelCaption(level)}`, 14, "#f0f0ff", "middle"));
  }

  rows.forEach((row, i) => {
    const y = rowY(i);
    parts.push(text(GAP, y + CELL / 2 - 4, row.title, 18, "#ffd23f"));
    parts.push(text(GAP, y + CELL / 2 + 18, row.subtitle, 14, row.subtitle.includes("✓") ? "#3ddc84" : "#7a7ac8"));
    for (let level = 0; level < LEVEL_COUNT; level++) {
      parts.push(`<rect x="${cellX(level)}" y="${y}" width="${CELL}" height="${CELL}" fill="url(#checker)" stroke="#000" stroke-width="2"/>`);
      if (row.images) parts.push(text(cellX(level) + CELL / 2, y + CELL + 16, levelStrength(row.effect, level), 12, "#7a7ac8", "middle"));
    }
    if (!row.images) parts.push(text(cellX(0) + CELL / 2, y + CELL / 2, "no image yet", 16, "#ff5a5f", "middle"));
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${parts.join("")}</svg>`;
}

async function writeSheet(title: string, rows: Row[], output: string): Promise<void> {
  const width = ROW_LABEL_WIDTH + LEVEL_COUNT * (CELL + GAP) + GAP;
  const height = rowY(rows.length);
  const overlays: sharp.OverlayOptions[] = [];

  for (const [i, row] of rows.entries()) {
    for (const [level, png] of (row.images ?? []).entries()) {
      const { width: w = CELL, height: h = CELL } = await sharp(png).metadata();
      // Centre within the cell, as object-contain does in the game
      overlays.push({ input: png, left: cellX(level) + Math.round((CELL - w) / 2), top: rowY(i) + Math.round((CELL - h) / 2) });
    }
  }

  await sharp(Buffer.from(sheetSvg(title, rows, width, height))).composite(overlays).png().toFile(output);
}

function originalFor(day: string, category: Category): string | null {
  const dir = path.join(ORIGINALS_DIR, day);
  const file = fs.existsSync(dir) && fs.readdirSync(dir).find((f) => IMAGE_EXT.test(f) && path.parse(f).name === category);
  return file ? path.join(dir, file) : null;
}

// Warn if an original was changed after its generated levels, i.e. `npm run sprites` needs re-running
function isStale(day: string, category: Category): boolean {
  const original = originalFor(day, category);
  const generated = path.join(GENERATED_DIR, day, category, "level-0.png");
  if (!original || !fs.existsSync(generated)) return false;
  return fs.statSync(original).mtimeMs > fs.statSync(generated).mtimeMs;
}

// What's actually generated and served
async function generatedRows(day: string): Promise<Row[]> {
  return CATEGORIES.map((category) => {
    const dir = path.join(GENERATED_DIR, day, category);
    const effect = effectFor(day, category);
    const exists = fs.existsSync(path.join(dir, "level-0.png"));
    if (exists && isStale(day, category)) {
      console.warn(`  ⚠ ${day}/${category}: original is newer than generated levels — run npm run sprites`);
    }
    return {
      title: CATEGORY_INFO[category].label,
      subtitle: effect,
      effect,
      images: exists ? Array.from({ length: LEVEL_COUNT }, (_, l) => fs.readFileSync(path.join(dir, `level-${l}.png`))) : null,
    };
  });
}

// Both effects rendered from the originals, with the seed's current choice ticked
async function compareRows(day: string): Promise<Row[]> {
  const rows: Row[] = [];
  for (const category of CATEGORIES) {
    const original = originalFor(day, category);
    const chosen = effectFor(day, category);
    for (const effect of EFFECTS) {
      rows.push({
        title: CATEGORY_INFO[category].label,
        subtitle: effect === chosen ? `${effect} ✓ in seed` : effect,
        effect,
        images: original ? await renderLevels(original, effect) : null,
      });
    }
  }
  return rows;
}

async function main() {
  const args = process.argv.slice(2);
  const open = args.includes("--open");
  const compare = args.includes("--compare");
  const requested = args.filter((a) => /^\d+$/.test(a)).map((d) => `day-${d.padStart(2, "0")}`);

  const source = compare ? ORIGINALS_DIR : GENERATED_DIR;
  const available = fs.existsSync(source) ? fs.readdirSync(source).filter((d) => /^day-\d{2}$/.test(d)).sort() : [];
  const days = requested.length ? requested : available;

  if (days.length === 0) {
    console.log(compare
      ? "No day folders in sprites/originals/ yet."
      : "No generated sprites found. Add images to sprites/originals/ and run npm run sprites first.");
    return;
  }

  fs.mkdirSync(PREVIEWS_DIR, { recursive: true });
  const outputs: string[] = [];
  for (const day of days) {
    if (!available.includes(day)) {
      console.warn(`  ${day}: nothing ${compare ? "in sprites/originals" : "generated"} yet — skipping`);
      continue;
    }
    const title = `DAY ${day.slice(4)}${compare ? " · blur vs pixelate" : ""}`;
    const output = path.join(PREVIEWS_DIR, `${day}${compare ? "-compare" : ""}.png`);
    await writeSheet(title, compare ? await compareRows(day) : await generatedRows(day), output);
    outputs.push(output);
    console.log(`  ${path.relative(process.cwd(), output)}`);
  }

  if (open && outputs.length && process.platform === "darwin") execFile("open", outputs);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
