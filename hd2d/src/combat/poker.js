/* Poker suits and values on card copies, and the hand rules for the Focus draft.
   A card copy is an object: { uid, id, up, rank: 2..14 (J=11 .. A=14), suit: 's'|'h'|'d'|'c', wild }.
   Cards marked wild in their data (Steady Breath, Second Wind, Ashen Draught) count as any suit and value.
   The cards picked together in a draft must make an exact hand, with no kickers. */
export const SUITS = ['s', 'h', 'd', 'c'];
export const GLYPH = { s: '♠', h: '♥', d: '♦', c: '♣' };
export const RED = { h: true, d: true };
export const rankLabel = r => ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' })[r] || String(r);

/* hands, best first; b is the bout's damage bonus before the tuning scale */
export const HANDS = {
  five: { n: 'Five of a kind', b: .60 }, sflush: { n: 'Straight flush', b: .50 }, quads: { n: 'Four of a kind', b: .40 },
  full: { n: 'Full house', b: .30 }, flush: { n: 'Flush', b: .22 }, straight: { n: 'Straight', b: .20 },
  trips: { n: 'Three of a kind', b: .15 }, twopair: { n: 'Two pair', b: .10 }, pair: { n: 'Pair', b: .05 }, high: { n: 'High card', b: 0 },
};

let nextUid = 1;
/* after loading a saved deck, new copies must not reuse its ids */
export const reserveUids = cs => { for (const c of cs) if (c && c.uid >= nextUid) nextUid = c.uid + 1; };
export function copy(id, cards, { up = false, rand = Math.random } = {}) {
  const wild = !!(cards[id] && cards[id].wild);
  return { uid: nextUid++, id, up, wild, rank: wild ? 0 : 2 + (rand() * 13 | 0), suit: wild ? '' : SUITS[rand() * 4 | 0] };
}

const counts = rs => { const m = new Map(); rs.forEach(r => m.set(r, (m.get(r) || 0) + 1)); return [...m.values()].sort((a, b) => b - a); };
function straightOk(rs) {             // the real ranks fit in five in a row (ace high or low), with no repeats
  if (new Set(rs).size !== rs.length) return false;
  if (!rs.length) return true;
  const fit = a => Math.max(...a) - Math.min(...a) <= 4;
  return fit(rs) || (rs.includes(14) && fit(rs.map(r => (r === 14 ? 1 : r))));
}

/* the hand these exact cards make, or null */
export function classify(cs) {
  const n = cs.length; if (!n) return null;
  if (n === 1) return 'high';
  const real = cs.filter(c => !c.wild), rs = real.map(c => c.rank), cnt = counts(rs), top = cnt[0] || 0;
  const allSame = cnt.length <= 1;               // every real card the same value; wilds fill the rest
  if (n === 2) return allSame ? 'pair' : null;
  if (n === 3) return allSame ? 'trips' : null;
  if (n === 4) { if (allSame) return 'quads'; if (cnt.length <= 2 && top <= 2) return 'twopair'; return null; }
  if (n === 5) {
    if (allSame) return 'five';
    const flush = new Set(real.map(c => c.suit)).size <= 1, straight = straightOk(rs);
    if (flush && straight) return 'sflush';
    if (cnt.length <= 2 && top <= 3) return 'full';
    if (flush) return 'flush';
    if (straight) return 'straight';
  }
  return null;
}

/* can the picked cards still grow into a hand with other cards from the pool, within `room` cards in all? */
export function feasible(picked, pool, room) {
  if (classify(picked)) return true;
  const rest = pool.filter(c => c && !picked.includes(c)), free = Math.min(room, 5) - picked.length;
  if (free <= 0) return false;
  for (let mask = 1; mask < 1 << rest.length; mask++) {
    let bits = 0; for (let k = 0; k < rest.length; k++) if (mask & (1 << k)) bits++;
    if (bits > free) continue;
    if (classify([...picked, ...rest.filter((_, k) => mask & (1 << k))])) return true;
  }
  return false;
}
