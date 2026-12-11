export const LETTERS = 'abcdefghijklmnopqrs';
export const WILD = '*';

let nextUid = 1;
export const reserveUids = cs => { for (const c of cs) if (c && c.uid >= nextUid) nextUid = c.uid + 1; };

export function rollCode(id, cards, rand = Math.random) {
  const c = cards[id]; if (!c || c.wild || !c.codes) return WILD;
  const cs = [...c.codes]; return cs[rand() * cs.length | 0];
}
export function copy(id, cards, { up = false, rand = Math.random, code = null } = {}) {
  return { uid: nextUid++, id, up, code: code || rollCode(id, cards, rand) };
}
export function copyEntry(entry, cards, opts = {}) {
  const [id, code] = String(entry).split(':'); return copy(id, cards, { ...opts, code: code || null });
}
export function withCode(cp, cards, rand = Math.random) { if (cp && !cp.code) cp.code = rollCode(cp.id, cards, rand); return cp; }

export function compatible(cs) {
  if (cs.length <= 1) return true;
  if (cs.every(c => c.id === cs[0].id)) return true;
  return new Set(cs.map(c => c.code).filter(k => k !== WILD)).size <= 1;
}
export const codeLabel = code => (code === WILD ? '*' : String(code || '').toUpperCase());
