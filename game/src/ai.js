// Enemy AI: score every reachable tile + target, take the best trade.
// Prefers kills, focus fire on the wounded, cover terrain, and not eating counters.
import { TERRAIN } from './config.js';
import { living, terrainAt } from './world.js';
import { dist, inRange, previewAttack, reachableTiles } from './rules.js';

export function planEnemyMove(state, unit) {
  const heroes = living(state, 'hero');
  if (!heroes.length) return null;
  const reach = reachableTiles(state, unit);
  let best = null;
  for (const [k, cost] of reach) {
    const [x, y] = k.split(',').map(Number);
    const ghost = { ...unit, x, y, movedTiles: cost };
    const terrain = TERRAIN[terrainAt(state, x, y)];
    for (const hero of heroes) {
      if (!inRange(state, ghost, hero.x, hero.y)) continue;
      const p = previewAttack(state, ghost, hero, false);
      let score = p.dmg * (p.hit / 100) * 10;
      if (p.kills) score += 120;
      score += (1 - hero.hp / hero.maxHp) * 25;      // finish the wounded
      if (hero.cls === 'cleric' || hero.cls === 'mage') score += 12; // hunt back line
      score -= p.counterDmg * 6;
      score += terrain.def * 3 + terrain.cover * 0.15;
      if (!best || score > best.score) best = { score, x, y, cost, target: hero };
    }
  }
  if (best) return best;
  // No attack available: advance toward the nearest hero, favouring cover.
  let bestStep = null;
  for (const [k, cost] of reach) {
    const [x, y] = k.split(',').map(Number);
    const nearest = Math.min(...heroes.map(h => Math.abs(h.x - x) + Math.abs(h.y - y)));
    const terrain = TERRAIN[terrainAt(state, x, y)];
    const score = -nearest * 10 + terrain.def * 2 + terrain.cover * 0.1 - cost * 0.1;
    if (!bestStep || score > bestStep.score) bestStep = { score, x, y, cost, target: null };
  }
  return bestStep;
}

export function nearestHeroDistance(state, unit) {
  const heroes = living(state, 'hero');
  return heroes.length ? Math.min(...heroes.map(h => dist(unit, h))) : 99;
}
