import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Syncs a controlled text input with an external URL-backed value while
 * debouncing user edits before committing them back.
 */
export function useDebouncedField(
  externalValue: string,
  onCommit: (value: string) => void,
  delay = 300,
): [string, (next: string) => void] {
  const [draft, setDraft] = useState<string | null>(null);
  const [prevExternal, setPrevExternal] = useState(externalValue);
  const timerRef = useRef<number | undefined>(undefined);
  const onCommitRef = useRef(onCommit);

  if (externalValue !== prevExternal) {
    setPrevExternal(externalValue);
    setDraft(null);
  }

  useEffect(() => {
    onCommitRef.current = onCommit;
  }, [onCommit]);

  useEffect(() => {
    window.clearTimeout(timerRef.current);
    return () => window.clearTimeout(timerRef.current);
  }, [externalValue]);

  const handleChange = useCallback(
    (next: string) => {
      setDraft(next);
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        onCommitRef.current(next);
      }, delay);
    },
    [delay],
  );

  return [draft ?? externalValue, handleChange];
}
