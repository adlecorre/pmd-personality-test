import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { STORAGE_KEYS } from '../app-config.ts';
import { isBoolean } from '../hooks/storage.ts';
import { usePersistentState } from '../hooks/usePersistentState.ts';
import { SoundEngine, type Sfx } from './sound-engine.ts';

interface SoundApi {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
  playSfx: (kind: Sfx) => void;
}

const SoundContext = createContext<SoundApi>({
  enabled: false,
  setEnabled: () => undefined,
  playSfx: () => undefined,
});

/**
 * Owns the sound engine. Sound is on by default but stays silent until the first user
 * gesture anywhere on the page; the choice is remembered across visits.
 */
export function SoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = usePersistentState(STORAGE_KEYS.sound, true, isBoolean);
  const [engine] = useState(() => new SoundEngine(enabled));

  useEffect(() => {
    engine.setEnabled(enabled);
  }, [engine, enabled]);

  useEffect(() => {
    const unlock = () => {
      engine.unlock();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [engine]);

  useEffect(
    () => () => {
      engine.dispose();
    },
    [engine],
  );

  const api = useMemo<SoundApi>(
    () => ({
      enabled,
      setEnabled,
      playSfx: (kind) => {
        engine.playSfx(kind);
      },
    }),
    [enabled, setEnabled, engine],
  );
  return <SoundContext.Provider value={api}>{children}</SoundContext.Provider>;
}

export function useSound(): SoundApi {
  return useContext(SoundContext);
}
