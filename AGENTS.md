# Daily guessing contest — agent guide

A daily image-guessing contest, played internally by a team. Everything specific to one contest (name, dates, timezone, clue types, decoy-trap wording) is in `contest.config.ts`; clues are in `prisma/seed.ts` and images in `sprites/originals/`. The example setup is Spritle, a video game contest, which is why the examples and styling are gaming-themed. See "Starting a new contest" in the README.
Stack: Next.js 16 (App Router), React 19, Prisma 5 + Postgres (e.g. Neon), custom JWT cookie auth (`jose` + `bcryptjs`), Tailwind 4, `sharp` for image generation. Deployed on Vercel.

## Working in this repo

- **Next.js 16 has breaking changes from older versions.** Before touching routing, middleware/proxy, config or caching, read the relevant guide in `node_modules/next/dist/docs/` rather than relying on memory.
- Checks to run before calling work done: `npx tsc --noEmit`, `npx eslint .`, `npm run build`.
- Local testing on any date: set `DEV_DAY=N` (0 to `contest.days`) in `.env.local` and restart the dev server.
- **Day 0 is the practice day**, served before `contest.startDate` (`PRACTICE_DAY` in `lib/game.ts`). It's excluded from the leaderboard and doesn't permanently flag cheaters. Because `0` is falsy, always check `day === null`, never `!day`.
- The answer to a clue must never reach the client before that clue is finished. That covers API responses, the HTML and image metadata. The one exception is the deliberate `falseName` alt-text trap.
- Schema changes: `npx prisma migrate dev --name <change>`, then update `prisma/seed.ts`.
- Never hardcode contest details (names, dates, clue keys, number of clues or days, max scores) in components or routes: read them from `contest.config.ts`, `lib/categories.ts` (`CATEGORIES`, `CATEGORY_INFO`) or `lib/game.ts` (`LAST_DAY`, `MAX_DAY_SCORE`). Clue keys are stored as text in the database, so routes filter rows with `isCategory` and ignore keys no longer in the config.
- **UI theme** is 16-bit console styling. Colour tokens (`text-gold`, `bg-night-deep`, `text-frame-dim`…) are in the `@theme` block, and shared component classes (`pixel-window`, `pixel-inset`, `pixel-btn`, `pixel-input`, `pixel-title`) are in `app/globals.css`. Fonts: `font-display` (Press Start 2P) for headings, labels and numbers only; the default `font-sans` (Pixelify Sans) for anything people read at length. Pixel icons (hearts, coin, star, cross) are in `components/PixelIcons.tsx`. Reuse these rather than adding one-off styles.

## Design decisions

- **Clues are independent.** Each clue has its own image, 5 guesses, hints and score (100/80/60/40/20/0). Players tackle them in any order; solving one fully reveals its image, which may help with the others, and that's intentional.
- **Guesses are free text**, with no autocomplete (a list of every answer would narrow the field too much). Any guess uses up an attempt; repeats and empty guesses don't. Matching ignores case, spacing, punctuation and accents (`lib/normalise.ts`), so only genuinely different names go in `acceptedAnswers`.
- **Hints and answers are sent only once unlocked.** `/api/game/state` returns `facts.slice(0, wrongCount)` and the answer only for completed clues.
- **Concurrent guesses** are guarded with an optimistic check inside a transaction, so a double-submit can't overwrite an attempt.
- **Decoy trap:** a guess matching any clue's `falseName` flags the player. The seed rejects a decoy that would count as a correct answer for any of the day's clues.
