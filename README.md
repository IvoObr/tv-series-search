# TV Series Search

Search [TVMaze](https://www.tvmaze.com/api) by name, open a show, share the URL. React, TypeScript, Vite, no backend.

## Running it

```sh
npm install
npm run dev
```

Vite prints the URL, usually <http://localhost:5173>. Needs Node 22.14 or newer, pinned in `.nvmrc`.

No API key and no proxy to run. The endpoints used here are public and send `access-control-allow-origin: *`, so the browser calls them directly.

The scripts worth knowing are `npm test`, `npm run build` and `npm run lint`. The rest are in `package.json`.

## Screenshots

![Search view, wide](docs/screenshots/search-wide.png)

![Detail view, wide](docs/screenshots/detail-wide.png)

Narrow viewport: the grid collapses to one column and the poster stacks above the facts.

![Search view, narrow](docs/screenshots/search-narrow.png)
![Detail view, narrow](docs/screenshots/detail-narrow.png)

## Code

`src/views/SearchView.tsx` is `/` and `src/views/DetailView.tsx` is `/shows/:showId`. The search term lives in `?q=` so a search can be shared. Typing is debounced 300ms, and the first write pushes a history entry while every write after it replaces, so back never lands on a half-typed query.

Loading and errors both go through `<QueryState>`. Under that, `src/api/` does the fetching, the timeout budget and the retry rules, with TanStack Query caching above it.

Timings: nothing for 400ms, then a skeleton, then at 3s a line saying the connection looks slow. At 10s the request is dropped and you get a Retry button. The 10s covers the whole operation rather than each attempt, which is why an error can never arrive later than that. It also means you don't reliably get all three attempts: a retry the remaining budget can't pay for is skipped instead. 404s aren't retried at all.

Two things that will bite you:

- Don't add request headers. TVMaze answers OPTIONS with a 405 and no CORS headers, so anything that triggers a preflight fails in the browser outright. `src/api/request.ts` sets no headers on purpose, and that's easy to undo without noticing.
- The nulls are worse than you'd guess from the docs. `docs/tvmaze-notes.md` has what the API actually returns.

## Tests

Vitest in jsdom, with Testing Library and MSW. Most tests mount the whole app at a route, let MSW answer the HTTP and assert on what a user can see. The retry policy and the HTML summary reducer are pure functions, so those get called directly.

## Time spent

About twelve hours against the brief's suggested five. The overrun went two places: the nullability work, which is the substance of this API rather than an edge case, and the error and slow-connection contract, which took real effort to test properly on a fake clock. Doing it in five would have meant cutting the second half of the test suite.

The responsive behaviour is the one part I can't claim is tested. jsdom has no layout engine, so it rests on the screenshots above and on me dragging a window around.

## What I'd add next

Episodes and seasons through `?embed=`, which is the obvious next screen. Then pagination, because `/search/shows` caps at ten results. `srcset`, since a phone currently downloads the same poster a desktop does and TVMaze offers two sizes. Playwright, for the breakpoints jsdom can't see.

Dark mode at some point.

## Attribution

Show data and images come from the [TVMaze API](https://www.tvmaze.com/api), used under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Every detail view links back to the show's own TVMaze page and names the licence.
