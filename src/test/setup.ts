import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetShowIds } from './fixtures';
import { server } from './server';

beforeAll(() => {
  // An unhandled request is a test that did not say what the network would do.
  server.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetShowIds();
});

afterAll(() => {
  server.close();
});
