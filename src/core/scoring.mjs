import { rank, suit, val } from './cards.mjs';
import { best, layouts } from './melds.mjs';

export const RULES_VERSION = 'v4-25-100.1';
export const RULES = Object.freeze({ ginBonus: 25, undercutBonus: 25, target: 100, knockLimit: 10, stockFloor: 2 });

export function layoff(unmatched, knockerGroups) {
  const initial = knockerGroups.map(g => ({ ...g, len: g.ids.length }));
  let result = { deadwood: [...unmatched], laid: [], points: unmatched.reduce((s, c) => s + val(c), 0) };
  const seen = new Set();
  function explore(left, groups, laid) {
    const score = left.reduce((s, c) => s + val(c), 0);
    if (score < result.points) result = { deadwood: [...left], laid: [...laid], points: score };
    const key = left.slice().sort((a, b) => a - b).join(',') + '|' + groups.map(g => `${g.len}:${g.lo}:${g.hi}`).join(';');
    if (seen.has(key)) return;
    seen.add(key);
    for (let i = 0; i < left.length; i++) for (let j = 0; j < groups.length; j++) {
      const c = left[i], g = groups[j];
      const setOk = g.type === 'set' && g.len === 3 && rank(c) === g.rank;
      const runOk = g.type === 'run' && suit(c) === g.suit && (rank(c) === g.lo - 1 || rank(c) === g.hi + 1);
      if (!setOk && !runOk) continue;
      const next = groups.map((x, k) => k === j ? { ...x, len: x.len + 1, lo: Math.min(x.lo, rank(c)), hi: Math.max(x.hi, rank(c)) } : x);
      explore(left.filter((_, k) => k !== i), next, [...laid, c]);
    }
  }
  explore([...unmatched], initial, []);
  return result;
}

export function defenderBest(cs, knockerGroups, gin) {
  let chosen = null;
  for (const x of layouts(cs)) {
    const r = gin ? { deadwood: x.deadwood, laid: [], points: x.points } : layoff(x.deadwood, knockerGroups);
    if (!chosen || r.points < chosen.points || (r.points === chosen.points && r.laid.length > chosen.laid.length)) {
      chosen = { ...r, groups: x.groups };
    }
  }
  return chosen;
}

export function resolve(knocker, defender) {
  const dw = best(knocker).points;
  let opt = null;
  // Preserve v4: among minimum-deadwood layouts, maximize defender's remainder.
  // This is adjudication after knock, never an input to a policy decision.
  for (const k of layouts(knocker)) {
    if (k.points !== dw) continue;
    const d = defenderBest(defender, k.groups, dw === 0);
    if (!opt || d.points > opt.defender.points) opt = { knocker: k, defender: d };
  }
  const kind = dw === 0 ? 'gin' : opt.defender.points <= dw ? 'undercut' : 'knock';
  const winner = kind === 'undercut' ? 1 : 0;
  const points = kind === 'gin' ? RULES.ginBonus + opt.defender.points
    : kind === 'undercut' ? RULES.undercutBonus + dw - opt.defender.points : opt.defender.points - dw;
  return { kind, winner, points, knockDw: dw, defDw: opt.defender.points, ...opt };
}
