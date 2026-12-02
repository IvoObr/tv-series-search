// The last thing between a crash and a blank page, which is why it touches no
// data and makes no request. The way out is a plain anchor and not a router
// `Link`, which would navigate inside the router that just failed.
export function ApplicationError() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="mt-4 text-base text-slate-700">
        The application hit an unexpected problem and could not finish showing this page. Reloading
        usually clears it.
      </p>
      <p className="mt-4 text-sm">
        <a
          href="/"
          className="text-sky-700 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          Search for a show
        </a>
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-6 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
      >
        Reload the page
      </button>
    </main>
  );
}
