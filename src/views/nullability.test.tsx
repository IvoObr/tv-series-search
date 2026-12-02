import { cleanup, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Show } from '../api/types';
import { fact } from '../test/facts';
import { makeSearchResults } from '../test/fixtures';
import { recordSearches, serveShow } from '../test/http';
import {
  girls,
  imperiyaPodUdarom,
  meltYaFace,
  orelIReshkaShopping,
  quaiNumeroUn,
  subeteGaFNiNaru,
  supernaturalTheAnimation,
  theTrip,
} from '../test/realShows';
import { renderApp } from '../test/renderApp';

async function showDetail(show: Show) {
  serveShow(show);
  renderApp(`/shows/${show.id}`);
  await screen.findByRole('heading', { name: show.name, level: 1 });
}

// The query lives in the URL, so a list is reached without the debounce.
function searchResultsFor(...shows: Show[]) {
  recordSearches(makeSearchResults(...shows));
  renderApp('/?q=a');
}

it('shows a show with no rating as unrated, never as a rating of zero', async () => {
  await showDetail(orelIReshkaShopping());

  expect(fact('Rating')).toHaveTextContent(/not rated/i);
  expect(fact('Rating')).not.toHaveTextContent('0');
});

it('omits the genres of a show that has none, rather than rendering an empty row', async () => {
  await showDetail(orelIReshkaShopping());

  expect(fact('Genres')).toBeNull();
});

it('renders every other field normally for a show with no summary', async () => {
  const show = orelIReshkaShopping();

  await showDetail(show);

  expect(fact('Premiered')).toHaveTextContent('15 April 2012');
  expect(fact('Ended')).toHaveTextContent('16 April 2017');
  expect(fact('Status')).toHaveTextContent('Ended');
  expect(fact('Broadcaster')).toHaveTextContent('HBO');
  expect(screen.getByRole('img', { name: `Poster for ${show.name}` })).toBeVisible();
  expect(screen.getByRole('link', { name: /official site/i })).toBeVisible();
});

describe('a show with an empty summary', () => {
  it('behaves the same as one with no summary', async () => {
    // The two ways TVMaze writes "no summary": an empty string and a null. The
    // whole rendered page is compared, because "the same" covers everything.
    await showDetail(imperiyaPodUdarom());
    const withAnEmptySummary = document.body.textContent;

    cleanup();
    await showDetail({ ...imperiyaPodUdarom(), summary: null });

    expect(document.body.textContent).toBe(withAnEmptySummary);
  });
});

describe('a show with no premiere date and no end date', () => {
  it('renders both as absent, leaving no labelled row behind', async () => {
    await showDetail(quaiNumeroUn());

    expect(fact('Premiered')).toBeNull();
    expect(fact('Ended')).toBeNull();
  });

  it('does not imply the show is still running, because this one has ended', async () => {
    await showDetail(quaiNumeroUn());

    // The status is the only thing that says whether a show is still on. A
    // missing end date must not contradict it.
    expect(fact('Status')).toHaveTextContent('Ended');
    expect(screen.queryByText(/running|ongoing|still on air|present/i)).not.toBeInTheDocument();
  });
});

it('has no end date to show for a show that is still running, and says it is running', async () => {
  await showDetail(girls());

  expect(fact('Ended')).toBeNull();
  expect(fact('Premiered')).toHaveTextContent('15 April 2012');
  expect(fact('Status')).toHaveTextContent('Running');
});

describe('a show with no poster', () => {
  it('renders the placeholder on the Detail View', async () => {
    await showDetail(meltYaFace());

    const placeholder = screen.getByRole('img', { name: 'No poster for Melt Ya Face' });
    expect(placeholder).toBeVisible();
    expect(placeholder).toHaveTextContent('MYF');
    expect(document.querySelector('img')).toBeNull();
  });

  it('renders the placeholder in a list of search results', async () => {
    searchResultsFor(meltYaFace());

    const placeholder = await screen.findByRole('img', { name: 'No poster for Melt Ya Face' });
    expect(placeholder).toBeVisible();
    expect(placeholder).toHaveTextContent('MYF');
  });
});

describe("a show's broadcaster", () => {
  it('is the `network`, for a show whose only broadcaster is a traditional one', async () => {
    await showDetail(girls());

    expect(fact('Broadcaster')).toHaveTextContent('HBO');
  });

  it('is the `webChannel`, for a show whose only broadcaster is a streaming one', async () => {
    await showDetail(theTrip());

    expect(fact('Broadcaster')).toHaveTextContent('Now');
  });

  it('is both, for a show carrying a `network` and a `webChannel`', async () => {
    await showDetail(subeteGaFNiNaru());

    // Both, not whichever one the code happened to look at first.
    expect(fact('Broadcaster')).toHaveTextContent('Fuji TV, Crunchyroll');
  });

  it('is neither, for a show carrying no broadcaster at all', async () => {
    await showDetail(supernaturalTheAnimation());

    expect(fact('Broadcaster')).toBeNull();
    expect(screen.queryByText(/fuji tv|crunchyroll|hbo|now/i)).not.toBeInTheDocument();
  });
});

describe('a list of search results', () => {
  it('omits the genres of a show that has none, and its year when it has no premiere date', async () => {
    searchResultsFor(orelIReshkaShopping(), quaiNumeroUn());

    const [noGenres, noPremiereDate] = await screen.findAllByRole('listitem');

    expect(noGenres).toHaveTextContent('Орёл и решка: Шопинг');
    expect(noGenres).not.toHaveTextContent('Drama');
    expect(noPremiereDate).toHaveTextContent('Quai n°1');
    expect(noPremiereDate).not.toHaveTextContent('2012');
  });

  it('still shows the year and genres of a show that has them', async () => {
    searchResultsFor(girls());

    const [result] = await screen.findAllByRole('listitem');
    expect(result).toHaveTextContent('2012');
    expect(result).toHaveTextContent('Drama, Romance');
  });
});
