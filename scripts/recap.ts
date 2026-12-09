/**
 * Build a shareable recap image per day: each clue's revealed image, its answer and all of its hints.
 *   npm run recap                  # every finished day of the contest so far
 *   npm run recap -- 1 5           # just days 1 and 5 (0 = practice day)
 *   npm run recap -- 1 --open      # and open the result (macOS)
 *
 * Days that haven't finished yet (today and later) are skipped so a recap can't spoil them;
 * add --force to include them anyway.
 * Reads clue text from prisma/seed.ts and images from sprites/generated/, so no database access.
 * Writes sprites/previews/recap-day-NN.png (gitignored).
 */
import sharp from "sharp";
import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { getDayNumber, LAST_DAY } from "../lib/game";
import { CATEGORIES, CATEGORY_INFO } from "../lib/categories";
import { days, type ClueSeed } from "../prisma/seed";
import { contest } from "../contest.config";
import { LEVEL_COUNT, TARGET_SIZE } from "./sprite-effects";

const GENERATED_DIR = path.join(process.cwd(), "sprites", "generated");
const PREVIEWS_DIR = path.join(process.cwd(), "sprites", "previews");

const IMAGE = TARGET_SIZE;
const GAP = 24;
const PAD = 20;                      // inside each clue panel
const PANEL_WIDTH = IMAGE + PAD * 2;
const HEADER_HEIGHT = 80;
const FOOTER_HEIGHT = 40;
const FONT = "Menlo, monospace";
const HINT_SIZE = 15;
const HINT_LINE = 21;
const HINT_CHARS = Math.floor(IMAGE / (HINT_SIZE * 0.6)) - 3; // Menlo is ~0.6em wide; leave room for "1. "

const panelX = (i: number) => GAP + i * (PANEL_WIDTH + GAP);
const IMAGE_TOP = HEADER_HEIGHT + PAD + 30; // below the clue label
const ANSWER_TOP = IMAGE_TOP + IMAGE + 34;

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Same as the game's CSS `capitalize`: first letter of each word upper-cased
const capitalise = (s: string) => s.replace(/(^|\s)(\S)/g, (_, space, c) => space + c.toUpperCase());

function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

interface Panel {
  label: string
  answer: string[]   // wrapped
  hints: string[][]  // each hint wrapped
  image: Buffer | null
}

function toPanel(category: (typeof CATEGORIES)[number], clue: ClueSeed | undefined, day: string): Panel {
  const imagePath = path.join(GENERATED_DIR, day, category, `level-${LEVEL_COUNT - 1}.png`);
  return {
    label: CATEGORY_INFO[category].label.toUpperCase(),
    answer: clue ? wrap(capitalise(clue.correctAnswer), Math.floor(IMAGE / (22 * 0.6))) : ["(no clue)"],
    hints: (clue?.facts ?? []).map((f) => wrap(f, HINT_CHARS)),
    image: fs.existsSync(imagePath) ? fs.readFileSync(imagePath) : null,
  };
}

function hintsTop(panel: Panel): number {
  return ANSWER_TOP + (panel.answer.length - 1) * 28 + 36;
}

function panelHeight(panel: Panel): number {
  const hintLines = panel.hints.reduce((n, h) => n + h.length, 0);
  return hintsTop(panel) - HEADER_HEIGHT + hintLines * HINT_LINE + (panel.hints.length - 1) * 8 + PAD;
}

