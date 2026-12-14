// World state: builds a battle from a map definition and owns turn order.
import { CLASSES, MAPS } from './config.js';

let nextId = 1;

export function makeUnit(cls, side, x, y, name) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, side, x, y, name: name || c.label,
    hp: c.hp, maxHp: c.hp, atk: c.atk, def: c.def, move: c.move,
    range: c.range, speed: c.speed, acted: false, movedTiles: 0,
    stunned: false, alive: true, flash: 0, lungeX: 0, lungeY: 0,
  };
}

export function newBattle(mapIndex, heroHp) {
  const map = MAPS[mapIndex];
  const units = [];
  for (const [cls, x, y] of map.heroes) {
    const u = makeUnit(cls, 'hero', x, y);
    if (heroHp && heroHp[cls] != null) u.hp = Math.max(1, Math.min(u.maxHp, heroHp[cls] + 8));
    units.push(u);
  }
  for (const [cls, x, y] of map.foes) units.push(makeUnit(cls, 'foe', x, y));
  if (mapIndex === 2) {
    const boss = units.find(u => u.cls === 'brute');
    boss.name = 'Emberlord'; boss.hp = boss.maxHp = 46; boss.atk = 13; boss.boss = true;
  }
  return {
    mapIndex, map, units, round: 1, phase: 'hero', // hero | foe | won | lost
    selected: null, mode: 'move', // move | attack | skill
    log: [`${map.name} — ${map.brief}`],
    floaters: [], projectiles: [], shake: 0, hover: null, animating: false,
  };
}

export function unitAt(state, x, y) {
  return state.units.find(u => u.alive && u.x === x && u.y === y) || null;
}

export function terrainAt(state, x, y) {
  return state.map.rows[y][x];
}

export function living(state, side) {
  return state.units.filter(u => u.alive && u.side === side);
}

// Initiative strip: fastest first, heroes win ties; acted units dim.
export function turnOrder(state) {
  return state.units.filter(u => u.alive)
    .slice().sort((a, b) => b.speed - a.speed || (a.side === 'hero' ? -1 : 1));
}

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 6) state.log.shift();
}
