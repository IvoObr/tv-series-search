import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { searchShowsQuery } from '../api/queries';
import type { SearchResult } from '../api/types';
import { QueryState } from '../components/QueryState';
import { SearchResultList, SearchResultListSkeleton } from '../components/SearchResultList';

const SEARCH_FIELD_ID = 'search-query';

const SEARCH_DEBOUNCE_MS = 300;

const QUERY_PARAM = 'q';

/**
 * The URL holds what is searched for, which is what makes a search shareable,
 * while the field's own value is local state so typing stays immediate.
 *
 * History gets one entry per editing session rather than one per character. The
 * first write pushes and every write after it replaces, until the URL moves
 * without us, so back never leads to a half-typed query.
 */
function useDebouncedSearchQuery() {
  const [searchParams, setSearchParams] = useSearchParams();
  // Trimmed so a lone space is the same non-question as an empty field.
  const query = (searchParams.get(QUERY_PARAM) ?? '').trim();

  const [typed, setTyped] = useState(query);
  const lastWritten = useRef(query);
  const wroteCurrentEntry = useRef(false);

  const write = useCallback(
    (typedValue: string) => {
      const value = typedValue.trim();
      // Stops a settled no-op, such as a trailing space typed and then deleted,
      // from spending a history entry.
      if (value === lastWritten.current) return;

      const replace = wroteCurrentEntry.current;
      lastWritten.current = value;
      wroteCurrentEntry.current = true;
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (value) {
            next.set(QUERY_PARAM, value);
          } else {
            next.delete(QUERY_PARAM);
          }
          return next;
        },
        { replace },
      );
    },
    [setSearchParams],
  );

  // The URL moved without us — a back, or an arrival on a link. The field
  // follows it, and the next write pushes rather than overwriting the entry.
  useEffect(() => {
    if (query !== lastWritten.current) {
      lastWritten.current = query;
      wroteCurrentEntry.current = false;
      setTyped(query);
    }
  }, [query]);

  useEffect(() => {
    if (typed === query) return;
    // An emptied field is written through at once. Waiting would hold the
    // previous query's results on screen.
    if (!typed.trim()) {
      write(typed);
      return;
    }
    const timer = setTimeout(() => write(typed), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [typed, query, write]);

  return {
    typed,
    query,
    setTyped,
    /** Searches what is typed now, without waiting for the debounce. */
    searchNow: () => write(typed),
  };
}

function Note({ children }: { children: ReactNode }) {
  return <p className="mt-6 text-sm text-slate-600">{children}</p>;
}

export function SearchView() {
  const { typed, query, setTyped, searchNow } = useDebouncedSearchQuery();
  const search = useQuery(searchShowsQuery(query));
  const results = search.data;
  const shown = whatToShow(query, results);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">TV Series Search</h1>

      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          searchNow();
        }}
      >
        <label htmlFor={SEARCH_FIELD_ID} className="mt-6 block text-sm font-medium">
          Search for a TV series
        </label>
        <input
          id={SEARCH_FIELD_ID}
          type="search"
          autoComplete="off"
          placeholder="Try 'girls'"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        />
      </form>

      <QueryState
        request={search}
        waitingFor="search results"
        skeleton={<SearchResultListSkeleton />}
      >
        {shown === 'invitation' && <Note>Search for a series to see results here.</Note>}

        {shown === 'no-match' && (
          <Note>Nothing matched "{query}". Try a different spelling, or part of the name.</Note>
        )}

        {shown === 'results' && results && <SearchResultList results={results} />}
      </QueryState>
    </main>
  );
}

// Exactly one thing goes below the field. `'pending'` is the gap the loading
// ladder fills, so nothing renders for it.
function whatToShow(
  query: string,
  results: SearchResult[] | undefined,
): 'invitation' | 'no-match' | 'results' | 'pending' {
  if (!query) return 'invitation';
  if (!results) return 'pending';
  return results.length > 0 ? 'results' : 'no-match';
}
