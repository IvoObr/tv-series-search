import { Link } from 'react-router';
import type { SearchResult } from '../api/types';
import { showPath } from '../routes';
import { POSTER_ASPECT_RATIO, ShowPoster } from './ShowPoster';

const SKELETON_CARDS = 6;

function premiereYear(premiered: string | null): string | null {
  return premiered ? premiered.slice(0, 4) : null;
}

// The link is stretched over the card by a pseudo-element, so the whole card is
// a pointer target while the accessible name stays the name, year and genres.
// The poster sits outside the link to keep its alt text out of that name.
export function SearchResultList({ results }: { results: SearchResult[] }) {
  return (
    <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {results.map(({ show }) => {
        const year = premiereYear(show.premiered);
        return (
          <li
            key={show.id}
            className="relative flex gap-4 rounded-lg border border-slate-200 bg-white p-3 shadow-sm hover:border-slate-300 hover:shadow-md has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-sky-600"
          >
            <ShowPoster image={show.image} name={show.name} className="w-20 shrink-0" />
            <div className="min-w-0">
              <Link
                to={showPath(show.id)}
                className="block after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
              >
                <h2 className="truncate text-base font-semibold">{show.name}</h2>
                {year && <p className="mt-1 text-sm text-slate-600">{year}</p>}
                {show.genres.length > 0 && (
                  <p className="mt-1 text-sm text-slate-500">{show.genres.join(', ')}</p>
                )}
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function SearchResultListSkeleton() {
  return (
    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: SKELETON_CARDS }, (_, index) => (
        <div
          key={index}
          className="flex gap-4 rounded-lg border border-slate-200 bg-white p-3 shadow-sm"
        >
          <div className={`${POSTER_ASPECT_RATIO} w-20 shrink-0 rounded-md bg-slate-200`} />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-4 w-3/4 rounded bg-slate-200" />
            <div className="h-3 w-1/4 rounded bg-slate-200" />
            <div className="h-3 w-1/2 rounded bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}
