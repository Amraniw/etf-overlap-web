// A simple limit per visitor. It lives in this server instance's memory, so it
// slows down a runaway script rather than stopping a determined attacker.
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 30;
const MAX_TRACKED = 10_000;

const visitors = new Map<string, { count: number; resetAt: number }>();

// Returns 0 when the request is fine, or how many seconds to wait.
export function secondsToWait(visitor: string, now = Date.now()): number {
  const entry = visitors.get(visitor);
  if (!entry || entry.resetAt <= now) {
    if (visitors.size >= MAX_TRACKED) {
      for (const [key, { resetAt }] of visitors) if (resetAt <= now) visitors.delete(key);
      if (visitors.size >= MAX_TRACKED) visitors.clear();
    }
    visitors.set(visitor, { count: 1, resetAt: now + WINDOW_MS });
    return 0;
  }
  entry.count += 1;
  return entry.count > MAX_REQUESTS ? Math.ceil((entry.resetAt - now) / 1000) : 0;
}
