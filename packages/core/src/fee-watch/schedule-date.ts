/**
 * A published fee is typed into packages/core by a person, with the day they read the provider's page.
 * The daily fee watch re-reads that page. When it still shows the same figures, the fee is as good as
 * on the day of that check, so prices show that later day instead of the day it was typed in.
 */

/** What the fee watch knows about one provider's fee page. */
export interface FeePageCheck {
  /** The last time the watch read the page; it was a clean read only when `failureCount` is 0. */
  lastCheckedAt: Date | null;
  failureCount: number;
  /** The watch's first reading of the page: every later check compares against it or a newer one. */
  firstReadAt: Date | null;
  /** The newest change that is still waiting for a person, or that a person said is real. */
  lastChangeAt: Date | null;
}

/** How long after a fee was typed in the watch's first reading may come and still vouch for it. */
export const FIRST_READ_WINDOW_DAYS = 30;
const DAY = 86_400_000;

/**
 * The later day a fee can be said to be checked, or null to keep the day it was typed in.
 * `recordedOn` is that day (YYYY-MM-DD, as in PUBLISHED_PRICING).
 */
export function confirmedScheduleDate(recordedOn: string, check: FeePageCheck | undefined): Date | null {
  const recorded = Date.parse(`${recordedOn}T00:00:00Z`);
  if (!check || !Number.isFinite(recorded)) return null;
  const { lastCheckedAt, failureCount, firstReadAt, lastChangeAt } = check;
  // The last attempt failed: the page wasn't read, so it vouches for nothing.
  if (!lastCheckedAt || failureCount > 0 || !firstReadAt) return null;
  // The watch only knows the page hasn't changed since its first reading. If that came long after
  // the fee was typed in, the page could have changed in between without anyone seeing it.
  if (firstReadAt.getTime() > recorded + FIRST_READ_WINDOW_DAYS * DAY) return null;
  // A change found after the fee was typed in, unanswered or confirmed real: the typed fee may be out of date.
  // (A change found before it was typed in is the one the person was fixing.)
  if (lastChangeAt && lastChangeAt.getTime() >= recorded + DAY) return null;
  return lastCheckedAt.getTime() > recorded + DAY ? lastCheckedAt : null;
}

