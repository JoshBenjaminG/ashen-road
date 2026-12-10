/* Card codes, after Battle Network's chip codes. Every card lists the codes its copies can carry (`codes`, five of the
   letters a..s, '*' among them for some), and each copy carries one: { uid, id, up, code }. '*' is wild.
   Cards marked wild in their data, and fused cards, are always '*'.
   The draft rule: the cards picked together in one draft must all be the same card, or all share one code; a wild
   matches any code. */
export const LETTERS = 'abcdefghijklmnopqrs';
export const WILD = '*';

let nextUid = 1;
/* after loading a saved deck, new copies must not reuse its ids */
export const reserveUids = cs => { for (const c of cs) if (c && c.uid >= nextUid) nextUid = c.uid + 1; };

/* the code a new copy of this card gets: one of its codes at random (wild cards: '*') */
export function rollCode(id, cards, rand = Math.random) {
  const c = cards[id]; if (!c || c.wild || !c.codes) return WILD;
  const cs = [...c.codes]; return cs[rand() * cs.length | 0];
}
/* a new copy; `code` fixes its code (the starter deck), otherwise it's rolled */
export function copy(id, cards, { up = false, rand = Math.random, code = null } = {}) {
  return { uid: nextUid++, id, up, code: code || rollCode(id, cards, rand) };
}
/* a deck entry, 'id' or 'id:code' (content/kit.js writes the starter deck that way), as a new copy */
export function copyEntry(entry, cards, opts = {}) {
  const [id, code] = String(entry).split(':'); return copy(id, cards, { ...opts, code: code || null });
}
/* a saved copy from before codes (it had a rank and suit): give it a code */
export function withCode(cp, cards, rand = Math.random) { if (cp && !cp.code) cp.code = rollCode(cp.id, cards, rand); return cp; }

/* can these cards be picked together in one draft? */
export function compatible(cs) {
  if (cs.length <= 1) return true;
  if (cs.every(c => c.id === cs[0].id)) return true;               // all the same card, whatever their codes
  return new Set(cs.map(c => c.code).filter(k => k !== WILD)).size <= 1;   // all one code, wilds filling in
}
export const codeLabel = code => (code === WILD ? '*' : String(code || '').toUpperCase());
