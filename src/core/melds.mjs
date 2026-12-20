// v4 traversal and tie-breaking order are intentional: baseline policy uses them.
import { rank, suit, val } from './cards.mjs';

export function melds(cs) {
  const out = [], seen = new Set();
  const push = (ids, type) => {
    const mask = ids.reduce((m, id) => m | (1 << cs.indexOf(id)), 0);
    if (seen.has(mask)) return;
    seen.add(mask);
    out.push({ mask, ids, type, rank: rank(ids[0]), suit: suit(ids[0]),
      lo: Math.min(...ids.map(rank)), hi: Math.max(...ids.map(rank)) });
  };
  for (let r = 1; r <= 13; r++) {
    const a = cs.filter(c => rank(c) === r);
    if (a.length === 3) push(a, 'set');
    else if (a.length === 4) {
      for (let omit = 0; omit < 4; omit++) push(a.filter((_, i) => i !== omit), 'set');
      push(a, 'set');
    }
  }
  for (let s = 0; s < 4; s++) {
    const a = cs.filter(c => suit(c) === s).sort((a, b) => rank(a) - rank(b));
    for (let i = 0; i < a.length; i++) for (let j = i + 2; j < a.length; j++) {
      if (rank(a[j]) - rank(a[i]) === j - i) push(a.slice(i, j + 1), 'run');
      else break;
    }
  }
  return out;
}

export function best(cs) {
  const all = (1 << cs.length) - 1, ms = melds(cs), memo = new Map();
  function dp(mask) {
    if (!mask) return { points: 0, groups: [] };
    if (memo.has(mask)) return memo.get(mask);
    let i = 0;
    while (!(mask & (1 << i))) i++;
    const bit = 1 << i, rest = dp(mask ^ bit);
    let result = { points: val(cs[i]) + rest.points, groups: rest.groups };
    for (const m of ms) if ((m.mask & bit) && (m.mask & mask) === m.mask) {
      const a = dp(mask ^ m.mask);
      if (a.points < result.points || (a.points === result.points && a.groups.length + 1 > result.groups.length)) {
        result = { points: a.points, groups: [m, ...a.groups] };
      }
    }
    memo.set(mask, result);
    return result;
  }
  const result = dp(all), used = result.groups.reduce((x, g) => x | g.mask, 0);
  return { ...result, deadwood: cs.filter((_, i) => !(used & (1 << i))) };
}

export function layouts(cs) {
  const ms = melds(cs), total = cs.reduce((s, c) => s + val(c), 0), out = [];
  function rec(start, mask, groups, saved) {
    out.push({ points: total - saved, groups, mask, deadwood: cs.filter((_, i) => !(mask & (1 << i))) });
    for (let i = start; i < ms.length; i++) {
      const m = ms[i];
      if (!(mask & m.mask)) rec(i + 1, mask | m.mask, [...groups, m], saved + m.ids.reduce((s, c) => s + val(c), 0));
    }
  }
  rec(0, 0, [], 0);
  return out;
}
