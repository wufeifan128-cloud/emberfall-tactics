// Screenshot staging: ?shot=cover|skill|enemy|victory sets up a readable scene
// so the maker's screenshots show the real game mid-battle.
import { unitAt } from './world.js';

export function stageShot(state, kind) {
  const hero = cls => state.units.find(u => u.side === 'hero' && u.cls === cls);
  const foe = cls => state.units.find(u => u.side === 'foe' && u.cls === cls);
  if (kind === 'cover' || kind === 'skill') {
    // Mid-battle: heroes advanced to the ford, archer selected, foe in range.
    const knight = hero('knight'), lancer = hero('lancer'), archer = hero('archer');
    const mage = hero('mage'), cleric = hero('cleric');
    Object.assign(knight, { x: kind === 'skill' ? 6 : 3, y: 4 });
    Object.assign(lancer, { x: 3, y: 5, movedTiles: 4 });
    Object.assign(archer, { x: 3, y: 3 }); Object.assign(mage, { x: 2, y: 5 });
    Object.assign(cleric, { x: 2, y: 4 });
    const brute = foe('brute'), stalker = foe('stalker');
    Object.assign(brute, { x: 6, y: 3, hp: 21 }); Object.assign(stalker, { x: 6, y: 5, hp: 13 });
    knight.hp = 24; lancer.hp = 19;
    state.round = 3;
    state.selected = kind === 'skill' ? knight : archer;
    state.mode = kind === 'skill' ? 'skill' : 'attack';
    state.hover = { x: 6, y: 3 };
    state.log = ['Round 3 — the ford is contested.', 'Ruins and forest blunt enemy shots.',
      kind === 'skill' ? 'Knight readies Shield Bash: stun the Brute.' : 'Archer draws on the Brute across the ford.'];
  } else if (kind === 'enemy') {
    const knight = hero('knight'), archer = hero('archer');
    Object.assign(knight, { x: 6, y: 4, hp: 17 }); Object.assign(archer, { x: 3, y: 2 });
    state.units.filter(u => u.side === 'hero').forEach(u => { u.acted = true; });
    state.phase = 'foe'; state.round = 4;
    state.selected = foe('stalker');
    Object.assign(state.selected, { x: 7, y: 4 });
    state.log = ['Enemy turn — the Stalker hunts the wounded Knight.', 'Cover and counters shape every trade.'];
  } else if (kind === 'victory') {
    state.units.filter(u => u.side === 'foe').forEach(u => { u.alive = false; u.hp = 0; });
    state.phase = 'won'; state.round = 6;
    state.log = ['Every enemy defeated.'];
  }
  return state;
}

export function shotKind() {
  const q = new URLSearchParams(location.search);
  return q.get('shot');
}
