export interface Country {
  name: string;
  code: string;
  timezone: string;
}

// `network` and `webChannel` share this shape. A show may carry both, either or
// neither.
export interface Broadcaster {
  id: number;
  name: string;
  country: Country | null;
  officialSite: string | null;
}

export interface ShowImage {
  medium: string;
  original: string;
}

export interface Show {
  id: number;
  url: string;
  name: string;
  type: string;
  language: string | null;
  genres: string[];
  /** Seen: "Ended", "Running", "To Be Determined", but not an enum. */
  status: string;
  runtime: number | null;
  averageRuntime: number | null;
  premiered: string | null;
  /** `YYYY-MM-DD`. Null does not imply the show is still running. */
  ended: string | null;
  officialSite: string | null;
  schedule: { time: string; days: string[] };
  /** Null for most Shows, and never a zero. */
  rating: { average: number | null };
  weight: number;
  network: Broadcaster | null;
  webChannel: Broadcaster | null;
  dvdCountry: Country | null;
  externals: {
    tvrage: number | null;
    thetvdb: number | null;
    imdb: string | null;
  };
  image: ShowImage | null;
  /** An HTML string, which may also be null or empty. */
  summary: string | null;
  /** Unix seconds. */
  updated: number;
  _links: {
    self: { href: string };
    previousepisode?: { href: string; name?: string };
    nextepisode?: { href: string; name?: string };
  };
}

/** The score is relevance: not bounded by 1, not a percentage. */
export interface SearchResult {
  score: number;
  show: Show;
}
