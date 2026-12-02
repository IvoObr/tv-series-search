import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { StrictMode, type ComponentProps } from 'react';
import { RouterProvider } from 'react-router';

type DataRouter = ComponentProps<typeof RouterProvider>['router'];

export interface AppProps {
  /** A browser router in `main.tsx`, a memory router in the tests. */
  router: DataRouter;
  queryClient: QueryClient;
}

export function App({ router, queryClient }: AppProps) {
  return (
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>
  );
}
