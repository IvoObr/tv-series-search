import type { SearchResult, Show } from '../api/types';

let nextId = 1;

// Called between tests, so a fixture's id does not depend on test order.
export function resetShowIds() {
  nextId = 1;
}

// Every field populated and overridden per test, so a test names only the
// fields it is about.
export function makeShow(overrides: Partial<Show> = {}): Show {
  const id = overrides.id ?? nextId++;
  const name = overrides.name ?? 'Girls';
  return {
    id,
    url: `https://www.tvmaze.com/shows/${id}/${name.toLowerCase().replace(/\s+/g, '-')}`,
    name,
    type: 'Scripted',
    language: 'English',
    genres: ['Drama', 'Romance'],
    status: 'Ended',
    runtime: 30,
    averageRuntime: 30,
    premiered: '2012-04-15',
    ended: '2017-04-16',
    officialSite: 'http://www.hbo.com/girls',
    schedule: { time: '22:00', days: ['Sunday'] },
    rating: { average: 6.4 },
    weight: 99,
    network: {
      id: 8,
      name: 'HBO',
      country: { name: 'United States', code: 'US', timezone: 'America/New_York' },
      officialSite: 'https://www.hbo.com/',
    },
    webChannel: null,
    dvdCountry: null,
    externals: { tvrage: 30124, thetvdb: 220411, imdb: 'tt1723816' },
    image: {
      medium: `https://static.tvmaze.com/uploads/images/medium_portrait/31/${id}.jpg`,
      original: `https://static.tvmaze.com/uploads/images/original_untouched/31/${id}.jpg`,
    },
    summary: '<p>This Emmy winning series is a comic look at the assorted humiliations.</p>',
    updated: 1791923577,
    _links: { self: { href: `https://api.tvmaze.com/shows/${id}` } },
    ...overrides,
  };
}

export function makeSearchResults(...shows: Show[]): SearchResult[] {
  return shows.map((show, index) => ({ score: 1 - index / 10, show }));
}
