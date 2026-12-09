/**
 * Seed the daily clues. Safe to re-run: each clue is updated in place.
 * Run: npm run seed
 *
 * Each day has one clue per clue type in contest.config.ts (here: character, platform, game), each with
 * its own image in sprites/originals/day-NN/<key>.png. Day 0 is the practice day, served before day 1.
 *
 * Each clue needs:
 *   correctAnswer:   the name shown when the clue is revealed (always accepted)
 *   acceptedAnswers: optional other names that also count as correct. Case, spacing, punctuation and
 *                    accents are ignored when comparing, so only list genuinely different names
 *                    ("rockman" for "mega man", "n64" for "nintendo 64"), not spelling variants.
 *   falseName:       plausible but wrong name — the alt-text trap for this clue's image
 *   facts:           up to 4 hints, revealed one per wrong guess, hardest first. Avoid naming another
 *                    clue's answer (e.g. character hints shouldn't mention the game title).
 *   effect:          optional "blur" (default) or "pixelate": how the image is obscured. Used by
 *                    `npm run sprites`, not stored in the DB, so re-run that after changing it.
 *                    `npm run preview-sprites -- <day> --compare` shows both side by side.
 *
 * The two days below are examples: replace them with your own.
 */
import { PrismaClient } from "@prisma/client";
import { normalise } from "../lib/normalise";
import { CATEGORIES, isCategory, type Category } from "../lib/categories";
import { LAST_DAY, type ImageEffect } from "../lib/game";

export interface ClueSeed {
  correctAnswer: string;
  acceptedAnswers?: string[];
  falseName: string;
  facts: string[];
  effect?: ImageEffect;
}

// One entry per clue key in contest.config.ts. Missing clues are allowed while content is being
// written (the seed warns about them), but every day needs all of them before launch.
export interface DaySeed {
  day: number;
  clues: Partial<Record<Category, ClueSeed>>;
}

export const days: DaySeed[] = [
  {
    day: 0,
    clues: {
      character: {
        correctAnswer: "red",
        acceptedAnswers: ["red bird"],
        falseName: "blue",
        facts: [
          "Has a short temper",
          "Can't fly",
          "Lives on the outskirts of Bird Island",
          "Doesn't like the evil green piggies",
        ],
      },
      platform: {
        correctAnswer: "iPhone",
        acceptedAnswers: ["ios", "android", "mobile"],
        effect: "pixelate",
        falseName: "nokia 3310",
        facts: [
          "First released in the US on 29 June 2007",
          "Wasn't initially aimed at business users, where BlackBerry and IBM were focused",
          "Combined existing technology with a big leap in usability",
          "Marginally more successful than the Newton, an earlier touchscreen device from the same maker",
        ],
      },
      game: {
        correctAnswer: "angry birds",
        effect: "pixelate",
        falseName: "infinity blade",
        facts: [
          "Released in 2009",
          "A physics puzzle game",
          "Grew into a media franchise, including TV series, books, theme parks and feature films",
          "Control a slingshot via the touchscreen to save some eggs",
        ],
      },
    },
  },
  {
    day: 1,
    clues: {
      character: {
        correctAnswer: "luigi",
        falseName: "robocop",
        facts: [
          "His image took on a very different meaning in December 2024",
          "First appeared in the 1983 arcade game Mario Bros.",
          'Nintendo declared 2013 his "Year"',
          "Starred in a GameCube launch title hunting ghosts with a vacuum",
        ],
      },
      platform: {
        correctAnswer: "nintendo 64",
        acceptedAnswers: ["n64", "ultra 64"],
        effect: "pixelate",
        falseName: "macintosh",
        facts: [
          "Launched in Japan in June 1996",
          "An Expansion Pak added 4MB of extra RAM",
          "Stuck with cartridges while its rivals moved to CDs",
          "Its controller put an analogue stick in the middle prong",
        ],
      },
      game: {
        correctAnswer: "mario kart 64",
        acceptedAnswers: ["mk64"],
        effect: "pixelate",
        falseName: "star wing",
        facts: [
          "Released in Japan in December 1996",
          "The second entry in its series",
          "Supported four-player split-screen",
          "Introduced the dreaded spiny blue shell",
        ],
      },
    },
  },
];

function cluesOf(day: DaySeed) {
  return CATEGORIES.flatMap((category) => {
    const clue = day.clues[category];
    return clue ? [{ category, ...clue }] : [];
  });
}

// Check everything before writing anything, so a typo can't leave the DB half-seeded.
function validate() {
  const problems: string[] = [];
  const incomplete: string[] = [];

  for (const day of days) {
    const unknown = Object.keys(day.clues).filter((key) => !isCategory(key));
    if (unknown.length)
      problems.push(
        `Day ${day.day}: ${unknown.join(", ")} isn't a clue in contest.config.ts (expected ${CATEGORIES.join(", ")})`,
      );

    const clues = cluesOf(day);
    const missing = CATEGORIES.filter((c) => !day.clues[c]);
    if (missing.length)
      incomplete.push(`Day ${day.day}: no ${missing.join(" or ")} clue`);

    for (const {
      category,
      correctAnswer,
      acceptedAnswers = [],
      facts,
    } of clues) {
      const where = `Day ${day.day} ${category}`;
      const answers = [correctAnswer, ...acceptedAnswers];
      if (answers.some((a) => !normalise(a)))
        problems.push(`${where}: has an empty answer`);
      if (facts.length > 4)
        problems.push(
          `${where}: has ${facts.length} facts — only 4 can ever be shown`,
        );
      // A decoy from any of the day's images must not count as a correct answer for any of its clues,
      // or players who type it honestly would be flagged as cheaters
      for (const other of clues) {
        if (answers.some((a) => normalise(a) === normalise(other.falseName))) {
          problems.push(
            `${where}: "${other.falseName}" (the ${other.category} decoy) would count as correct`,
          );
        }
      }
    }
  }

  const dayNumbers = days.map((d) => d.day);
  if (new Set(dayNumbers).size !== dayNumbers.length)
    problems.push("Duplicate day numbers");
  if (dayNumbers.some((d) => d < 0 || d > LAST_DAY))
    problems.push(
      `Day numbers must be 0 (practice) to ${LAST_DAY} (days in contest.config.ts)`,
    );

  if (problems.length) {
    console.error("Seed data has problems:\n  " + problems.join("\n  "));
    process.exit(1);
  }
  if (incomplete.length) {
    console.warn(
      `Warning: ${incomplete.length} day(s) are missing clues (fine for testing, not for launch):`,
    );
    console.warn("  " + incomplete.join("\n  ") + "\n");
  }
}

async function main() {
  validate();
  const prisma = new PrismaClient();
  console.log("Seeding DailyClue records…");

  try {
    for (const day of days) {
      const clues = cluesOf(day);
      // effect only affects image generation (npm run sprites), so it isn't stored
      for (const {
        category,
        correctAnswer,
        acceptedAnswers = [],
        falseName,
        facts,
      } of clues) {
        const data = { correctAnswer, acceptedAnswers, falseName, facts };
        await prisma.dailyClue.upsert({
          where: { day_category: { day: day.day, category } },
          update: data,
          create: { day: day.day, category, ...data },
        });
      }
      console.log(
        `  Day ${day.day}: ${clues.map((c) => c.correctAnswer).join(" / ")}`,
      );
    }
    console.log("Done.");
  } finally {
    await prisma.$disconnect();
  }
}

// Only write to the DB when run directly (npm run seed), not when imported by the sprite scripts
if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
