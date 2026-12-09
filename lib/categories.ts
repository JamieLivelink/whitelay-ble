import { contest } from '../contest.config'

// The clues shown each day, in display order, from contest.config.ts. Each key is stored as-is in the
// database and used in API bodies, image URLs and sprite folder names.
type ClueConfig = (typeof contest.clues)[number]
export type Category = ClueConfig['key']

export const CATEGORIES: readonly Category[] = contest.clues.map((c) => c.key)

export const CATEGORY_INFO = Object.fromEntries(contest.clues.map((c) => [c.key, c])) as Record<Category, ClueConfig>

export function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value)
}
