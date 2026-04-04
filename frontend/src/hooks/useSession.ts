import { useState, useEffect, useRef, useCallback } from 'react';

export type OutputLine =
  | { kind: 'output'; text: string; ts: string }
  | { kind: 'tool_call'; tool: string; input: Record<string, unknown>; id: string; ts: string }
  | { kind: 'tool_result'; id: string; text: string; ts: string }
  | { kind: 'system'; text: string };

type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'done';

export function useSession(sessionId: string) {
  const [lines, setLines] = useState<OutputLine[]>([]);
  const [connState, setConnState] = useState<ConnectionState>('connecting');
  const wsRef = useRef<WebSocket | null>(null);
  const retryRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDoneRef = useRef(false);

  const connect = useCallback(() => {
    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${wsProto}//${window.location.host}/ws/${sessionId}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnState('connected');
      retryRef.current = 0;
    };

    ws.onmessage = (evt) => {
      const msg = JSON.parse(evt.data as string) as Record<string, unknown>;
      const type = msg.type as string;

      if (type === 'output') {
        setLines((prev) => [...prev, { kind: 'output', text: msg.text as string, ts: msg.ts as string }]);
      } else if (type === 'tool_call') {
        setLines((prev) => [...prev, { kind: 'tool_call', tool: msg.tool as string, input: msg.input as Record<string, unknown>, id: msg.id as string, ts: msg.ts as string }]);
      } else if (type === 'tool_result') {
        setLines((prev) => [...prev, { kind: 'tool_result', id: msg.id as string, text: msg.text as string, ts: msg.ts as string }]);
      } else if (type === 'done') {
        isDoneRef.current = true;
        setConnState('done');
      }
    };

    ws.onclose = () => {
      if (isDoneRef.current) return;
      const delay = Math.min(1000 * 2 ** retryRef.current, 30000);
      retryRef.current++;
      setConnState('reconnecting');
      setLines((prev) => [...prev, { kind: 'system', text: `Reconnecting in ${delay / 1000}s...` }]);
      retryTimerRef.current = setTimeout(connect, delay);
    };

    ws.onerror = () => ws.close();
  }, [sessionId]);

  useEffect(() => {
    connect();
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      wsRef.current?.close();
    };
  }, [sessionId]); // eslint-disable-line react-hooks/exhaustive-deps

  const sendPrompt = useCallback((text: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'prompt', text }));
      setLines((prev) => [...prev, { kind: 'system', text: `$ ${text}` }]);
    }
  }, []);

  return { lines, connState, sendPrompt };
}
