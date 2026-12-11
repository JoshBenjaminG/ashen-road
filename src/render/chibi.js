/* Kit on the grid map: a cute head, nothing else. A placeholder, drawn here as a pixel string in Kit's colours (her
   white hair with its orange tips, blue eyes) until real art replaces it: swap CHIBI for a sheet, or keep the string.
   chibiCanvas(palette) -> an 18×16 canvas; chibiURL(palette) -> the same as a data URL (the map viewer and the fight's peek) */
const CHIBI = [
  '......KKKKKK......',
  '....KKHHHHHHKK....',
  '...KHHHHHHHHHHK...',
  '..KHHHHHHHHHHHhK..',
  '.KHHHHHHHHHHHHHhK.',
  '.KHHhHHHHHHHhHHhK.',
  'KHHhSHHHHHHhSHHhdK',
  'KHhSSShHHHhSSShhdK',
  'KHhSKKSSSSSSKKShdK',
  'KhSSKEESSSSKEESShK',
  'KhSSKGESSSSKGESShK',
  'KASsSSSSSSSSSSsSAK',
  '.KASSSSSKKSSSSSAK.',
  '.KAKSSSSSSSSSSKAK.',
  '..KK.KKSSSSKK.KK..',
  '......KKKKKK......',
];
const ROLE = { K: 'outline', H: 'hair', h: 'hairDark', d: 'hairDeep', A: 'hairAccent', S: 'skin', s: 'skinShade', E: 'eye', G: 'glint' };
const FALLBACK = { outline: '#141217', hair: '#efe9df', hairDark: '#bdb2a5', hairDeep: '#7f766c', hairAccent: '#d0662c', skin: '#f7d7b9', skinShade: '#d48885', eye: '#3a83b4', glint: '#ffffff' };
export const CHIBI_W = CHIBI[0].length, CHIBI_H = CHIBI.length;

export function chibiCanvas(palette = {}) {
  const c = document.createElement('canvas'); c.width = CHIBI_W; c.height = CHIBI_H;
  const g = c.getContext('2d');
  CHIBI.forEach((row, y) => [...row].forEach((ch, x) => { const role = ROLE[ch]; if (!role) return; g.fillStyle = palette[role] || FALLBACK[role]; g.fillRect(x, y, 1, 1); }));
  return c;
}
export const chibiURL = palette => chibiCanvas(palette).toDataURL();
