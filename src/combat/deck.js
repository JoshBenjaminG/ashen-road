/* Card copies. A copy is { uid, id, up }: the card's id in content/cards.js, whether it's upgraded, and a uid that
   tells two copies of the same card apart (for saves and the deck viewer). */
let nextUid = 1;
/* after loading a saved deck, new copies must not reuse its ids */
export const reserveUids = cs => { for (const c of cs) if (c && c.uid >= nextUid) nextUid = c.uid + 1; };
export function copy(id, cards, { up = false } = {}) { return { uid: nextUid++, id, up }; }
