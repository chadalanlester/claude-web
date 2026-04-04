import { useState, useEffect, useCallback } from 'react';
import { api, type Stats } from '../api/client.ts';

export function useTokenStats() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [lastFetched, setLastFetched] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    try {
      setStats(await api.stats.get());
      setLastFetched(new Date());
    } catch {
      // stats are non-critical; fail silently
    }
  }, []);

  useEffect(() => {
    void refresh();
    const interval = setInterval(() => void refresh(), 15 * 60 * 1000);
    return () => clearInterval(interval);
  }, [refresh]);

  return { stats, lastFetched, refresh };
}
