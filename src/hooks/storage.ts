/**
 * localStorage access that never throws: storage can be disabled, full, or blocked
 * (private mode, sandboxed iframes). Preferences then simply do not persist.
 */
export function readStored<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T,
): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const value: unknown = JSON.parse(raw);
    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function writeStored(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignored on purpose: see readStored.
  }
}

export const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
