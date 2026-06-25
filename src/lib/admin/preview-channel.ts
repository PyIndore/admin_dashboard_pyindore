"use client";

/**
 * Cross-tab live preview. The editor publishes the current (unsaved) form payload
 * to localStorage; the preview tab — opened separately — reads it and re-renders on
 * the `storage` event (which fires in *other* tabs/windows). No saved data needed,
 * so brand-new items preview too. Consumed via `useSyncExternalStore`, so the raw
 * stored string is the snapshot (stable when unchanged).
 */

const key = (resource: string, id: string) => `pyindore-preview:${resource}:${id}`;

interface Envelope {
  values: Record<string, unknown>;
  t: number;
}

export function publishDraft(resource: string, id: string, values: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  try {
    const env: Envelope = { values, t: Date.now() };
    localStorage.setItem(key(resource, id), JSON.stringify(env));
  } catch {
    /* storage unavailable / quota — preview just falls back to saved data */
  }
}

/** Raw stored envelope string (stable identity when unchanged) for useSyncExternalStore. */
export function draftSnapshot(resource: string, id: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(key(resource, id));
  } catch {
    return null;
  }
}

/** Subscribe to cross-tab draft changes; the callback takes no args (snapshot is re-read). */
export function subscribeDraft(resource: string, id: string, cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const k = key(resource, id);
  const onStorage = (e: StorageEvent) => {
    if (e.key === k) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

export function parseDraftValues(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    return (JSON.parse(raw) as Envelope).values;
  } catch {
    return null;
  }
}