function recapSvg(title: string, panels: Panel[], width: number, height: number): string {
  const text = (x: number, y: number, s: string, size: number, fill: string, anchor = "start") =>
    `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${escape(s)}</text>`;

  const panelBottom = height - FOOTER_HEIGHT;
  const parts = [
    `<rect width="100%" height="100%" fill="#0a0a26"/>`,
    text(GAP, 50, title, 30, "#ffd23f"),
    text(width - GAP, 50, contest.name.toUpperCase(), 18, "#7a7ac8", "end"),
  ];

  panels.forEach((panel, i) => {
    const x = panelX(i);
    const cx = x + PANEL_WIDTH / 2;
    parts.push(`<rect x="${x}" y="${HEADER_HEIGHT}" width="${PANEL_WIDTH}" height="${panelBottom - HEADER_HEIGHT}" fill="#1c1c44" stroke="#f0f0ff" stroke-width="3"/>`);
    parts.push(text(cx, HEADER_HEIGHT + PAD + 12, panel.label, 14, "#7a7ac8", "middle"));
    parts.push(`<rect x="${x + PAD}" y="${IMAGE_TOP}" width="${IMAGE}" height="${IMAGE}" fill="#0a0a26" stroke="#000" stroke-width="2"/>`);
    if (!panel.image) parts.push(text(cx, IMAGE_TOP + IMAGE / 2, "no image", 16, "#ff5a5f", "middle"));
    panel.answer.forEach((line, l) => parts.push(text(cx, ANSWER_TOP + l * 28, line, 22, "#ffd23f", "middle")));

    let y = hintsTop(panel);
    panel.hints.forEach((lines, h) => {
      lines.forEach((line, l) => {
        parts.push(text(x + PAD, y, `${l === 0 ? `${h + 1}.` : "  "} ${line}`, HINT_SIZE, "#f0f0ff"));
        y += HINT_LINE;
      });
      y += 8;
    });
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${parts.join("")}</svg>`;
}

async function writeRecap(dayNumber: number, output: string): Promise<void> {
  const day = `day-${String(dayNumber).padStart(2, "0")}`;
  const seed = days.find((d) => d.day === dayNumber);
  const panels = CATEGORIES.map((category) => toPanel(category, seed?.clues[category], day));

  const width = panelX(panels.length);
  const height = HEADER_HEIGHT + Math.max(...panels.map(panelHeight)) + FOOTER_HEIGHT;
  const title = dayNumber === 0 ? "PRACTICE DAY · ANSWERS" : `DAY ${String(dayNumber).padStart(2, "0")} · ANSWERS`;

  const overlays: sharp.OverlayOptions[] = [];
  for (const [i, panel] of panels.entries()) {
    if (!panel.image) continue;
    const { width: w = IMAGE, height: h = IMAGE } = await sharp(panel.image).metadata();
    // Centre within the frame, as object-contain does in the game
    overlays.push({ input: panel.image, left: panelX(i) + PAD + Math.round((IMAGE - w) / 2), top: IMAGE_TOP + Math.round((IMAGE - h) / 2) });
  }

  await sharp(Buffer.from(recapSvg(title, panels, width, height))).composite(overlays).png().toFile(output);
}

async function main() {
  const args = process.argv.slice(2);
  const open = args.includes("--open");
  const force = args.includes("--force");
  const requested = args.filter((a) => /^\d+$/.test(a)).map(Number);

  // Today's day number; null means the contest is over, so every day is finished
  const today = getDayNumber();
  const finished = (d: number) => today === null || d < today;
  const lastFinished = today === null ? LAST_DAY : today - 1;
  const wanted = requested.length ? requested : Array.from({ length: Math.max(0, lastFinished) }, (_, i) => i + 1);

  if (wanted.length === 0) {
    console.log("No contest days have finished yet. Pass a day number (e.g. 0 for practice) to build one anyway.");
    return;
  }

  fs.mkdirSync(PREVIEWS_DIR, { recursive: true });
  const outputs: string[] = [];
  for (const day of wanted) {
    if (!days.some((d) => d.day === day)) {
      console.warn(`  day ${day}: not in the seed — skipping`);
      continue;
    }
    if (!finished(day) && !force) {
      console.warn(`  day ${day}: hasn't finished yet, so a recap would spoil it — skipping (add --force to include)`);
      continue;
    }
    const output = path.join(PREVIEWS_DIR, `recap-day-${String(day).padStart(2, "0")}.png`);
    await writeRecap(day, output);
    outputs.push(output);
    console.log(`  ${path.relative(process.cwd(), output)}`);
  }

  if (open && outputs.length && process.platform === "darwin") execFile("open", outputs);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
