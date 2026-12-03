import { useCallback, useEffect, useRef, useState } from "react";

// Keeps a dashboard fresh. `load` fetches the data; it receives { silent }, which
// is true for background refreshes (no loading skeletons, no flicker).
// Refreshes every `intervalMs` while the tab is visible, and when the tab comes
// back after being hidden for a while.
const useAutoRefresh = (load, { intervalMs = 5 * 60 * 1000, staleMs = 60 * 1000 } = {}) => {
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const loadRef = useRef(load);
  const busy = useRef(false);
  const last = useRef(0);
  loadRef.current = load;

  const run = useCallback(async (silent) => {
    if (busy.current) return;
    busy.current = true;
    setRefreshing(true);
    try {
      await loadRef.current({ silent });
      last.current = Date.now();
      setLastUpdated(new Date());
    } finally {
      busy.current = false;
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    run(false);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") run(true);
    }, intervalMs);
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - last.current > staleMs) {
        run(true);
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [run, intervalMs, staleMs]);

  return { refreshing, lastUpdated, refresh: () => run(true) };
};

export default useAutoRefresh;
