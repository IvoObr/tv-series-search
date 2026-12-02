import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

// The query layer listens for `online` and `offline` but assumes a connection
// until one arrives, so a page opened offline would request and then report a
// failure. Seeding makes "nothing is requested" true on arrival too.
export function syncOnlineFromNavigator(): void {
  onlineManager.setOnline(navigator.onLine);
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
  );
}
