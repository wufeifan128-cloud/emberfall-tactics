// Rules: movement reach (Dijkstra over terrain costs), range, damage preview.
import { COLS, ROWS, TERRAIN } from './config.js';
import { terrainAt, unitAt } from './world.js';

export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Tiles a unit can end its move on, with the path cost to each.
export function reachableTiles(state, unit) {
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [[0, unit.x, unit.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [cost, x, y] = queue.shift();
    if (cost > best.get(key(x, y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const step = TERRAIN[terrainAt(state, nx, ny)].cost;
      if (step > 50) continue;
      const occ = unitAt(state, nx, ny);
      if (occ && occ.side !== unit.side) continue; // cannot pass through enemies
      const nc = cost + step;
      if (nc > unit.move) continue;
      if (nc < (best.get(key(nx, ny)) ?? 99)) {
        best.set(key(nx, ny), nc);
        queue.push([nc, nx, ny]);
      }
    }
  }
  // Cannot stop on an occupied tile (except its own start).
  for (const k of [...best.keys()]) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(state, x, y);
    if (occ && occ !== unit) best.delete(k);
  }
  return best;
}

// Effective max range: hills extend ranged units by one.
export function maxRange(state, unit) {
  const hill = terrainAt(state, unit.x, unit.y) === 'H' && unit.range[1] > 1;
  return unit.range[1] + (hill ? 1 : 0);
}

export function inRange(state, unit, x, y) {
  const d = Math.abs(unit.x - x) + Math.abs(unit.y - y);
  return d >= unit.range[0] && d <= maxRange(state, unit);
}

// Every tile the unit could attack from where it stands.
export function attackTiles(state, unit) {
  const out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
    if (inRange(state, unit, x, y)) out.push([x, y]);
  return out;
}

// Damage + hit chance preview, with the reasons spelled out for the UI.
export function previewAttack(state, attacker, defender, skill) {
  const t = TERRAIN[terrainAt(state, defender.x, defender.y)];
  let atk = attacker.atk;
  const notes = [];
  if (skill && attacker.cls === 'lancer') {
    const bonus = Math.floor(attacker.movedTiles / 2) * 2;
    atk += bonus;
    notes.push(`charge +${bonus}`);
  }
  if (skill && attacker.cls === 'knight') notes.push('stuns on hit');
  if (skill && attacker.cls === 'archer') notes.push('pierces through');
  if (skill && attacker.cls === 'mage') notes.push('splash, ignores cover');
  const cover = skill && attacker.cls === 'mage' ? 0 : t.cover;
  const hit = Math.max(35, Math.min(100, 92 - cover));
  if (cover) notes.push(`${t.name} cover -${cover}%`);
  if (t.def) notes.push(`${t.name} +${t.def} def`);
  const dmg = Math.max(1, atk - defender.def - t.def);
  const counter = defender.alive && inRange(state, defender, attacker.x, attacker.y) && !skill;
  const counterDmg = counter
    ? Math.max(1, defender.atk - attacker.def - TERRAIN[terrainAt(state, attacker.x, attacker.y)].def)
    : 0;
  return { dmg, hit, notes, counterDmg, kills: dmg >= defender.hp };
}
