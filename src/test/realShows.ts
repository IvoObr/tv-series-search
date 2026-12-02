import type { Show } from '../api/types';
import { makeShow } from './fixtures';

// Shows that really exist, down to the nulls. Everything not overridden is a
// `makeShow` default, so a test about one absence is not a test about five.

/** Id 5003, `rating.average: null`, `genres: []`, `summary: null`. */
export function orelIReshkaShopping(): Show {
  return makeShow({
    id: 5003,
    name: 'Орёл и решка: Шопинг',
    rating: { average: null },
    genres: [],
    summary: null,
  });
}

/** Id 5020, `summary: ""`, the empty string rather than a null. */
export function imperiyaPodUdarom(): Show {
  return makeShow({ id: 5020, name: 'Империя под ударом', summary: '' });
}

// Id 5215. Both dates null while the status says "Ended", so a null `ended`
// never means a show is running.
export function quaiNumeroUn(): Show {
  return makeShow({
    id: 5215,
    name: 'Quai n°1',
    status: 'Ended',
    premiered: null,
    ended: null,
  });
}

export function girls(): Show {
  return makeShow({ id: 139, name: 'Girls', status: 'Running', ended: null });
}

/** Id 5083, `image: null`: TVMaze holds no poster for it. */
export function meltYaFace(): Show {
  return makeShow({ id: 5083, name: 'Melt Ya Face', premiered: '2015-09-30', image: null });
}

/** Id 5033: no `network`, no `runtime`, and a `webChannel` with no country. */
export function theTrip(): Show {
  return makeShow({
    id: 5033,
    name: 'The Trip',
    network: null,
    webChannel: { id: 27, name: 'Now', country: null, officialSite: 'https://www.nowtv.com/' },
    runtime: null,
  });
}

// Id 5183, carrying both a `network` and a `webChannel` — the pair that
// "exactly one of the two" gets wrong.
export function subeteGaFNiNaru(): Show {
  return makeShow({
    id: 5183,
    name: 'Subete ga F ni Naru: The Perfect Insider',
    network: {
      id: 131,
      name: 'Fuji TV',
      country: { name: 'Japan', code: 'JP', timezone: 'Asia/Tokyo' },
      officialSite: null,
    },
    webChannel: {
      id: 20,
      name: 'Crunchyroll',
      country: null,
      officialSite: 'https://www.crunchyroll.com/',
    },
  });
}

/** Id 6578, with neither a `network` nor a `webChannel`. */
export function supernaturalTheAnimation(): Show {
  return makeShow({
    id: 6578,
    name: 'Supernatural: The Animation',
    network: null,
    webChannel: null,
  });
}
