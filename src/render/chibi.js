const CHIBI = [
  '..AA..KKKKKK......',
  '..AAKKHHHHHHKK....',
  '...KHHHHHHHHHHK...',
  '..KHHHHHHHHHHHhK..',
  '.KHHHHHHHHHHHHHhK.',
  '.KHHhHHHHHHHhHHhK.',
  'KHHhSHHHHHHhSHHhdK',
  'KHhSSShHHHhSSShhdK',
  'KHhSKKSSSSSSKKShdK',
  'KhSSKEESSSSKEESShK',
  'KhSSKGESSSSKGESShK',
  'KhSsSSSSSSSSSSsShK',
  '.KhSSSSSKKSSSSShK.',
  '.KhKSSSSSSSSSSKhK.',
  '..KK.KKSSSSKK.KK..',
  '......KKKKKK......',
];
const BLANK = [
  '......KKKKKK......',
  '....KKSSSSSSKK....',
  '...KSSSSSSSSSSK...',
  '..KSSSSSSSSSSSsK..',
  '..KSSSSSSSSSSSsK..',
  '..KSSSSSSSSSSSsK..',
  '..KSSSSSSSSSSSsK..',
  '..KSSSSSSSSSSSsK..',
  '..KSSSSSSSSSSSsK..',
  '..KSSSSSSSSSSSsK..',
  '...KSSSSSSSSSsK...',
  '...KSSSSSSSSSsK...',
  '....KSSSSSSSsK....',
  '....KsSSSSSssK....',
  '.....KKssssKK.....',
  '.......KKKK.......',
];
const ROLE = { K: 'outline', H: 'hair', h: 'hairDark', d: 'hairDeep', A: 'hairAccent', S: 'skin', s: 'skinShade', E: 'eye', G: 'glint', W: 'eyeWhite' };
const EYES = [[5, 9], [12, 9]];
const FALLBACK = { outline: '#27252e', hair: '#fffcf1', hairDark: '#d0d4e4', hairDeep: '#9295af', hairAccent: '#d0483e', skin: '#f7d7b9', skinShade: '#d48885', eye: '#3a83b4', glint: '#ffffff', eyeWhite: '#fdf4eb' };
export const CHIBI_W = CHIBI[0].length, CHIBI_H = CHIBI.length;

export function drawChibi(c, { palette = {}, faceless = false } = {}, look = null) {
  const g = c.getContext('2d'), fill = (x, y, role) => { g.fillStyle = palette[role] || FALLBACK[role]; g.fillRect(x, y, 1, 1); };
  g.clearRect(0, 0, CHIBI_W, CHIBI_H);
  (faceless ? BLANK : CHIBI).forEach((row, y) => [...row].forEach((ch, x) => { const role = ROLE[ch]; if (role) fill(x, y, role); }));
  if (faceless || !look || (!look.x && !look.y)) return c;
  for (const [ex, ey] of EYES) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
    const onX = !look.x || (look.x < 0 ? dx === 0 : dx === 1), onY = !look.y || (look.y < 0 ? dy === 0 : dy === 1);
    fill(ex + dx, ey + dy, onX && onY ? 'eye' : 'eyeWhite');
  }
  return c;
}
export function chibiCanvas(meta = {}, look = null) {
  const c = document.createElement('canvas'); c.width = CHIBI_W; c.height = CHIBI_H;
  return drawChibi(c, meta, look);
}
export const chibiURL = meta => chibiCanvas(meta).toDataURL();
