/**
 * How long one whole operation may take, however many attempts it needs. A
 * budget, not a per-attempt timeout: three ten-second timeouts would leave the
 * user waiting past thirty seconds for an error we promise at ten.
 */
export const REQUEST_BUDGET_MS = 10_000;

const MAX_ATTEMPTS = 3;

const RETRY_GAP_MS = 500;

const TOO_MANY_REQUESTS = 429;
const SERVER_ERROR_FLOOR = 500;

export interface RetryQuestion {
  /** Null for a request rejected without ever getting one, as a reset is. */
  status: number | null;
  /** Counting the attempt just reported. */
  attemptsMade: number;
  budgetRemainingMs: number;
}

export type RetryPlan = { retry: true; afterMs: number } | { retry: false };

const GIVE_UP: RetryPlan = { retry: false };

// A rate limit is momentary and a server error may be, as is a rejection with
// no status (a reset connection). A 404 or a 400 is an answer and will not
// change on a second ask.
function couldDifferNextTime(status: number | null): boolean {
  return status === null || status === TOO_MANY_REQUESTS || status >= SERVER_ERROR_FLOOR;
}

// The budget has the last word. A gap it cannot pay for would leave the attempt
// it bought no time to answer in.
export function planRetry({ status, attemptsMade, budgetRemainingMs }: RetryQuestion): RetryPlan {
  if (!couldDifferNextTime(status)) return GIVE_UP;
  if (attemptsMade >= MAX_ATTEMPTS) return GIVE_UP;
  if (budgetRemainingMs <= RETRY_GAP_MS) return GIVE_UP;

  return { retry: true, afterMs: RETRY_GAP_MS };
}
