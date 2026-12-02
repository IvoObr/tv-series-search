import { setupServer } from 'msw/node';

// Starts with no handlers, so a test that does not declare its responses fails
// loudly instead of reaching the real API.
export const server = setupServer();
