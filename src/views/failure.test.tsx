import { act, screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { SEARCH_SHOWS_URL } from '../api/tvmaze';
import type { SearchResult } from '../api/types';
import { server } from '../test/server';
import { advanceClock, installFakeClock, settleTheRetries } from '../test/clock';
import { goOffline } from '../test/connectivity';
import { makeSearchResults, makeShow } from '../test/fixtures';
import {
  failSearchesUntilRecovered,
  failShowsUntilRecovered,
  holdSearch,
  recordSearches,
  serveMissingShow,
  serveNonsenseForSearches,
  serveShow,
} from '../test/http';
import { renderApp } from '../test/renderApp';

// The budget is measured in attempt time, so this test ends each attempt itself.
function failSearchesOnCue(): { failTheAttemptInFlight: () => Promise<void> } {
  const inFlight: Array<() => void> = [];

  server.use(
    http.get(SEARCH_SHOWS_URL, async () => {
      await new Promise<void>((resolve) => inFlight.push(resolve));
      return HttpResponse.error();
    }),
  );

  return {
    failTheAttemptInFlight: () =>
      act(async () => {
        const fail = inFlight.shift();
        if (!fail) throw new Error('No attempt is in flight to fail');
        fail();
      }),
  };
}

// The `Retry-After` is a deliberate trap. A retry that honoured it would hold
// the user two minutes inside a ten-second promise.
function rateLimitTheFirstSearch(results: SearchResult[]): void {
  let attempts = 0;
  server.use(
    http.get(SEARCH_SHOWS_URL, () => {
      attempts += 1;
      return attempts === 1
        ? new HttpResponse(null, { status: 429, headers: { 'Retry-After': '120' } })
        : HttpResponse.json(results);
    }),
  );
}

// A 200 promising JSON with a body cut short, so it fails on the way to being read.
function breakTheFirstSearchBody(results: SearchResult[]): void {
  let attempts = 0;
  server.use(
    http.get(SEARCH_SHOWS_URL, () => {
      attempts += 1;
      return attempts === 1
        ? new HttpResponse('{"incomplete":', { headers: { 'Content-Type': 'application/json' } })
        : HttpResponse.json(results);
    }),
  );
}

installFakeClock();

describe('when a request fails', () => {
  describe('the Search View', () => {
    it('renders an error state offering to try again', async () => {
      failSearchesUntilRecovered([]);

      renderApp('/?q=girls');
      await settleTheRetries();

      const failure = await screen.findByRole('alert');
      expect(failure).toHaveTextContent(/could not be reached/i);
      expect(screen.getByRole('button', { name: /retry/i })).toBeVisible();
    });

    it('recovers and renders the search results when the user retries', async () => {
      const theApiRecovers = failSearchesUntilRecovered(
        makeSearchResults(makeShow({ name: 'Girls' })),
      );

      const { user } = renderApp('/?q=girls');
      await settleTheRetries();
      await screen.findByRole('alert');

      theApiRecovers();
      await user.click(screen.getByRole('button', { name: /retry/i }));

      expect(await screen.findByText('Girls')).toBeVisible();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('the Detail View', () => {
    it("renders an error state offering to try again, in the show's own place", async () => {
      failShowsUntilRecovered(makeShow({ id: 139, name: 'Girls' }));

      renderApp('/shows/139');
      await settleTheRetries();

      const failure = await screen.findByRole('alert');
      expect(failure).toHaveTextContent(/could not be reached/i);
      expect(screen.getByRole('button', { name: /retry/i })).toBeVisible();
      expect(screen.getByRole('main')).toContainElement(failure);
    });

    it('recovers and renders the show when the user retries', async () => {
      const theApiRecovers = failShowsUntilRecovered(makeShow({ id: 139, name: 'Girls' }));

      const { user } = renderApp('/shows/139');
      await settleTheRetries();
      await screen.findByRole('alert');

      theApiRecovers();
      await user.click(screen.getByRole('button', { name: /retry/i }));

      expect(await screen.findByRole('heading', { name: 'Girls', level: 1 })).toBeVisible();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  it('asks only once for a show that does not exist, and calls it not found', async () => {
    const askedForShowIds = serveMissingShow();

    renderApp('/shows/99999999');
    expect(await screen.findByText(/no show with that identifier/i)).toBeVisible();
    // Long enough for two retries to have come and gone, had any been planned.
    await settleTheRetries();

    expect(askedForShowIds).toEqual(['99999999']);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('retries a response that fails on the way to being read, not just a failing status', async () => {
    breakTheFirstSearchBody(makeSearchResults(makeShow({ name: 'Girls' })));

    renderApp('/?q=girls');
    await settleTheRetries();

    expect(await screen.findByText('Girls')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('rides out a rate limit on its own, at its own fixed pace', async () => {
    rateLimitTheFirstSearch(makeSearchResults(makeShow({ name: 'Girls' })));

    renderApp('/?q=girls');
    // Long enough for the fixed gaps and nowhere near the two minutes the header
    // asks for. A retry that read it would still be waiting.
    await settleTheRetries();

    expect(await screen.findByText('Girls')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  describe('the ten-second budget', () => {
    it('abandons a request that never answers, and offers to try again', async () => {
      holdSearch(makeSearchResults(makeShow({ name: 'Girls' })));

      renderApp('/?q=girls');
      await advanceClock(10_000);

      expect(await screen.findByRole('alert')).toHaveTextContent(/could not be reached/i);
      expect(screen.getByRole('button', { name: /retry/i })).toBeVisible();
      expect(screen.queryByText(/your connection seems slow/i)).not.toBeInTheDocument();
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('spans every attempt together, so retries cannot stretch the wait', async () => {
      const { failTheAttemptInFlight } = failSearchesOnCue();

      renderApp('/?q=girls');

      // Two attempts of four seconds each with the gap after both — nine seconds
      // spent, a third in flight. A per-attempt timeout would promise nineteen.
      for (let attempt = 0; attempt < 2; attempt++) {
        await advanceClock(4_000);
        await failTheAttemptInFlight();
        await advanceClock(600);
      }

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();

      // Ten seconds from the first attempt, not from the third.
      await advanceClock(800);

      expect(await screen.findByRole('alert')).toHaveTextContent(/could not be reached/i);
    });
  });
});

// The request was fine. The view threw while rendering what arrived.
describe('when a view throws while rendering', () => {
  it('is caught by the application, rather than leaving a blank page', async () => {
    serveNonsenseForSearches();

    renderApp('/?q=girls');

    expect(await screen.findByRole('heading', { name: /something went wrong/i })).toBeVisible();
    expect(screen.getByRole('button', { name: /reload the page/i })).toBeVisible();
  });
});

describe('when the browser reports itself offline', () => {
  it('says so, and asks the API nothing at all', async () => {
    const queries = recordSearches(makeSearchResults(makeShow({ name: 'Girls' })));
    goOffline();

    renderApp('/?q=girls');
    // Well past every rung and past the budget. A request never issued cannot be slow.
    await advanceClock(10_000);

    expect(screen.getByText(/offline/i)).toBeVisible();
    expect(queries).toEqual([]);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('status', { name: /loading search results/i }),
    ).not.toBeInTheDocument();
  });

  it('says so on the Detail View too, and asks for no show', async () => {
    const askedForShowIds = serveShow(makeShow({ id: 139, name: 'Girls' }));
    goOffline();

    renderApp('/shows/139');
    await advanceClock(10_000);

    expect(screen.getByText(/offline/i)).toBeVisible();
    expect(askedForShowIds).toEqual([]);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
