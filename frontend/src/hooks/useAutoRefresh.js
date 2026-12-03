import { useEffect, useRef } from 'react';

export const REFRESH_MS = 4000;

export default function useAutoRefresh(callback, enabled = true) {
  const saved = useRef(callback);

  useEffect(() => {
    saved.current = callback;
  });

  useEffect(() => {
    if (!enabled) return undefined;

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') saved.current();
    }, REFRESH_MS);

    function onVisible() {
      if (document.visibilityState === 'visible') saved.current();
    }
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled]);
}
