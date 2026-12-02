import { RequestFailure, requestWithinBudget } from './request';
import type { SearchResult, Show } from './types';

const TVMAZE_BASE_URL = 'https://api.tvmaze.com';

export const SEARCH_SHOWS_URL = `${TVMAZE_BASE_URL}/search/shows`;

const SHOWS_URL = `${TVMAZE_BASE_URL}/shows`;

export const SHOW_URL_TEMPLATE = `${SHOWS_URL}/:showId`;

const NOT_FOUND = 404;

async function readJson<T>(response: Response, url: string): Promise<T> {
  if (!response.ok) {
    throw new RequestFailure(`TVMaze responded ${response.status} for ${url}`, response.status);
  }

  return (await response.json()) as T;
}

// Best match first. The endpoint caps at ten results and does not paginate.
export async function searchShows(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const url = `${SEARCH_SHOWS_URL}?q=${encodeURIComponent(query)}`;
  return requestWithinBudget(url, signal, (response) => readJson<SearchResult[]>(response, url));
}

// Null when no such show exists. The identifier in a shared link may simply be
// wrong, so a 404 is an answer rather than a failure. The status decides it and
// not the body, which differs between a missing show and a malformed id.
export async function getShow(showId: string, signal?: AbortSignal): Promise<Show | null> {
  const url = `${SHOWS_URL}/${encodeURIComponent(showId)}`;

  return requestWithinBudget(url, signal, async (response) =>
    response.status === NOT_FOUND ? null : readJson<Show>(response, url),
  );
}
