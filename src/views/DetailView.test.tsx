import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { fact } from '../test/facts';
import { makeShow } from '../test/fixtures';
import { serveMissingShow, serveShow } from '../test/http';
import { renderApp } from '../test/renderApp';

describe('the Detail View', () => {
  it('renders the show a deep link asks for, with no search beforehand', async () => {
    const askedForShowIds = serveShow(makeShow({ id: 139, name: 'Girls' }));

    renderApp('/shows/139');

    expect(await screen.findByRole('heading', { name: 'Girls', level: 1 })).toBeVisible();
    expect(askedForShowIds).toEqual(['139']);
  });

  it('renders a not-found state for a show that does not exist, not a failure', async () => {
    serveMissingShow();

    renderApp('/shows/99999999');

    expect(await screen.findByText(/no show with that identifier/i)).toBeVisible();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument();
  });

  it('shows everything known about the show', async () => {
    serveShow(
      makeShow({
        name: 'Girls',
        genres: ['Drama', 'Romance'],
        premiered: '2012-04-15',
        ended: '2017-04-16',
        rating: { average: 6.4 },
        status: 'Ended',
        network: {
          id: 8,
          name: 'HBO',
          country: { name: 'United States', code: 'US', timezone: 'America/New_York' },
          officialSite: 'https://www.hbo.com/',
        },
      }),
    );

    renderApp('/shows/139');
    await screen.findByRole('heading', { name: 'Girls', level: 1 });

    expect(fact('Genres')).toHaveTextContent('Drama, Romance');
    expect(fact('Premiered')).toHaveTextContent('15 April 2012');
    expect(fact('Ended')).toHaveTextContent('16 April 2017');
    expect(fact('Rating')).toHaveTextContent('6.4');
    expect(fact('Status')).toHaveTextContent('Ended');
    expect(fact('Broadcaster')).toHaveTextContent('HBO');
  });

  it('shows the summary as plain prose, with no markup reaching the output', async () => {
    serveShow(
      makeShow({
        summary:
          '<p><b>Girls</b> is a comic look at a group of girls.</p><p>It ran for six seasons.</p>',
      }),
    );

    renderApp('/shows/139');

    expect(await screen.findByText('Girls is a comic look at a group of girls.')).toBeVisible();
    // Whole-paragraph exact matches, which is what proves no markup survived:
    // injected markup would split the prose across elements.
    expect(screen.getByText('It ran for six seasons.')).toBeVisible();
  });

  it("links to the show's official site when it has one", async () => {
    serveShow(makeShow({ officialSite: 'http://www.hbo.com/girls' }));

    renderApp('/shows/139');

    expect(await screen.findByRole('link', { name: /official site/i })).toHaveAttribute(
      'href',
      'http://www.hbo.com/girls',
    );
  });

  it('omits the official site link for a show with no official site', async () => {
    serveShow(makeShow({ name: 'Girls', officialSite: null }));

    renderApp('/shows/139');
    await screen.findByRole('heading', { name: 'Girls', level: 1 });

    expect(screen.queryByRole('link', { name: /official site/i })).not.toBeInTheDocument();
  });

  it("credits TVMaze under its licence, linking to the show's own TVMaze page", async () => {
    serveShow(makeShow({ url: 'https://www.tvmaze.com/shows/139/girls' }));

    renderApp('/shows/139');

    expect(await screen.findByRole('link', { name: /tvmaze/i })).toHaveAttribute(
      'href',
      'https://www.tvmaze.com/shows/139/girls',
    );
    expect(screen.getByRole('link', { name: /cc by-sa/i })).toBeVisible();
  });

  it('shows the larger poster here, not the smaller one lists use', async () => {
    serveShow(
      makeShow({
        name: 'Girls',
        image: {
          medium: 'https://static.tvmaze.com/medium_portrait/girls.jpg',
          original: 'https://static.tvmaze.com/original_untouched/girls.jpg',
        },
      }),
    );

    renderApp('/shows/139');

    expect(await screen.findByRole('img', { name: 'Poster for Girls' })).toHaveAttribute(
      'src',
      'https://static.tvmaze.com/original_untouched/girls.jpg',
    );
  });
});
