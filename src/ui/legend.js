/* The controls legend under the stage, written from the current bindings (Settings > Controls). */
import { T } from '../tuning.js';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function writeLegend(el, C) {
  if (!el) return;
  const B = C.binds, k = (a, kind = 'keys') => B[a][kind].filter(v => v != null).map(v => `<kbd>${esc(C.name(v, kind))}</kbd>`).join('/') || '<em>unbound</em>';
  const DIRS = ['up', 'left', 'down', 'right'];
  const set = (kind, i) => DIRS.every(d => B[d][kind][i] != null) ? DIRS.map(d => `<kbd>${esc(C.name(B[d][kind][i], kind).replace('D-pad ', ''))}</kbd>`).join('') : '';
  const move = kind => [set(kind, 0), set(kind, 1)].filter(Boolean).join(' / ') || '<em>unbound</em>';
  const last = B['s' + (Math.max(1, Math.min(5, Math.round(T.handSize || 3))) - 1)];   // only the slots the hand has
  const slots = B.s0.keys[0] != null && last.keys[0] != null ? `<kbd>${esc(C.name(B.s0.keys[0]))}</kbd>–<kbd>${esc(C.name(last.keys[0]))}</kbd> play a slot · ` : '';
  el.innerHTML = `${move('keys')} move · ${k('use')} play card · ${slots}${k('prev')}/${k('next')} select · ${k('guard')} guard (press just before a hit to deflect) · ${k('dodge')} dodge ·
    ${k('flask')} tap: flask, hold: Focus (freezes the opponent) · guard + a melee card in the enemy's row: blink strike<br>
    <kbd>Esc</kbd> pause · <kbd>Tab</kbd> deck · <kbd>M</kbd> map · <kbd>I</kbd> card info · <kbd>\`</kbd> tuning · testing: <kbd>N</kbd> win the fight, <kbd>R</kbd> restart the Testing Grounds ·
    menus: arrows move, <kbd>Enter</kbd>/<kbd>Space</kbd> choose, <kbd>Esc</kbd> back · Settings rebinds every fight control<br>
    Pad: d-pad ${move('pad')} or stick move · ${k('use', 'pad')} play · ${k('prev', 'pad')}/${k('next', 'pad')} select · ${k('guard', 'pad')} guard · ${k('dodge', 'pad')} dodge · ${k('flask', 'pad')} flask/Focus ·
    <kbd>Y</kbd> card info · Menu pause · menus: A choose, B back, X deck, View map`;
}
