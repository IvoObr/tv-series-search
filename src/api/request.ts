import { REQUEST_BUDGET_MS, planRetry } from './retryPolicy';

/** `status` is null when the request never got one, as with a reset connection. */
export class RequestFailure extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null, options?: ErrorOptions) {
    super(message, options);
    this.name = 'RequestFailure';
    this.status = status;
  }
}

function budgetSpent(url: string, cause?: unknown): RequestFailure {
  return new RequestFailure(`Gave up on ${url} after ${REQUEST_BUDGET_MS}ms`, null, { cause });
}

interface Budget {
  readonly signal: AbortSignal;
  remainingMs(): number;
  /** The budget ran out, rather than the caller cancelling. */
  isSpent(): boolean;
  release(): void;
}

function openBudget(cancellation: AbortSignal | undefined): Budget {
  const controller = new AbortController();
  // A monotonic clock, so a system clock adjustment cannot stretch the ten seconds.
  const startedAt = performance.now();
  let spent = false;

  const timer = setTimeout(() => {
    spent = true;
    controller.abort();
  }, REQUEST_BUDGET_MS);

  const cancel = () => controller.abort();
  cancellation?.addEventListener('abort', cancel);
  if (cancellation?.aborted) cancel();

  return {
    signal: controller.signal,
    remainingMs: () => Math.max(0, REQUEST_BUDGET_MS - (performance.now() - startedAt)),
    isSpent: () => spent,
    release: () => {
      clearTimeout(timer);
      cancellation?.removeEventListener('abort', cancel);
      controller.abort();
    },
  };
}

function pause(ms: number, budget: Budget, url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const settle = () => {
      clearTimeout(timer);
      budget.signal.removeEventListener('abort', aborted);
    };
    const aborted = () => {
      settle();
      reject(budget.isSpent() ? budgetSpent(url) : budget.signal.reason);
    };
    const timer = setTimeout(() => {
      settle();
      resolve();
    }, ms);
    budget.signal.addEventListener('abort', aborted);
  });
}

type Attempt<T> = { value: T } | { failure: RequestFailure };

function asFailure(cause: unknown, url: string): RequestFailure {
  return cause instanceof RequestFailure
    ? cause
    : new RequestFailure(`Could not read an answer from ${url}`, null, { cause });
}

/**
 * TVMaze answers OPTIONS with a 405 carrying no CORS headers, so any request
 * that triggers a preflight fails in the browser outright. Staying simple means
 * no custom request headers and no JSON `Content-Type`, which is why nothing
 * here sets `headers`. That omission is deliberate, and it is the one thing in
 * this module that is easy to break later without noticing. Check
 * docs/tvmaze-notes.md before adding any header.
 */
async function attempt<T>(
  url: string,
  budget: Budget,
  read: (response: Response) => Promise<T>,
): Promise<Attempt<T>> {
  try {
    const response = await fetch(url, { signal: budget.signal });
    // Read inside the budget. `fetch` settles as soon as the headers land, so
    // a stalling body would otherwise be waited on with nothing on the clock.
    return { value: await read(response) };
  } catch (cause) {
    if (budget.isSpent()) throw budgetSpent(url, cause);
    // A superseded search, handed back untouched rather than as a failure.
    if (budget.signal.aborted) throw cause;
    return { failure: asFailure(cause, url) };
  }
}

/**
 * Retrying lives here rather than on the query layer. A library retry re-invokes
 * the query function, which would open a fresh ten seconds every time.
 */
export async function requestWithinBudget<T>(
  url: string,
  cancellation: AbortSignal | undefined,
  read: (response: Response) => Promise<T>,
): Promise<T> {
  const budget = openBudget(cancellation);
  try {
    for (let attemptsMade = 1; ; attemptsMade++) {
      const made = await attempt(url, budget, read);
      if ('value' in made) return made.value;

      const plan = planRetry({
        status: made.failure.status,
        attemptsMade,
        budgetRemainingMs: budget.remainingMs(),
      });
      if (!plan.retry) throw made.failure;

      await pause(plan.afterMs, budget, url);
    }
  } finally {
    budget.release();
  }
}
