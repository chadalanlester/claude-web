import { useState, useEffect } from 'react';
import { api, type HistoryEntry, type StoredSession } from '../api/client.ts';

export function useHistoryList() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    void api.history.list().then(setEntries).catch(() => {});
  }, []);

  return entries;
}

export function useHistoryDetail(id: string) {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    void api.history.get(id).then((s) => { setSession(s); setLoading(false); }).catch(() => setLoading(false));
  }, [id]);

  return { session, loading };
}
