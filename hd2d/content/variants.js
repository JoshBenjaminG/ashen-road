/* Enemy looks: every enemy is Kit, recoloured and resized. Keys are her palette roles (assets/kit.json > palette);
   roles left out keep her own colour. scale stays a whole number so her pixels stay square. aura: embers and a
   coloured light that follow the fighter (the elite and the boss). Names, HP and attacks are in content/enemies.js. */
export const VARIANTS = {
  conscript: { name: 'Hollow Conscript', scale: 1, swap: {
    hair: '#8f8a86', hairDark: '#5f5a58', hairDeep: '#3c3837', cloth: '#3a2a22', clothLight: '#6e4b35',
    skirt: '#7a4a2e', skirtDark: '#4f2f1f', skin: '#cfc6bb', skinShade: '#9c8e86', eye: '#ff8a2a', glint: '#ffd9a0' } },
  gravepicker: { name: 'Gravepicker', scale: 1, swap: {
    hair: '#d8d2c4', hairDark: '#a49d90', hairDeep: '#6e685f', cloth: '#2a3326', clothLight: '#4d5a3f',
    skirt: '#46503a', skirtDark: '#2e3527', skin: '#c9c0aa', skinShade: '#958c78', eye: '#b9e07a' } },
  keybearer: { name: 'The Keybearer', scale: 1, swap: {
    hair: '#2e2b30', hairDark: '#1f1d22', hairDeep: '#151318', cloth: '#1d1b20', clothLight: '#8a6a2c',
    skirt: '#7a6030', skirtDark: '#4f3e1e', shirt: '#e0bf62', shirtShade: '#a88a3e', eye: '#e6bb55' } },
  sapper: { name: 'Cinder Sapper', scale: 1, swap: {
    hair: '#2a2426', hairDark: '#1c1819', hairDeep: '#121011', cloth: '#5a2a18', clothLight: '#c2501c',
    skirt: '#ec6418', skirtDark: '#9a3a14', eye: '#ffc46a' } },
  lancer: { name: 'Ash Lancer', scale: 1, swap: {
    hair: '#9fb4c4', hairDark: '#6a8090', hairDeep: '#44525e', cloth: '#3a3e44', clothLight: '#6a7078',
    skirt: '#5f858c', skirtDark: '#3e5a60', eye: '#c8f2e6' } },
  captain: { name: 'Cindermarch Captain', scale: 1, aura: { color: '#ff8a2a', light: 2.5, rate: .5 }, swap: {
    hair: '#b8382f', hairDark: '#86262a', hairDeep: '#4f1618', cloth: '#2a1416', clothLight: '#e0bf62',
    skirt: '#86262a', skirtDark: '#4f1618', boots: '#3a2a20', bootsDark: '#24190f', eye: '#ffc46a' } },
  revenant: { name: 'Ashen Revenant', scale: 2, aura: { color: '#ff7a2a', light: 5, rate: 1.4, trail: true }, swap: {
    hair: '#ffcf8a', hairDark: '#ff8a2a', hairDeep: '#c2501c', cloth: '#1a1517', clothLight: '#3a3035',
    skirt: '#2a2226', skirtDark: '#171214', skin: '#6a6266', skinShade: '#4a4448', shirt: '#ff8a2a', shirtShade: '#c2501c',
    eye: '#fff4d6', glint: '#ffffff' } },
};
