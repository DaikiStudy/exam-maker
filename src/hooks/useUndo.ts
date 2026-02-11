import { useState, useCallback, useRef } from 'react';

export function useUndo<T>(maxHistory = 30) {
  const historyRef = useRef<T[]>([]);
  const [historyLength, setHistoryLength] = useState(0);

  const push = useCallback((currentValue: T) => {
    historyRef.current = [...historyRef.current.slice(-(maxHistory - 1)), currentValue];
    setHistoryLength(historyRef.current.length);
  }, [maxHistory]);

  const pop = useCallback((): T | undefined => {
    if (historyRef.current.length === 0) return undefined;
    const previous = historyRef.current[historyRef.current.length - 1];
    historyRef.current = historyRef.current.slice(0, -1);
    setHistoryLength(historyRef.current.length);
    return previous;
  }, []);

  const clear = useCallback(() => {
    historyRef.current = [];
    setHistoryLength(0);
  }, []);

  return { push, pop, clear, canUndo: historyLength > 0, historyLength };
}
