import { queryOptions } from '@tanstack/react-query';
import { getShow, searchShows } from './tvmaze';

export function searchShowsQuery(query: string) {
  return queryOptions({
    queryKey: ['search-shows', query] as const,
    queryFn: ({ signal }) => searchShows(query, signal),
    enabled: query.length > 0,
  });
}

// The shapes match, so a search result's nested show could seed this. It does
// not, because that would leave the shared-link path untravelled.
export function showQuery(showId: string) {
  return queryOptions({
    queryKey: ['show', showId] as const,
    queryFn: ({ signal }) => getShow(showId, signal),
    enabled: showId.length > 0,
  });
}
