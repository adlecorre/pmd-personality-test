import { useCallback, useState } from 'react';
import { readStored, writeStored } from './storage.ts';

/** useState mirrored to localStorage under `key`. */
export function usePersistentState<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T,
): [T, (value: T) => void] {
  const [value, setValue] = useState(() => readStored(key, fallback, isValid));
  const update = useCallback(
    (next: T) => {
      setValue(next);
      writeStored(key, next);
    },
    [key],
  );
  return [value, update];
}
