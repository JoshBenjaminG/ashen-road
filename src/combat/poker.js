/* Suits on card copies, and the draft's suit rule.
   A card copy is an object: { uid, id, up, suit: 's'|'h'|'d'|'c', wild }. Cards carry a suit but no value.
   Cards marked wild in their data (Steady Breath, Second Wind, Ashen Draught) have no suit.
   The draft's rule (rack: oneSuit): the cards picked in one draft can hold at most one of each suit; wild cards don't
   count toward any suit, so they can always be picked. (Older saves may carry a `rank` on copies; it's ignored.) */
export const SUITS = ['s', 'h', 'd', 'c'];
export const GLYPH = { s: '♠', h: '♥', d: '♦', c: '♣' };
export const SUIT_NAME = { s: 'spades', h: 'hearts', d: 'diamonds', c: 'clubs' };
export const RED = { h: true, d: true };

let nextUid = 1;
/* after loading a saved deck, new copies must not reuse its ids */
export const reserveUids = cs => { for (const c of cs) if (c && c.uid >= nextUid) nextUid = c.uid + 1; };
export function copy(id, cards, { up = false, rand = Math.random } = {}) {
  const wild = !!(cards[id] && cards[id].wild);
  return { uid: nextUid++, id, up, wild, suit: wild ? '' : SUITS[rand() * 4 | 0] };
}

/* would adding cp to the picks repeat a suit? (wild cards never do) */
export const suitTaken = (picked, cp) => !!cp && !cp.wild && !!cp.suit && picked.some(c => c && !c.wild && c.suit === cp.suit);
