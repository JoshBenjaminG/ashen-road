import { ACHIEVEMENTS } from '../../content/achievements.js';

export const ACH_KEY = 'ashenHD.achievements.v1';
const load = () => { try { return JSON.parse(localStorage.getItem(ACH_KEY) || 'null'); } catch (e) { return null; } };
const store = v => { try { if (v == null) localStorage.removeItem(ACH_KEY); else localStorage.setItem(ACH_KEY, JSON.stringify(v)); } catch (e) {} };

export function createAchievements({ list = ACHIEVEMENTS, onUnlock = () => {}, persist = true } = {}) {
  let mem = null;
  const state = () => { if (!mem) { const s = (persist && load()) || {}; mem = { got: { ...(s.got || {}) }, wins: s.wins | 0 }; } return mem; };
  const keep = () => { if (persist) store(state()); };
  function unlockWhere(test) {
    const s = state(), now = list.filter(a => !s.got[a.id] && test(a));
    if (!now.length) return now;
    const t = Date.now(); now.forEach(a => { s.got[a.id] = t; }); keep(); now.forEach(a => onUnlock(a));
    return now;
  }
  return {
    list,
    has: id => !!state().got[id],
    view() { const s = state(); return list.map(a => ({ ...a, at: s.got[a.id] || 0, progress: a.when === 'wins' ? Math.min(a.n, s.wins) : null })); },
    fight({ won, kind, act = 0, hp = 0, stats = {} }) {
      const s = state(); if (won) { s.wins++; keep(); }
      const boss = won && kind === 'boss';
      return unlockWhere(a => {
        switch (a.when) {
          case 'win': return won;
          case 'win_elite': return won && kind === 'elite';
          case 'boss': return boss && act + 1 === a.act;
          case 'deflects': return (stats.parries | 0) >= (a.n || 1);
          case 'blinks': return (stats.blinks | 0) >= (a.n || 1);
          case 'kicks': return (stats.kicks | 0) >= (a.n || 1);
          case 'flawless': return won && !(stats.taken > 0);
          case 'low_hp': return won && hp > 0 && hp <= a.n;
          case 'boss_no_flask': return boss && !(stats.flasks > 0);
          case 'wins': return s.wins >= a.n;
          default: return false;
        }
      });
    },
    end({ result, asc = 0 }) { return unlockWhere(a => (a.when === 'victory' && result === 'victory' && (asc | 0) >= (a.asc | 0)) || (a.when === 'defeat' && result === 'defeat')); },
    note(kind) { return unlockWhere(a => a.when === kind); },
    run(r) { return r ? unlockWhere(a => (a.when === 'gold' && r.gold >= a.n) || (a.when === 'relics' && (r.relics || []).length >= a.n)) : []; },
    reset() { mem = { got: {}, wins: 0 }; if (persist) store(null); },
  };
}
