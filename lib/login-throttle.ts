// Best-effort brute-force protection: after MAX_FAILURES failed logins for a username, lock it out for LOCKOUT_MS.
// State is in memory, so it's per serverless instance and resets on cold start. That's proportionate for an
// internal game; it slows down guessing without needing extra infrastructure.
const MAX_FAILURES = 5
const LOCKOUT_MS = 15 * 60 * 1000

const failures = new Map<string, { count: number; lockedUntil: number }>()

// Milliseconds until this username may try again, or 0 if it isn't locked.
export function lockoutRemaining(usernameKey: string): number {
  const entry = failures.get(usernameKey)
  if (!entry) return 0
  const remaining = entry.lockedUntil - Date.now()
  if (entry.lockedUntil && remaining <= 0) failures.delete(usernameKey)
  return Math.max(remaining, 0)
}

export function recordFailure(usernameKey: string): void {
  const count = (failures.get(usernameKey)?.count ?? 0) + 1
  failures.set(usernameKey, { count, lockedUntil: count >= MAX_FAILURES ? Date.now() + LOCKOUT_MS : 0 })
}

export function clearFailures(usernameKey: string): void {
  failures.delete(usernameKey)
}
