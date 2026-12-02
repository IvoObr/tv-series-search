import { act } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// A literal, not the view's own constant. A test that advanced exactly the
// debounce would still pass if the debounce were deleted.
const LONGER_THAN_THE_DEBOUNCE_MS = 1_000;

// One call rather than a pair per file, because the pair has to be written this
// particular way and never as a bare `vi.useFakeTimers()`. See `renderApp`.
export function installFakeClock() {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });
}

export async function settleTheDebounce() {
  await act(async () => {
    vi.advanceTimersByTime(LONGER_THAN_THE_DEBOUNCE_MS);
  });
}

export async function advanceClock(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
}

// More than the two retries, so a failing request runs out of attempts.
const GAPS_TO_LET_PASS = 4;

const LONGER_THAN_A_RETRY_GAP_MS = 600;

// One jump per gap rather than one long jump. A single jump fires the first
// gap's timer and returns before the attempt after it has scheduled the next.
export async function settleTheRetries() {
  for (let gap = 0; gap < GAPS_TO_LET_PASS; gap++) {
    await advanceClock(LONGER_THAN_A_RETRY_GAP_MS);
  }
}
