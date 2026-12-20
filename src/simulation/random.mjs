// Versioned FNV-1a seed hashing + Mulberry32. RNG closures expose no internal state.
export const RNG_VERSION = 'fnv1a-mulberry32.1';
export function createRng(seed) {
  let state = 2166136261;
  for (const c of String(seed)) state = Math.imul(state ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const stream = (seed, ...keys) => createRng(JSON.stringify([String(seed), ...keys]));
