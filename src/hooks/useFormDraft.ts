import { useCallback, useEffect, useState } from 'react';

const DRAFT_TTL_MS = 1000 * 60 * 60 * 4; // 4 horas

interface DraftEnvelope<T> {
  data: T;
  savedAt: number;
}

function readDraftFromSession<T>(storageKey: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DraftEnvelope<T>;
    if (!parsed || typeof parsed.savedAt !== 'number') {
      window.sessionStorage.removeItem(storageKey);
      return null;
    }
    if (Date.now() - parsed.savedAt > DRAFT_TTL_MS) {
      window.sessionStorage.removeItem(storageKey);
      return null;
    }
    return parsed.data;
  } catch {
    window.sessionStorage.removeItem(storageKey);
    return null;
  }
}

export function useFormDraft<T>(formKey: string, enabled = true) {
  const storageKey = `catherino:draft:${formKey}`;
  const [draft, setDraft] = useState<T | null>(() =>
    enabled ? readDraftFromSession<T>(storageKey) : null,
  );

  useEffect(() => {
    if (!enabled) {
      setDraft(null);
      return;
    }
    setDraft(readDraftFromSession<T>(storageKey));
  }, [storageKey, enabled]);

  const saveDraft = useCallback(
    (data: T) => {
      if (!enabled || typeof window === 'undefined') return;
      try {
        const envelope: DraftEnvelope<T> = { data, savedAt: Date.now() };
        window.sessionStorage.setItem(storageKey, JSON.stringify(envelope));
        setDraft(data);
      } catch {
        // Ignorar errores de cuota de almacenamiento
      }
    },
    [storageKey, enabled],
  );

  const clearDraft = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(storageKey);
    }
    setDraft(null);
  }, [storageKey]);

  return {
    draft,
    hasDraft: draft !== null,
    saveDraft,
    clearDraft,
  };
}
