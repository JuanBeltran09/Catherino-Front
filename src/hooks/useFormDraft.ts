import { useCallback, useState } from 'react';

const DRAFT_TTL_MS = 1000 * 60 * 60 * 24; // 24 horas

interface DraftEnvelope<T> {
  data: T;
  savedAt: number;
}

function readDraftFromStorage<T>(storageKey: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DraftEnvelope<T>;
    if (!parsed || typeof parsed.savedAt !== 'number') {
      window.localStorage.removeItem(storageKey);
      return null;
    }
    if (Date.now() - parsed.savedAt > DRAFT_TTL_MS) {
      window.localStorage.removeItem(storageKey);
      return null;
    }
    return parsed.data;
  } catch {
    window.localStorage.removeItem(storageKey);
    return null;
  }
}

export function useFormDraft<T>(formKey: string, enabled = true) {
  const storageKey = `catherino:draft:${formKey}`;
  const [hasDraft, setHasDraft] = useState<boolean>(
    () => readDraftFromStorage<T>(storageKey) !== null,
  );

  const loadDraft = useCallback((): T | null => {
    const found = readDraftFromStorage<T>(storageKey);
    setHasDraft(found !== null);
    return found;
  }, [storageKey]);

  const saveDraft = useCallback(
    (data: T) => {
      if (!enabled || typeof window === 'undefined') return;
      try {
        const envelope: DraftEnvelope<T> = { data, savedAt: Date.now() };
        window.localStorage.setItem(storageKey, JSON.stringify(envelope));
        setHasDraft(true);
      } catch {
        // Ignorar errores de cuota de almacenamiento
      }
    },
    [storageKey, enabled],
  );

  const clearDraft = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(storageKey);
    }
    setHasDraft(false);
  }, [storageKey]);

  return {
    hasDraft,
    loadDraft,
    saveDraft,
    clearDraft,
  };
}
