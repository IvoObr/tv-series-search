import { useEffect, useState, type ReactNode } from 'react';
import { useOnline } from '../online';

// 400ms before a skeleton, so a fast answer never flashes one; 3s before we say
// the connection is slow; 10s before the request layer gives up.
const SKELETON_AFTER_MS = 400;

const SLOW_CONNECTION_AFTER_MS = 3_000;

const SLOW_CONNECTION_MESSAGE = 'Still loading: your connection seems slow.';

// One sentence for every failure, since none of the causes is something the
// user can act on. It names TVMaze, so our own crash page shares no wording.
const FAILURE_MESSAGE =
  'TVMaze could not be reached. Your connection may have dropped, or the API may be busy.';

const OFFLINE_MESSAGE =
  'You are offline. Nothing is being requested until your connection is back.';

type Rung = 'unremarked' | 'skeleton' | 'slow';

// Both guards are load-bearing. Resetting during render, not in an effect, is
// what stops a second search inheriting a slow first one's rung; the guard on
// the return covers the render that reset is still mid-flight on.
function useLoadingLadder(pending: boolean): Rung {
  const [wait, setWait] = useState({ pending, rung: 'unremarked' as Rung });

  if (wait.pending !== pending) {
    setWait({ pending, rung: 'unremarked' });
  }

  useEffect(() => {
    if (!pending) return;

    const climb = (rung: Rung) => () => setWait({ pending: true, rung });
    const timers = [
      setTimeout(climb('skeleton'), SKELETON_AFTER_MS),
      setTimeout(climb('slow'), SLOW_CONNECTION_AFTER_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [pending]);

  return pending && wait.pending ? wait.rung : 'unremarked';
}

export interface WatchedRequest {
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  refetch: () => void;
}

export interface QueryStateProps {
  request: WatchedRequest;
  /** A fragment: "search results" reads out as "Loading search results". */
  waitingFor: string;
  skeleton: ReactNode;
  children: ReactNode;
}

function OfflineBanner() {
  return (
    <p
      role="status"
      className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
    >
      {OFFLINE_MESSAGE}
    </p>
  );
}

function Failure({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4">
      <p className="text-sm text-red-900">{FAILURE_MESSAGE}</p>
      <button
        type="button"
        onClick={retry}
        className="mt-3 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
      >
        Retry
      </button>
    </div>
  );
}

export function QueryState({ request, waitingFor, skeleton, children }: QueryStateProps) {
  // A failed request asked again is a wait, not a failure, so a slow retry says
  // so instead of sitting under a stale error.
  const waiting = request.isLoading || (request.isError && request.isFetching);
  const rung = useLoadingLadder(waiting);
  const online = useOnline();

  const shown = waiting ? 'waiting' : request.isError ? 'failed' : 'answered';

  // The banner sits above whichever state is shown. Being offline explains the
  // page rather than replacing it, so fetched data stays readable.
  return (
    <>
      {!online && <OfflineBanner />}
      {shown === 'waiting' && <Waiting rung={rung} waitingFor={waitingFor} skeleton={skeleton} />}
      {shown === 'failed' && <Failure retry={request.refetch} />}
      {shown === 'answered' && children}
    </>
  );
}

function Waiting({
  rung,
  waitingFor,
  skeleton,
}: {
  rung: Rung;
  waitingFor: string;
  skeleton: ReactNode;
}) {
  return (
    <>
      {rung !== 'unremarked' && (
        <div role="status" aria-label={`Loading ${waitingFor}`} className="animate-pulse">
          {skeleton}
        </div>
      )}
      {rung === 'slow' && (
        <p role="status" className="mt-6 text-sm text-slate-600">
          {SLOW_CONNECTION_MESSAGE}
        </p>
      )}
    </>
  );
}
