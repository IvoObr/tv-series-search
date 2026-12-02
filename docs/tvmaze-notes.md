# TVMaze notes

What the code here relies on, from <https://www.tvmaze.com/api> and from calling the live API.

No API key, no auth, no proxy: the endpoints are CORS enabled and `access-control-allow-origin: *`
comes back on successes and errors alike.

Preflight is the catch, and it is not documented. `OPTIONS` answers 405 with no `access-control-allow-*`
headers at all, so any request that triggers a preflight fails in the browser. That rules out custom
headers and a JSON `Content-Type`, and it is why `request.ts` never sets `headers`.

`/search/shows?q=` returns `{ score, show }` wrappers, so read `result.show`. The `score` is
relevance and is not bounded by 1. It caps at 10 results and does not paginate; `&page=` and
`&limit=` change nothing. An unmatched or empty `q` is `200 []`, a missing `q` is `400`.

`/shows/:id` is the detail call, and its shape matches the shows nested in search results. A miss is
`404`, and so is a non-numeric id, with the body differing between the two: branch on the status,
not the body.

Nulls to expect: `image`, `summary` (null or `""`, and it is HTML), `rating.average` (never a zero),
`premiered`, `ended`, `officialSite`, `runtime`, `averageRuntime`, `language`, `network`,
`webChannel`, `network.officialSite`, `webChannel.country`. `genres` and `schedule.days` are never
null but are often empty. When `image` is present both `medium` and `original` are strings.

Two traps. `network` and `webChannel` are not mutually exclusive: a show can carry both, either or
neither. And `ended: null` does not mean a show is still running; some with status `Ended` have no
end date.

Rate limit is at least 20 calls per 10 seconds per IP. I never managed to get a 429 out of it, so
its body and headers are unverified and retry timing must not depend on reading a `Retry-After`.
What heavy parallelism does produce is TCP resets with no HTTP response at all, which reach the
browser as a rejected `fetch` carrying no status. Normal calls worked again twenty seconds later.

Licensing is CC BY-SA, satisfied by linking back to TVMaze with each show's own `url`.
