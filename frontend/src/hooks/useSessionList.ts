import { useState, useEffect, useCallback } from 'react';
import { api, type SessionSummary } from '../api/client.ts';

export function useSessionList(pollMs = 3000) {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setSessions(await api.sessions.list());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load sessions');
    }
  }, []);

  useEffect(() => {
    void refresh();
    const interval = setInterval(() => void refresh(), pollMs);
    return () => clearInterval(interval);
  }, [refresh, pollMs]);

  return { sessions, error, refresh };
}
