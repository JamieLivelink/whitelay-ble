/**
 * Everything that makes one contest different from the next, apart from the clues themselves
 * (prisma/seed.ts), the images (sprites/originals/) and the styling (app/globals.css).
 * See "Starting a new contest" in the README.
 */
export const contest = {
  // Shown in the nav bar, the title screen and the browser tab
  name: 'Spritle',
  // Under the title on the login screen
  tagline: 'Guess the sprite. November daily challenge.',
  // Browser/search description
  description: 'Guess the sprite — Nerdvember daily challenge',
  // Small print at the bottom of the title screens
  footer: '© NERDVEMBER 2026',
  // Describes the contest period, e.g. on the leaderboard and the game header
  period: 'November 2026',

  // Day 1 is startDate; the contest runs for `days` days. Before day 1 players get the practice day (day 0).
  startDate: '2026-11-01', // YYYY-MM-DD
  days: 30,
  // The day changes at midnight here (IANA name, e.g. "Europe/London", "America/New_York")
  timeZone: 'Europe/London',

  // The clues players solve each day, in display order. One to three works best.
  // `key` names the clue in the seed and its image file (sprites/originals/day-NN/<key>.png);
  // don't change a key once players have made guesses with it.
  clues: [
    { key: 'character', label: 'Character', question: 'Who is this?', placeholder: 'Character name…' },
    { key: 'platform', label: 'Platform', question: 'What did the game launch on?', placeholder: 'Console or computer…' },
    { key: 'game', label: 'Game', question: 'Which game is this?', placeholder: 'Game title…' },
  ],

  // The decoy trap: each image's alt text is a wrong `falseName`. Guessing one shows this message
  // and puts the badge on the player's leaderboard row (only a message on the practice day).
  decoyTrap: {
    title: 'Nurse Joy : Oh my!',
    message: 'Hmmn you appear to have tiny life forms stuck to you. 🦠',
    practiceMessage: 'Hmmn it appears a tiny life form is trying to stick to you.',
    badge: '🦠 PoKeRus?',
    badgeTooltip: 'Picked up something catching…',
  },
} as const
