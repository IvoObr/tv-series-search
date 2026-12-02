import type { RouteObject } from 'react-router';
import { ApplicationError } from './components/ApplicationError';
import { DetailView } from './views/DetailView';
import { SearchView } from './views/SearchView';

export const SHOW_ID_PARAM = 'showId';

const SHOWS_SEGMENT = '/shows';

// Both views sit inside one pathless route carrying the error boundary, so a
// view cannot be added without one.
export const routes: RouteObject[] = [
  {
    errorElement: <ApplicationError />,
    children: [
      { path: '/', element: <SearchView /> },
      { path: `${SHOWS_SEGMENT}/:${SHOW_ID_PARAM}`, element: <DetailView /> },
    ],
  },
];

export function showPath(showId: number): string {
  return `${SHOWS_SEGMENT}/${showId}`;
}
