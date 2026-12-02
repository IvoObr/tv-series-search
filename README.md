# TV Series Search

Search [TVMaze](https://www.tvmaze.com/api) by name and see details for a show. React, TypeScript
and Vite, no backend. Results arrive as you type, and each series gets its own URL you can share.

## Screenshots

![Search view, wide](docs/screenshots/search-wide.png)

![Detail view, wide](docs/screenshots/detail-wide.png)

On a narrow viewport the grid collapses to one column and the poster stacks above the facts.

![Search view, narrow](docs/screenshots/search-narrow.png)
![Detail view, narrow](docs/screenshots/detail-narrow.png)

## Running it

```sh
npm install
npm run dev
```

Then open the URL Vite prints, which is <http://localhost:5173> unless that port is taken. You'll
need Node 22.14 or newer, pinned in `.nvmrc`.

There's no API key to get and no proxy to run. The TVMaze endpoints used here are public and send
`access-control-allow-origin: *`, so the browser calls them directly.

## Scripts

| Script               | What it does                          |
| -------------------- | ------------------------------------- |
| `npm run dev`        | Start the development server          |
| `npm run build`      | Typecheck and build for production    |
| `npm run preview`    | Serve the production build locally    |
| `npm test`           | Run the test suite once               |
| `npm run test:watch` | Run the test suite in watch mode      |
| `npm run typecheck`  | Typecheck without emitting            |
| `npm run lint`       | Lint, and check formatting            |
| `npm run format`     | Rewrite files to the formatting rules |

CI runs typecheck, lint and test on every push.

## Where things are

Two views. `src/views/SearchView.tsx` is the search at `/`, and the query lives in the URL as `?q=`,
which makes a search shareable. Typing writes that parameter once per editing session and replaces
it after, so half-typed words stay out of the back button. `src/views/DetailView.tsx` sits at
`/shows/:showId` and fetches its own show. The identifier in the path is all it needs.

Waiting and failing are handled in one place, `<QueryState>` in `src/components/QueryState.tsx`.
Under that, `src/api/request.ts` and `src/api/retryPolicy.ts` do the fetching, the timeout budget
and the retry rules, with TanStack Query above them for caching. One error boundary sits on the
route table in `src/routes.tsx`.

Nothing shows for the first 400ms, then a skeleton, and at 3s a line saying the connection seems
slow. At 10s the request is abandoned and replaced by an error with a Retry button. That 10s is a
budget for the whole operation rather than a timeout per attempt, so three attempts cannot run past
it. And a 404 isn't retried.

What the API really returns, nulls included, is in [`docs/tvmaze-notes.md`](docs/tvmaze-notes.md).

## Tests

91 tests across 8 files, run by Vitest in jsdom with Testing Library and MSW. Most of them mount the
whole application at a route, let MSW answer the HTTP, and assert on what a user can see. The retry
policy and the HTML summary reducer are pure functions, so those get called directly.

No test touches the network.

## What I'd add next

- Cast, crew, episodes and seasons, all through `?embed=`. An episode list is the next screen.
- Search past ten results. `/search/shows` caps at ten, so going further means `/shows?page=`.
- A Playwright run in a real browser, for the breakpoints jsdom can't see and I checked by eye.
- `srcset`. Narrow viewports download the same poster wide ones do, and TVMaze offers two sizes.
- Something that announces arriving results. The waiting and error states are live regions already.
- Dark mode, and a less plain palette.

## Attribution

Show data and images come from the [TVMaze API](https://www.tvmaze.com/api), used under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) as its terms require. Every detail
view links back to that show on TVMaze and names the licence, and the API is called with `fetch`.
