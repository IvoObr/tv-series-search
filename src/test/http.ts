import { act } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { SEARCH_SHOWS_URL, SHOW_URL_TEMPLATE } from '../api/tvmaze';
import type { SearchResult, Show } from '../api/types';
import { server } from './server';

// A test asserts on the returned array to say what the network was asked for.
// One request and not one per keystroke, or none at all on a return from a show.
export function recordSearches(results: SearchResult[]): string[] {
  const queries: string[] = [];
  server.use(
    http.get(SEARCH_SHOWS_URL, ({ request }) => {
      queries.push(new URL(request.url).searchParams.get('q') ?? '');
      return HttpResponse.json(results);
    }),
  );
  return queries;
}

// Serves the same answer whatever the identifier, so which show was asked for
// has to be asserted on the array rather than inferred from the page.
function recordShowLookups(answer: () => Response): string[] {
  const askedForShowIds: string[] = [];
  server.use(
    http.get(SHOW_URL_TEMPLATE, ({ params }) => {
      askedForShowIds.push(String(params.showId));
      return answer();
    }),
  );
  return askedForShowIds;
}

export function serveShow(show: Show): string[] {
  return recordShowLookups(() => HttpResponse.json(show));
}

/** Awaited, so React has applied the answer before the test asserts on it. */
type AnswerCue = () => Promise<void>;

// A response the test releases by hand. A handler that resolves straight away
// has passed every loading threshold before anything renders.
function held(serve: (waitForCue: () => Promise<void>) => void): AnswerCue {
  let release = () => {};
  const waited = new Promise<void>((resolve) => {
    release = resolve;
  });

  serve(() => waited);

  return () =>
    act(async () => {
      release();
    });
}

export function holdSearch(results: SearchResult[]): AnswerCue {
  return held((waitForCue) =>
    server.use(
      http.get(SEARCH_SHOWS_URL, async () => {
        await waitForCue();
        return HttpResponse.json(results);
      }),
    ),
  );
}

export function holdShow(show: Show): AnswerCue {
  return held((waitForCue) =>
    server.use(
      http.get(SHOW_URL_TEMPLATE, async () => {
        await waitForCue();
        return HttpResponse.json(show);
      }),
    ),
  );
}

type Recovery = () => void;

function failingUntilRecovered(serve: (recovered: () => boolean) => void): Recovery {
  let recovered = false;
  serve(() => recovered);
  return () => {
    recovered = true;
  };
}

// Rejected rather than answered with a status. Under load TVMaze resets the
// connection, and a staged 503 exercises the easier half of the handling.
export function failSearchesUntilRecovered(results: SearchResult[]): Recovery {
  return failingUntilRecovered((recovered) =>
    server.use(
      http.get(SEARCH_SHOWS_URL, () =>
        recovered() ? HttpResponse.json(results) : HttpResponse.error(),
      ),
    ),
  );
}

export function failShowsUntilRecovered(show: Show): Recovery {
  return failingUntilRecovered((recovered) =>
    server.use(
      http.get(SHOW_URL_TEMPLATE, () =>
        recovered() ? HttpResponse.json(show) : HttpResponse.error(),
      ),
    ),
  );
}

// The real 404 body, so a test can assert the answer was taken at its word
// rather than asked for again.
export function serveMissingShow(): string[] {
  return recordShowLookups(() =>
    HttpResponse.json({ name: 'Not Found', message: '', code: 0, status: 404 }, { status: 404 }),
  );
}

// Valid JSON that is not a list of search results. It arrives successfully and
// then throws while rendering, which is what the error boundary is for.
export function serveNonsenseForSearches(): void {
  server.use(http.get(SEARCH_SHOWS_URL, () => HttpResponse.json('not a list of Search Results')));
}
