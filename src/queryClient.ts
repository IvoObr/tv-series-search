import { QueryClient } from '@tanstack/react-query';
import { syncOnlineFromNavigator } from './online';

const FIVE_MINUTES = 5 * 60 * 1000;
const THIRTY_MINUTES = 30 * 60 * 1000;

export function createQueryClient(): QueryClient {
  // Before any query can mount, so someone arriving offline is told so.
  syncOnlineFromNavigator();

  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: FIVE_MINUTES,
        gcTime: THIRTY_MINUTES,
        // Surprising to the user, and hostile to the API's rate limit.
        refetchOnWindowFocus: false,
        // Retrying belongs to the fetch layer, which owns the budget.
        retry: false,
      },
    },
  });
}
