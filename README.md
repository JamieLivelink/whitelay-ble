# Daily guessing contest 🎮

A daily image-guessing game for running a contest with your team. Each day has one to three blurred images (the clues). Each one sharpens with every wrong guess, reveals a hint, and is scored on its own: 5 guesses each, fewer guesses score more. Scores build up over the contest on a leaderboard. Before day 1 there's a practice round that doesn't count.

The example setup is **Spritle**, a video game contest run for Nerdvember 2026: each day showed a character sprite, the console the game launched on, and the game itself. Its config, two example days and 16-bit console styling are included as a starting point.

Stack: Next.js 16 (App Router), React 19, Prisma 5 + Postgres (Neon), Tailwind 4, `sharp` for image generation. Deployed on Vercel.

## Starting a new contest

1. **Config:** edit `contest.config.ts`: name, tagline, start date, number of days, timezone, the clue types (key, label, question, placeholder) and the decoy-trap wording. See [Choosing clue types](#choosing-clue-types).
2. **Seed:** replace the example days in `prisma/seed.ts` with yours: day 0 (practice) plus days 1 to `days`, with one entry per clue key. See [Seed data](#5-seed-data).
3. **Images:** remove the examples from `sprites/originals/` and `sprites/generated/`, add yours as `sprites/originals/day-NN/<clue key>.png`, then run `npm run sprites`. See [Images](#4-images).
4. **Styling (optional):** colours and fonts are in `app/globals.css` (the `@theme` block and the `pixel-*` component classes) and `app/layout.tsx`; pixel icons are in `components/PixelIcons.tsx`. Restyle by hand, or ask Claude for a theme (e.g. "restyle this as a 1950s cinema").
5. **Database and deploy:** new database, `npx prisma migrate deploy`, `npm run seed`, deploy. See [Setup](#setup).
6. **Before day 1:** do a run-through with `DEV_DAY`, then [clear test data](#8-pre-launch-cleanup).

### Choosing clue types

Each clue key in `contest.config.ts` becomes one card per day, with its own image, 5 guesses, 4 hints and up to 100 points. One to three clues work best; the board and leaderboard adapt to the number (e.g. two clues = 200 points a day).

- Keys are stored with every guess, and name the image files and seed entries. Pick them before launch and don't rename them mid-contest.
- Clues are independent: players can solve them in any order, and solving one fully reveals its image, which may help with the others. That cross-clue help is deliberate.

## Setup

### 1. Create a database

Go to [neon.tech](https://neon.tech) (or any Postgres host), create a project, then from the dashboard grab:
- **Pooler connection string** → `DATABASE_URL`
- **Direct connection string** → `DIRECT_URL`

Use a new database for each contest. Ideally use a separate one for local testing too; otherwise anything you do locally (seeding, test guesses, deleting rows) affects the live game.

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local` with real values:
```
DATABASE_URL=postgresql://...   # pooler string
DIRECT_URL=postgresql://...     # direct string
JWT_SECRET=...                  # Run: openssl rand -base64 64
```

Also put the same connection strings in `.env` (used by the Prisma CLI and the scripts):
```
DATABASE_URL=postgresql://...
DIRECT_URL=postgresql://...
```

### 3. Run database migrations

```bash
npx prisma migrate deploy
```
This applies the migrations in `prisma/migrations/`. Use `npx prisma migrate dev --name <change>` only when you change `prisma/schema.prisma`.

### 4. Images

Each day gets a folder in `sprites/originals/` with one image per clue key (png, jpg, jpeg or webp). With the example keys:
```
sprites/originals/day-00/...             # practice day, same files
sprites/originals/day-01/character.png
sprites/originals/day-01/platform.jpg
sprites/originals/day-01/game.png
...
```

Then generate the 6 blur levels per image:
```bash
npm run sprites
```

This creates `sprites/generated/day-NN/<clue>/level-N.png` (0 = most blurred, 5 = original). Every image is scaled to 256px on its longest side first, so a big photo gets blurred as heavily as a small sprite. The script lists any missing images. Commit the generated files to git: they're bundled into the deployment.

To check how hard each image is at every blur level, build a contact sheet per day:
```bash
npm run preview-sprites -- 1 --open   # day 1, opened in Preview (omit the day number for all days)
```
This writes `sprites/previews/day-NN.png` (gitignored), with a row per clue and a column per blur level, labelled with when players see it. Look out for text (branding, logos, captions) that becomes readable too early. It warns if an original has changed since you last ran `npm run sprites`.

Each clue can be obscured by **blurring** (default) or **pixelating**. To choose, compare both for a day:
```bash
npm run preview-sprites -- 1 --compare --open
```
Then set `effect: "pixelate"` on that clue in `prisma/seed.ts` and re-run `npm run sprites`. Strengths per level are `BLUR_SIGMAS` and `PIXEL_BLOCK_SIZES` in `lib/game.ts`.

### 5. Seed data

Edit `prisma/seed.ts`: for day 0 (practice) and each day from 1 to `days`, set `clues` with one entry per clue key, each with:
- `correctAnswer`: shown when the clue is revealed
- `acceptedAnswers` (optional): other names that also count (see [Accepted answers](#accepted-answers))
- `falseName`: the decoy in the image's alt text (see [Decoy trap](#decoy-trap))
- `facts`: up to 4 hints, revealed one per wrong guess, hardest first. Don't name another clue's answer, or any of the clue's own accepted answers.
- `effect` (optional): `"blur"` (default) or `"pixelate"`, used by `npm run sprites`

The seed checks the data and refuses to run if anything is wrong (e.g. a clue key that isn't in the config, or a `falseName` that would count as correct), and warns about days missing a clue. Re-running it updates clues in place; it never deletes anything or re-scores guesses already made. It writes to whichever database `DATABASE_URL` points at.

```bash
npm run seed
```

### 6. Run locally

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) and register an account.

#### Testing a particular day

Set `DEV_DAY=N` in `.env.local` to simulate any day (0 = practice, up to `days`), then restart the dev server. The override also works on Vercel preview deployments (set `DEV_DAY` as a Preview-scoped env var), so you can test on a real deploy before launch. It is always ignored in production.

#### Resetting attempts during testing

To replay a day, clear its `GameAttempt` rows. If your test and live databases are the same, only clear your own test rows (see [Pre-launch cleanup](#8-pre-launch-cleanup) for safe SQL).

**Prisma Studio**, a local browser GUI:
```bash
npx prisma studio
```
Opens at `localhost:5555`. Go to `GameAttempt`, select the row(s), and delete.

**One-liner**, clearing **all** attempts (only before launch, or on a test database):
```bash
npx tsx -e "
import { PrismaClient } from '@prisma/client'
const p = new PrismaClient()
p.gameAttempt.deleteMany().then(r => console.log('Deleted', r.count, 'attempt(s)')).finally(() => p.\$disconnect())
"
```

Replace `deleteMany()` with `deleteMany({ where: { day: 1 } })` to clear one day, or `{ where: { day: 1, category: 'game' } }` for a single clue.

### 7. Deploy to Vercel

1. Push the repo to GitHub
2. Create a Vercel project from the repo
3. Add env vars in Vercel settings: `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`
4. Deploy: the build command `prisma generate && next build` is already configured
5. Before launch: `npx prisma migrate deploy` (uses `DATABASE_URL` from `.env`)
6. Seed: `npm run seed`

Pushing to `main` deploys to production automatically if the Vercel project is connected to the GitHub repo; otherwise run `vercel --prod` from the repo root.

### 8. Pre-launch cleanup

Before midnight on the eve of day 1, remove test data so the leaderboard starts clean. Use your database's SQL editor (e.g. Neon's **SQL Editor**) and run these one at a time. Players may already have registered for practice, so don't delete every user.

1. See who's registered:
   ```sql
   SELECT username, "createdAt", "isCheater" FROM "User" ORDER BY "createdAt";
   ```
2. Delete test accounts, attempts first (the database won't delete a user who still has attempts). Use lowercase usernames:
   ```sql
   DELETE FROM "GameAttempt" WHERE "userId" IN (SELECT id FROM "User" WHERE "usernameKey" IN ('tester', 'admin'));
   DELETE FROM "User" WHERE "usernameKey" IN ('tester', 'admin');
   ```
3. Clear any day 1+ guesses made while testing:
   ```sql
   DELETE FROM "GameAttempt" WHERE day >= 1;
   ```
4. Clear decoy-trap badges picked up while testing (the practice day never sets one):
   ```sql
   UPDATE "User" SET "isCheater" = false;
   ```

Steps 3 and 4 are only safe **before** day 1; after that they'd wipe real progress. Practice (day 0) attempts can stay, as they never count.

## Running the contest

### Adding or changing days mid-contest

- **Clue text** goes live as soon as you run `npm run seed`. No deploy needed.
- **Images** are bundled into the deployment: add the originals, run `npm run sprites`, then commit and push.
- Days can be added ahead of time safely. The API only serves today's clues, and the image route refuses future days.
- If a day has no clues, players see "NO CLUES TODAY"; if it has clues but no images, the cards show "No image yet". Aim to have each day in by the evening before (the day changes at midnight in the config's `timeZone`).
- Fixing a typo or adding an accepted answer mid-day is fine, but guesses already made aren't re-scored.

### Resetting a player's password

There's no self-service reset. To set a new password for a player:
```bash
npm run reset-password -- <username>
```
It asks for the new password twice without showing it (so it stays out of your shell history), needs at least 8 characters, and only changes the password; scores, guesses and badges are untouched. It writes to the database in `.env`. If the player has had 5 failed logins they're locked out for 15 minutes regardless, so they may need to wait before the new password works.

### Sharing a recap

To post a finished day's answers (e.g. in Slack), build an image per day with each clue's revealed image, answer and hints:
```bash
npm run recap -- --open     # every finished day so far; or name days: npm run recap -- 1 2
```
This writes `sprites/previews/recap-day-NN.png` (gitignored). Today and later days are skipped so a recap can't spoil them.

### Checking and clearing decoy-trap badges

Run these in your database's SQL editor. See who has the badge, and which day and clue they were caught on:
```sql
SELECT u.username, a.day, a.category, a.guesses
FROM "GameAttempt" a JOIN "User" u ON u.id = a."userId"
WHERE a."cheaterDetected" = true
ORDER BY a.day, u.username;
```
Day 0 rows are practice-day warnings and never set the badge.

Badges don't expire on their own. In Spritle they lasted 4 days from the player's most recent decoy guess, cleared by running the following once a day. Replace `'Europe/London'` and `DATE '2026-11-01'` with your config's `timeZone` and `startDate`. Preview who it would clear (read-only):
```sql
SELECT u.username, MAX(a.day) AS last_caught_day
FROM "User" u
LEFT JOIN "GameAttempt" a ON a."userId" = u.id AND a."cheaterDetected" AND a.day >= 1
WHERE u."isCheater"
GROUP BY u.username
HAVING COALESCE(MAX(a.day), 0) <= ((now() AT TIME ZONE 'Europe/London')::date - DATE '2026-11-01' + 1) - 4;
```
Then clear them:
```sql
UPDATE "User" u SET "isCheater" = false
WHERE u."isCheater"
  AND NOT EXISTS (
    SELECT 1 FROM "GameAttempt" a
    WHERE a."userId" = u.id AND a."cheaterDetected" AND a.day >= 1
      AND a.day > ((now() AT TIME ZONE 'Europe/London')::date - DATE '2026-11-01' + 1) - 4
  );
```
E.g. a player caught on day 3 keeps the badge on days 3–6 and is cleared from day 7. Guessing another decoy restarts their 4 days. Only the badge changes; scores and attempts are untouched.

---

## Game mechanics

- **Practice day:** before day 1 (in the config's `timeZone`), players get day 0 from the seed, so they can learn the game. Practice scores never appear on the leaderboard, and a decoy guess shows the decoy-trap message without flagging the player. After the last day the site shows a "thanks for playing" screen, and the leaderboard stays up.
- Each day has one card per clue type in `contest.config.ts`, each showing a heavily blurred image
- Each clue gets 5 guesses. Wrong guesses de-blur that image one step and reveal a hint
- Guesses are free text: any guess counts, and repeating a guess doesn't use one up
- Each clue scores 100 / 80 / 60 / 40 / 20 for guesses 1–5, or 0 if all are wrong. E.g. with three clues: one first time (100) + one second (80) + one fifth (20) = 200
- Max daily score is 100 × the number of clue types; max overall is that × `days`
- The leaderboard shows each player's total; click a player for their day-by-day scores, and hover a day for the per-clue breakdown

## Decoy trap

Each clue's `<img>` has a deliberately wrong `alt` attribute (its `falseName` in the seed). Players who inspect the page and submit a decoy from any of the day's images get the message from `decoyTrap` in `contest.config.ts`, and its badge on the leaderboard (stored as `User.isCheater`). On the practice day they only get the message. Spritle themed it as Pokérus: a "Nurse Joy : Oh my!" message about tiny life forms and a 🦠 PoKeRus? badge.

Pick decoys that are believable as a name but unlikely to be guessed honestly for that image, e.g. "robocop" for Kirby. A close relative of the answer ("raichu" for Pikachu, a rival console) can badge a player who never looked at the page source.

## Accepted answers

A guess is correct if it matches the clue's `correctAnswer` or any of its `acceptedAnswers`. Matching ignores case, spacing, punctuation and accents, so `Mega-Man`, `megaman` and `mega man` all match `mega man` without being listed. Only add genuinely different names to `acceptedAnswers`, e.g. `rockman` for `mega man` or `cloud` for `cloud strife`.

- Agree a reference (e.g. Wikipedia titles) with players up front, and use it for `correctAnswer`. In Spritle, players were told to check Wikipedia when unsure of a name.
- Add abbreviations and regional names people really use (`snes` / `super famicom`, `psx` / `ps1`).
- Decide how specific answers must be (e.g. `mario kart 64`, not just `mario kart`) and be consistent. Subtitles get typed with `:` or `-`, but punctuation is ignored anyway.
