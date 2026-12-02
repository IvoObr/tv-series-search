import { act, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { UserEvent } from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { App } from '../App';
import { createQueryClient } from '../queryClient';
import { routes } from '../routes';

export interface MountedApp {
  user: UserEvent;
  /** The router's own history, not a re-mount at the previous URL. */
  back(): Promise<void>;
  currentUrl(): string;
}

/**
 * Mounts the whole application at `route`, with HTTP served by `server`.
 *
 * Tests that control the clock must install fake timers as
 * `vi.useFakeTimers({ shouldAdvanceTime: true })`, never bare. Testing Library
 * looks for a global `jest` to decide whether timers are faked; under Vitest
 * there is none, so it polls `waitFor` on a clock a bare `vi.useFakeTimers()`
 * has frozen and every `findBy*` hangs until the test times out, with nothing
 * naming the cause.
 */
export function renderApp(route = '/'): MountedApp {
  // `delay: null` types without awaiting between keystrokes. With fake timers
  // installed, waiting would let real time fire a debounce mid-word.
  const user = userEvent.setup({ delay: null });
  const router = createMemoryRouter(routes, { initialEntries: [route] });

  render(<App router={router} queryClient={createQueryClient()} />);

  return {
    user,
    back: () => act(() => router.navigate(-1)),
    currentUrl: () => `${router.state.location.pathname}${router.state.location.search}`,
  };
}
