import { emptyTendencies, validTendencies, recordHumanAction } from '../evaluation/play-tendencies.mjs';

export const TENDENCIES_KEY = 'gin-rummy:play-tendencies:v1';

// Persist aggregate counts only. Storage failures must never interrupt a match.
export function createTendencyTracker(getStorage = () => window.localStorage, lazy = false) {
  let storage, stats = emptyTendencies(), sessionOnly = false, recovered = false;
  function read() {
    const raw = storage.getItem(TENDENCIES_KEY);
    if (raw === null) return emptyTendencies();
    try {
      const parsed = JSON.parse(raw);
      if (validTendencies(parsed)) return parsed;
    } catch { /* Bad or incompatible data is not used. */ }
    recovered = true;
    return emptyTendencies();
  }
  try { storage = getStorage(); stats = read(); if(!lazy)storage.setItem(TENDENCIES_KEY, JSON.stringify(stats)); }
  catch { sessionOnly = true; }
  function refresh() {
    if (!sessionOnly) try { stats = read(); } catch { sessionOnly = true; }
  }
  function save() {
    if (!sessionOnly) try { storage.setItem(TENDENCIES_KEY, JSON.stringify(stats)); } catch { sessionOnly = true; }
  }
  return {
    snapshot() { refresh(); return { stats: { ...stats }, sessionOnly, recovered }; },
    record(observation, legal, action, publicEvents) {
      refresh(); stats = recordHumanAction(stats, observation, legal, action, publicEvents); save();
    },
    reset() { stats = emptyTendencies(); recovered = false; save(); },
    afterErase() {
      stats=emptyTendencies(); recovered=false;
      try { storage=getStorage(); sessionOnly=false; } catch { sessionOnly=true; }
    }
  };
}
