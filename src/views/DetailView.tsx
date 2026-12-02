import { useQuery } from '@tanstack/react-query';
import { Fragment, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { showQuery } from '../api/queries';
import type { Broadcaster, Show } from '../api/types';
import { QueryState } from '../components/QueryState';
import { POSTER_ASPECT_RATIO, ShowPoster } from '../components/ShowPoster';
import { SHOW_ID_PARAM } from '../routes';
import { summaryParagraphs } from '../show/summary';

// Locale and zone are pinned. These are calendar days, and reading one in the
// user's zone would shift it a day either side of midnight.
const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const SKELETON_FACTS = 6;

const LICENCE_URL = 'https://creativecommons.org/licenses/by-sa/4.0/';

function formatDate(date: string): string {
  return DATE_FORMAT.format(new Date(`${date}T00:00:00Z`));
}

// Against `null` and not falsy, so a genuine zero still reads as a zero.
function ratingText(average: number | null): string {
  return average === null ? 'Not rated' : String(average);
}

function broadcasterNames(show: Show): string {
  return [show.network, show.webChannel]
    .filter((broadcaster): broadcaster is Broadcaster => broadcaster !== null)
    .map((broadcaster) => broadcaster.name)
    .join(', ');
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  if (children === null || children === undefined || children === '') return null;
  return (
    <>
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900">{children}</dd>
    </>
  );
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-sky-700 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
    >
      {children}
    </a>
  );
}

function Attribution({ show }: { show: Show }) {
  return (
    <p className="mt-10 border-t border-slate-200 pt-4 text-xs text-slate-500">
      Data for {show.name} from <ExternalLink href={show.url}>TVMaze</ExternalLink>, used under{' '}
      <ExternalLink href={LICENCE_URL}>CC BY-SA</ExternalLink>.
    </p>
  );
}

function SearchLink() {
  return (
    <p className="mb-6 text-sm">
      <Link
        to="/"
        className="text-sky-700 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
      >
        Search for a show
      </Link>
    </p>
  );
}

function Page({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <SearchLink />
      {children}
    </main>
  );
}

// No Retry button. A wrong identifier is an answer, and asking again gets the same one.
function NotFound() {
  return (
    <Page>
      <h1 className="text-2xl font-semibold">Show not found</h1>
      <p className="mt-4 text-sm text-slate-600">
        There is no show with that identifier. The link may be wrong, or the show may have been
        removed from TVMaze.
      </p>
    </Page>
  );
}

function ShowDetailSkeleton() {
  return (
    <div className="flex flex-col gap-8 md:flex-row">
      <div className={`${POSTER_ASPECT_RATIO} rounded-md bg-slate-200 md:w-64 md:shrink-0`} />
      <div className="min-w-0 flex-1 space-y-4">
        <div className="h-7 w-2/3 rounded bg-slate-200" />
        <div className="space-y-2">
          <div className="h-4 rounded bg-slate-200" />
          <div className="h-4 rounded bg-slate-200" />
          <div className="h-4 w-5/6 rounded bg-slate-200" />
        </div>
        <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3">
          {Array.from({ length: SKELETON_FACTS }, (_, index) => (
            <Fragment key={index}>
              <div className="h-3 w-20 rounded bg-slate-200" />
              <div className="h-3 w-40 rounded bg-slate-200" />
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

function ShowDetail({ show }: { show: Show }) {
  const paragraphs = summaryParagraphs(show.summary);
  const broadcasters = broadcasterNames(show);

  return (
    <>
      <div className="flex flex-col gap-8 md:flex-row">
        <ShowPoster
          image={show.image}
          name={show.name}
          size="original"
          className="md:w-64 md:shrink-0"
        />

        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{show.name}</h1>

          {paragraphs.map((paragraph, index) => (
            <p key={index} className="mt-4 text-base text-slate-700">
              {paragraph}
            </p>
          ))}

          <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            <Fact label="Genres">{show.genres.length > 0 ? show.genres.join(', ') : null}</Fact>
            <Fact label="Premiered">{show.premiered ? formatDate(show.premiered) : null}</Fact>
            <Fact label="Ended">{show.ended ? formatDate(show.ended) : null}</Fact>
            <Fact label="Rating">{ratingText(show.rating.average)}</Fact>
            <Fact label="Status">{show.status}</Fact>
            <Fact label="Broadcaster">{broadcasters}</Fact>
          </dl>

          {show.officialSite && (
            <p className="mt-6 text-sm">
              <ExternalLink href={show.officialSite}>Official site</ExternalLink>
            </p>
          )}
        </div>
      </div>

      <Attribution show={show} />
    </>
  );
}

export function DetailView() {
  const { [SHOW_ID_PARAM]: showId = '' } = useParams();
  const request = useQuery(showQuery(showId));
  const show = request.data;

  // `null` is a show that does not exist, `undefined` one not answered for yet.
  if (request.isSuccess && show === null) return <NotFound />;

  return (
    <Page>
      <QueryState request={request} waitingFor="show" skeleton={<ShowDetailSkeleton />}>
        {show ? <ShowDetail show={show} /> : null}
      </QueryState>
    </Page>
  );
}
