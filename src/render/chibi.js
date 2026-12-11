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
const ROLE = { K: 'outline', H: 'hair', h: 'hairDark', d: 'hairDeep', A: 'hairAccent', S: 'skin', s: 'skinShade', E: 'eye', G: 'glint' };
const FALLBACK = { outline: '#27252e', hair: '#fffcf1', hairDark: '#d0d4e4', hairDeep: '#9295af', hairAccent: '#d0483e', skin: '#f7d7b9', skinShade: '#d48885', eye: '#3a83b4', glint: '#ffffff' };
export const CHIBI_W = CHIBI[0].length, CHIBI_H = CHIBI.length;

export function chibiCanvas(palette = {}) {
  const c = document.createElement('canvas'); c.width = CHIBI_W; c.height = CHIBI_H;
  const g = c.getContext('2d');
  CHIBI.forEach((row, y) => [...row].forEach((ch, x) => { const role = ROLE[ch]; if (!role) return; g.fillStyle = palette[role] || FALLBACK[role]; g.fillRect(x, y, 1, 1); }));
  return c;
}
export const chibiURL = palette => chibiCanvas(palette).toDataURL();
