import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeSearchResults, makeShow } from '../test/fixtures';
import { settleTheDebounce, installFakeClock } from '../test/clock';
import { HttpResponse, http } from 'msw';
import { SEARCH_SHOWS_URL } from '../api/tvmaze';
import type { SearchResult } from '../api/types';
import { recordSearches } from '../test/http';
import { server } from '../test/server';
import { renderApp } from '../test/renderApp';

// Nothing ever answers, so the array stays empty unless the query layer aborted.
function recordCancelledSearches(theQueryThatLands: string, results: SearchResult[]): string[] {
  const cancelled: string[] = [];
  server.use(
    http.get(SEARCH_SHOWS_URL, async ({ request }) => {
      const asked = new URL(request.url).searchParams.get('q') ?? '';
      if (asked !== theQueryThatLands) {
        request.signal.addEventListener('abort', () => cancelled.push(asked));
        await new Promise(() => {});
      }
      return HttpResponse.json(results);
    }),
  );
  return cancelled;
}

installFakeClock();

describe('the Search View', () => {
  it('invites the user to search with a labelled search field', () => {
    renderApp('/');

    expect(screen.getByRole('searchbox', { name: /search for a tv series/i })).toBeVisible();
  });

  it('lists the shows matching the query, each with its name, premiere year and genres', async () => {
    recordSearches(
      makeSearchResults(
        makeShow({ name: 'Girls', premiered: '2012-04-15', genres: ['Drama', 'Romance'] }),
        makeShow({ name: 'Gilmore Girls', premiered: '2000-10-05', genres: ['Comedy'] }),
      ),
    );

    const { user } = renderApp('/');
    await user.type(screen.getByRole('searchbox'), 'girls');
    await settleTheDebounce();

    const results = await screen.findAllByRole('listitem');
    expect(results).toHaveLength(2);
    expect(results[0]).toHaveTextContent('Girls');
    expect(results[0]).toHaveTextContent('2012');
    expect(results[0]).toHaveTextContent('Drama');
    expect(results[0]).toHaveTextContent('Romance');
    expect(results[1]).toHaveTextContent('Gilmore Girls');
    expect(results[1]).toHaveTextContent('2000');
    expect(results[1]).toHaveTextContent('Comedy');
  });

  it('issues one request for the query that was typed, not one per character', async () => {
    const queries = recordSearches(makeSearchResults(makeShow({ name: 'Girls' })));

    const { user } = renderApp('/');
    await user.type(screen.getByRole('searchbox'), 'girls');
    await settleTheDebounce();
    await screen.findByText('Girls');

    expect(queries).toEqual(['girls']);
  });

  it("shows each show's poster", async () => {
    const show = makeShow({
      name: 'Girls',
      image: { medium: 'https://static.tvmaze.com/medium.jpg', original: 'original.jpg' },
    });
    recordSearches(makeSearchResults(show));

    renderApp('/?q=girls');

    const poster = await screen.findByRole('img', { name: 'Poster for Girls' });
    expect(poster).toHaveAttribute('src', 'https://static.tvmaze.com/medium.jpg');
  });

  it('shows a placeholder carrying the initials of a show with no poster', async () => {
    recordSearches(makeSearchResults(makeShow({ name: 'Gilmore Girls', image: null })));

    renderApp('/?q=girls');

    const placeholder = await screen.findByRole('img', { name: 'No poster for Gilmore Girls' });
    expect(placeholder).toHaveTextContent('GG');
  });

  it('falls back to the same placeholder when a poster fails to load', async () => {
    recordSearches(
      makeSearchResults(
        makeShow({ name: 'Gilmore Girls', image: { medium: 'gone.jpg', original: 'gone.jpg' } }),
      ),
    );

    renderApp('/?q=girls');
    const poster = await screen.findByRole('img', { name: 'Poster for Gilmore Girls' });

    fireEvent.error(poster);

    expect(
      await screen.findByRole('img', { name: 'No poster for Gilmore Girls' }),
    ).toHaveTextContent('GG');
    expect(screen.queryByRole('img', { name: 'Poster for Gilmore Girls' })).not.toBeInTheDocument();
  });

  it('writes the settled query to the URL, so a search can be sent to someone', async () => {
    recordSearches(makeSearchResults(makeShow({ name: 'Girls' })));

    const { user, currentUrl } = renderApp('/');
    await user.type(screen.getByRole('searchbox'), 'girls');
    expect(currentUrl()).toBe('/');

    await settleTheDebounce();

    expect(currentUrl()).toBe('/?q=girls');
  });

  it('searches on submit without waiting for the debounce', async () => {
    const queries = recordSearches(makeSearchResults(makeShow({ name: 'Girls' })));

    const { user, currentUrl } = renderApp('/');
    await user.type(screen.getByRole('searchbox'), 'girls{Enter}');

    // Nothing has been awaited yet, so the debounce has not elapsed.
    expect(currentUrl()).toBe('/?q=girls');
    expect(await screen.findByText('Girls')).toBeVisible();
    expect(queries).toEqual(['girls']);
  });

  it('does not search for whitespace alone', async () => {
    // No handler is registered, so a request would fail loudly.
    const { user, currentUrl } = renderApp('/');
    await user.type(screen.getByRole('searchbox'), '   ');
    await settleTheDebounce();

    expect(currentUrl()).toBe('/');
  });

  it('cancels a superseded request rather than leaving it to land', async () => {
    // Every query but 'girls' is left outstanding, so cancellation is its only exit.
    const aborted = recordCancelledSearches(
      'girls',
      makeSearchResults(makeShow({ name: 'Girls' })),
    );

    const { user } = renderApp('/');
    const field = screen.getByRole('searchbox');
    await user.type(field, 'girl');
    await settleTheDebounce();
    await user.type(field, 's');
    await settleTheDebounce();

    expect(await screen.findByText('Girls')).toBeVisible();
    expect(aborted).toEqual(['girl']);
  });

  it('is reachable and operable by the keyboard alone', async () => {
    recordSearches(makeSearchResults(makeShow({ name: 'Girls' })));

    const { user } = renderApp('/');
    await user.tab();

    const field = screen.getByRole('searchbox');
    expect(field).toHaveFocus();

    await user.keyboard('girls{Enter}');

    expect(await screen.findByText('Girls')).toBeVisible();
  });

  it('searches for a query already in the URL on arrival, and fills the field with it', async () => {
    const queries = recordSearches(makeSearchResults(makeShow({ name: 'Girls' })));

    renderApp('/?q=girls');

    expect(await screen.findByText('Girls')).toBeVisible();
    expect(screen.getByRole('searchbox')).toHaveValue('girls');
    expect(queries).toEqual(['girls']);
  });

  describe('with nothing to show', () => {
    it('invites the user to search when nothing has been searched for yet', () => {
      renderApp('/');

      expect(screen.getByText(/search for a series to see results here/i)).toBeVisible();
    });

    it('returns to the invitation the moment the field is cleared, not a debounce later', async () => {
      recordSearches(makeSearchResults(makeShow({ name: 'Girls' })));

      const { user } = renderApp('/?q=girls');
      expect(await screen.findByText('Girls')).toBeVisible();

      await user.clear(screen.getByRole('searchbox'));

      // Nothing to wait for, since an empty field asks the API nothing.
      expect(screen.getByText(/search for a series to see results here/i)).toBeVisible();
      expect(screen.queryByText('Girls')).not.toBeInTheDocument();
    });

    it('says nothing matched, names what was searched for, and does not call it a failure', async () => {
      // One situation and so one test — a no-match and an empty query look alike.
      recordSearches([]);

      renderApp('/?q=zzzzzz');

      expect(await screen.findByText(/nothing matched/i)).toBeVisible();
      expect(await screen.findByText(/zzzzzz/)).toBeVisible();

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument();

      expect(
        screen.queryByText(/search for a series to see results here/i),
      ).not.toBeInTheDocument();
    });
  });
});
