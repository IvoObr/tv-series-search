import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { advanceClock, settleTheDebounce, installFakeClock, settleTheRetries } from '../test/clock';
import { makeSearchResults, makeShow } from '../test/fixtures';
import {
  failShowsUntilRecovered,
  holdShow,
  recordSearches,
  serveMissingShow,
  serveNonsenseForSearches,
  serveShow,
} from '../test/http';
import { renderApp } from '../test/renderApp';

function searchLink() {
  return screen.findByRole('link', { name: /search for a show/i });
}

// Anchored at the start of the accessible name, which carries the year and
// genres after the show's, so "Girls" does not also match "Gilmore Girls".
function resultLink(name: string) {
  return screen.findByRole('link', { name: new RegExp(`^${name}\\b`) });
}

describe('navigating between the views', () => {
  it("follows a search result to that show's Detail View", async () => {
    const gilmoreGirls = makeShow({ id: 63, name: 'Gilmore Girls' });
    recordSearches(makeSearchResults(makeShow({ id: 139, name: 'Girls' }), gilmoreGirls));
    const askedForShowIds = serveShow(gilmoreGirls);

    const { user, currentUrl } = renderApp('/?q=girls');
    await user.click(await resultLink('Gilmore Girls'));

    expect(currentUrl()).toBe('/shows/63');
    expect(await screen.findByRole('heading', { level: 1, name: 'Gilmore Girls' })).toBeVisible();
    // The handler answers for any identifier, so which show was asked for is
    // asserted here. StrictMode remounts in development and so asks twice.
    expect([...new Set(askedForShowIds)]).toEqual(['63']);
  });

  it('names each search result link by what the user chooses between', async () => {
    recordSearches(
      makeSearchResults(
        makeShow({ name: 'Gilmore Girls', premiered: '2000-10-05', genres: ['Comedy'] }),
      ),
    );

    renderApp('/?q=girls');

    // The year and genres belong to the link's name; the poster's alt text does not.
    const link = await screen.findByRole('link', { name: 'Gilmore Girls 2000 Comedy' });
    expect(link).toBeVisible();
    expect(await screen.findByRole('img', { name: 'Poster for Gilmore Girls' })).toBeVisible();
  });

  it('reaches and activates a search result by keyboard alone, without a pointer', async () => {
    const girls = makeShow({ id: 139, name: 'Girls' });
    recordSearches(makeSearchResults(girls, makeShow({ id: 63, name: 'Gilmore Girls' })));
    serveShow(girls);

    const { user, currentUrl } = renderApp('/?q=girls');
    await resultLink('Girls');

    await user.tab();
    expect(screen.getByRole('searchbox')).toHaveFocus();
    await user.tab();
    expect(await resultLink('Girls')).toHaveFocus();

    await user.keyboard('{Enter}');

    expect(currentUrl()).toBe('/shows/139');
    expect(await screen.findByRole('heading', { level: 1, name: 'Girls' })).toBeVisible();
  });

  it('returns from a show to the search it was followed from, intact and un-refetched', async () => {
    const girls = makeShow({ id: 139, name: 'Girls' });
    const queries = recordSearches(makeSearchResults(girls, makeShow({ name: 'Gilmore Girls' })));
    const askedForShowIds = serveShow(girls);

    const { user, back, currentUrl } = renderApp('/?q=girls');
    await user.click(await resultLink('Girls'));
    await screen.findByRole('heading', { level: 1, name: 'Girls' });

    await back();

    expect(currentUrl()).toBe('/?q=girls');
    expect(screen.getByRole('searchbox')).toHaveValue('girls');

    // Served from the cache keyed by the query, so the return costs no request.
    expect(await resultLink('Girls')).toBeVisible();
    expect(await resultLink('Gilmore Girls')).toBeVisible();
    expect(queries).toEqual(['girls']);
    expect([...new Set(askedForShowIds)]).toEqual(['139']);
  });

  it('replaces the view entirely, leaving no search beside the show', async () => {
    const girls = makeShow({ id: 139, name: 'Girls' });
    recordSearches(makeSearchResults(girls));
    serveShow(girls);

    const { user } = renderApp('/?q=girls');
    await user.click(await resultLink('Girls'));
    await screen.findByRole('heading', { level: 1, name: 'Girls' });

    // Absence from the document rather than a hidden element, so no width reveals it.
    expect(screen.queryByRole('search')).not.toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  describe('the history a typed query leaves behind', () => {
    installFakeClock();

    it('goes back from a long query to the previous search, not to a half-typed one', async () => {
      recordSearches(makeSearchResults(makeShow({ name: 'Girls' })));

      const { user, back, currentUrl } = renderApp('/?q=girls');
      const field = await screen.findByRole('searchbox');

      await user.clear(field);
      await user.type(field, 'gilmore');
      await settleTheDebounce();
      await user.type(field, ' girls');
      await settleTheDebounce();
      expect(currentUrl()).toBe('/?q=gilmore+girls');

      await back();

      expect(currentUrl()).toBe('/?q=girls');
      expect(screen.getByRole('searchbox')).toHaveValue('girls');
    });

    it('leaves one entry for an editing session, not one per query typed within it', async () => {
      // The accepted cost, pinned so it stays a decision rather than a bug.
      recordSearches(makeSearchResults(makeShow({ name: 'Girls' })));

      const { user, back, currentUrl } = renderApp('/');
      const field = screen.getByRole('searchbox');

      await user.type(field, 'girls');
      await settleTheDebounce();
      await user.clear(field);
      await user.type(field, 'friends');
      await settleTheDebounce();
      expect(currentUrl()).toBe('/?q=friends');

      await back();

      expect(currentUrl()).toBe('/');
    });
  });
});

// A shared link opens in a fresh tab where back goes nowhere.
describe('leaving the Detail View', () => {
  it('offers a link to the Search View to someone who arrived by a shared link', async () => {
    serveShow(makeShow({ id: 139, name: 'Girls' }));

    const { user, currentUrl } = renderApp('/shows/139');
    await screen.findByRole('heading', { level: 1, name: 'Girls' });

    await user.click(await searchLink());

    expect(currentUrl()).toBe('/');
    expect(screen.getByRole('searchbox')).toBeVisible();
  });

  it('reaches that link by keyboard alone, from the top of the page', async () => {
    serveShow(makeShow({ id: 139, name: 'Girls' }));

    const { user, currentUrl } = renderApp('/shows/139');
    await screen.findByRole('heading', { level: 1, name: 'Girls' });

    await user.tab();
    expect(await searchLink()).toHaveFocus();

    await user.keyboard('{Enter}');

    expect(currentUrl()).toBe('/');
  });

  it('leads to the search itself, not back to the search it was opened from', async () => {
    // Pinned. The link carries no `?q=` forward, because restoring the previous
    // search would mean this view knowing where it was opened from.
    const girls = makeShow({ id: 139, name: 'Girls' });
    recordSearches(makeSearchResults(girls));
    serveShow(girls);

    const { user, currentUrl } = renderApp('/?q=girls');
    await user.click(await resultLink('Girls'));
    await screen.findByRole('heading', { level: 1, name: 'Girls' });

    await user.click(await searchLink());

    expect(currentUrl()).toBe('/');
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('offers it from “show not found”, where there is no show to leave from', async () => {
    serveMissingShow();

    renderApp('/shows/999999');
    await screen.findByRole('heading', { level: 1, name: /show not found/i });

    expect(await searchLink()).toBeVisible();
  });

  describe('while the show is still waiting or has failed', () => {
    installFakeClock();

    it('offers it under the skeleton, so the wait is not a dead end', async () => {
      const answerArrives = holdShow(makeShow({ id: 139, name: 'Girls' }));

      renderApp('/shows/139');
      await advanceClock(400);

      expect(screen.getByRole('status', { name: /loading show/i })).toBeVisible();
      expect(await searchLink()).toBeVisible();

      await answerArrives();
    });

    it('offers it beside the failure, which only ever retries the same show', async () => {
      failShowsUntilRecovered(makeShow({ id: 139, name: 'Girls' }));

      renderApp('/shows/139');
      await settleTheRetries();

      expect(await screen.findByRole('alert')).toHaveTextContent(/could not be reached/i);
      expect(await searchLink()).toBeVisible();
    });
  });

  it('offers a plain document link out of the application error, not a routed one', async () => {
    // A routed link would navigate inside the router that just failed.
    serveNonsenseForSearches();

    renderApp('/?q=girls');
    await screen.findByRole('heading', { name: /something went wrong/i });

    expect(await searchLink()).toHaveAttribute('href', '/');
  });
});
