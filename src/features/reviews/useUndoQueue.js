import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

export default function useUndoQueue({ onCommit, delayMs = 3000 } = {}) {
  const [pendingLabel, setPendingLabel] = useState(null);
  const pendingRef = useRef(null);
  const timerRef = useRef(null);
  const commitRef = useRef(onCommit);
  commitRef.current = onCommit;

  const clearTimer = useCallback(() => {
    if (timerRef.current != null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const flush = useCallback(() => {
    clearTimer();
    const entry = pendingRef.current;
    pendingRef.current = null;
    setPendingLabel(null);
    if (entry) commitRef.current?.(entry.payload);
  }, [clearTimer]);

  const enqueue = useCallback((payload, label = 'Review recorded', rollback) => {
    flush();
    pendingRef.current = { payload, rollback };
    setPendingLabel(label);
    timerRef.current = setTimeout(flush, delayMs);
  }, [delayMs, flush]);

  const undo = useCallback(() => {
    const entry = pendingRef.current;
    if (!entry) return false;
    clearTimer();
    pendingRef.current = null;
    setPendingLabel(null);
    entry.rollback?.();
    return true;
  }, [clearTimer]);

  useEffect(() => {
    const sub = AppState.addEventListener?.('change', status => {
      if (status !== 'active') flush();
    });
    return () => {
      sub?.remove?.();
      flush();
    };
  }, [flush]);

  return {
    pendingLabel,
    hasPending: Boolean(pendingLabel),
    enqueue,
    undo,
    flush,
  };
}
