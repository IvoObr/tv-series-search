import { describe, expect, it } from 'vitest';
import { planRetry } from './retryPolicy';

/**
 * Every number here is a literal rather than the policy's own constant, since a
 * test that read the constant would still pass if it changed.
 *
 * The policy is asked about a status and nothing else, so no `Retry-After`
 * header can reach a function that is never given the response.
 */
describe('planning the next attempt', () => {
  const WHOLE_BUDGET_MS = 10_000;

  const firstAttemptCameBackWith = (status: number | null) =>
    planRetry({ status, attemptsMade: 1, budgetRemainingMs: WHOLE_BUDGET_MS });

  describe('what is worth asking again about', () => {
    it('asks again after a rate-limit response, because the limit is momentary', () => {
      expect(firstAttemptCameBackWith(429)).toEqual({ retry: true, afterMs: 500 });
    });

    it.each([500, 502, 503])('asks again after a server error (%i)', (status) => {
      expect(firstAttemptCameBackWith(status)).toEqual({ retry: true, afterMs: 500 });
    });

    it('asks again after a rejection that carries no status at all', () => {
      // A rejected request has no status to switch on, and TVMaze resets
      // connections under load, so this is a first-class case.
      expect(firstAttemptCameBackWith(null)).toEqual({ retry: true, afterMs: 500 });
    });

    it('never asks again after a not-found response, which is a real answer', () => {
      expect(firstAttemptCameBackWith(404)).toEqual({ retry: false });
    });

    it('does not ask again after a request the API refused to understand', () => {
      // Not every 4xx is a 429, and asking the same bad question again cannot help.
      expect(firstAttemptCameBackWith(400)).toEqual({ retry: false });
    });

    it('does not ask again after an answer, so a success is never re-fetched', () => {
      expect(firstAttemptCameBackWith(200)).toEqual({ retry: false });
    });
  });

  describe('when', () => {
    it('gives up once two retries have been spent', () => {
      expect(
        planRetry({ status: 429, attemptsMade: 2, budgetRemainingMs: WHOLE_BUDGET_MS }),
      ).toEqual({ retry: true, afterMs: 500 });
      expect(
        planRetry({ status: 429, attemptsMade: 3, budgetRemainingMs: WHOLE_BUDGET_MS }),
      ).toEqual({ retry: false });
    });

    it('waits the same fixed gap every time, rather than backing off further', () => {
      const gaps = [1, 2].map((attemptsMade) =>
        planRetry({ status: 503, attemptsMade, budgetRemainingMs: WHOLE_BUDGET_MS }),
      );
      expect(gaps).toEqual([
        { retry: true, afterMs: 500 },
        { retry: true, afterMs: 500 },
      ]);
    });
  });

  describe('within the one shared budget', () => {
    it('gives up rather than plan a gap the budget cannot pay for', () => {
      // 400ms is less than the gap. Waiting it out would spend the last of the
      // budget and leave the attempt it bought no time to land.
      expect(planRetry({ status: 429, attemptsMade: 1, budgetRemainingMs: 400 })).toEqual({
        retry: false,
      });
    });

    it('gives up when the budget is exactly the gap, which buys no time to answer in', () => {
      expect(planRetry({ status: 429, attemptsMade: 1, budgetRemainingMs: 500 })).toEqual({
        retry: false,
      });
    });

    it('gives up when the budget is spent, however few attempts were made', () => {
      expect(planRetry({ status: null, attemptsMade: 1, budgetRemainingMs: 0 })).toEqual({
        retry: false,
      });
    });
  });
});
