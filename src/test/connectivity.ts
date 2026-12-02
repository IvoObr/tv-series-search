import { onTestFinished } from 'vitest';

/**
 * Makes the browser report itself offline for the rest of the test. Call it
 * before mounting, or the application starts up online and loses the connection
 * after its first request is already away.
 */
export function goOffline() {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
  window.dispatchEvent(new Event('offline'));

  onTestFinished(() => {
    // Deleting uncovers the real getter, rather than lying the other way.
    Reflect.deleteProperty(navigator, 'onLine');
    window.dispatchEvent(new Event('online'));
  });
}
