// Emberfall Tactics — game loop, player actions, combat resolution, enemy phase.
import { BOARD_X, BOARD_Y, CLASSES, TERRAIN, TILE } from './config.js';
import { living, newBattle, pushLog, terrainAt, unitAt } from './world.js';
import { attackTiles, inRange, key, previewAttack, reachableTiles } from './rules.js';
import { planEnemyMove } from './ai.js';
import { render } from './render.js';
import { buttonFromEvent, tileFromEvent } from './input.js';
import { sfx } from './audio.js';
import { shotKind, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let state = newBattle(0);
const shot = shotKind();
if (shot) stageShot(state, shot);

const sleep = ms => new Promise(r => setTimeout(r, ms));
const tileCenter = (x, y) => [BOARD_X + x * TILE + TILE / 2, BOARD_Y + y * TILE + TILE / 2];

function floater(x, y, text, color, size) {
  const [cx, cy] = tileCenter(x, y);
  state.floaters.push({ x: cx, y: cy - 34, text, color, size: size || 24, life: 1.4 });
}

async function animateMove(unit, tx, ty) {
  const [sx, sy] = tileCenter(unit.x, unit.y);
  const [ex, ey] = tileCenter(tx, ty);
  const steps = 14;
  for (let i = 1; i <= steps; i++) {
    unit.lungeX = (ex - sx) * (i / steps);
    unit.lungeY = (ey - sy) * (i / steps) - Math.sin(i / steps * Math.PI) * 10;
    await sleep(16);
  }
  unit.x = tx; unit.y = ty; unit.lungeX = 0; unit.lungeY = 0;
}

async function projectile(from, to, color, r) {
  const [sx, sy] = tileCenter(from.x, from.y);
  const [ex, ey] = tileCenter(to.x, to.y);
  const p = { x: sx, y: sy - 18, vx: 0, vy: 0, color, r: r || 5 };
  state.projectiles.push(p);
  const steps = 16;
  for (let i = 1; i <= steps; i++) {
    const f = i / steps;
    const nx = sx + (ex - sx) * f, ny = (sy - 18) + (ey - 18 - (sy - 18)) * f - Math.sin(f * Math.PI) * 34;
    p.vx = nx - p.x; p.vy = ny - p.y; p.x = nx; p.y = ny;
    await sleep(16);
  }
  state.projectiles = state.projectiles.filter(q => q !== p);
}

async function dealDamage(attacker, defender, skill) {
  const p = previewAttack(state, attacker, defender, skill);
  const ranged = attacker.range[1] > 1;
  if (ranged) { sfx.bow(); await projectile(attacker, defender, skill ? '#ffb84d' : '#e8e2d4', skill ? 8 : 4); }
  else {
    sfx.swing();
    attacker.lungeX = Math.sign(defender.x - attacker.x) * 22;
    attacker.lungeY = Math.sign(defender.y - attacker.y) * 22;
    await sleep(130);
    attacker.lungeX = 0; attacker.lungeY = 0;
  }
  if (Math.random() * 100 >= p.hit) {
    sfx.miss();
    floater(defender.x, defender.y, 'MISS', '#cfd8e3', 22);
    const why = p.notes.find(n => n.includes('cover')) || 'a lucky dodge';
    pushLog(state, `${attacker.name} misses ${defender.name} — ${why}.`);
    return false;
  }
  defender.hp -= p.dmg;
  defender.flash = 1;
  state.shake = Math.min(9, 3 + p.dmg * 0.4);
  sfx.hit();
  floater(defender.x, defender.y, `-${p.dmg}`, defender.side === 'hero' ? '#ff8a7a' : '#ffd27a', 27);
  pushLog(state, `${attacker.name} hits ${defender.name} for ${p.dmg}${skill ? ' (' + CLASSES[attacker.cls].skill + ')' : ''}.`);
  if (skill && attacker.cls === 'knight' && defender.hp > 0) {
    defender.stunned = true;
    floater(defender.x, defender.y, 'STUNNED', '#ffe9a8', 19);
    pushLog(state, `${defender.name} is stunned and will skip a turn.`);
  }
  if (defender.hp <= 0) {
    defender.hp = 0; defender.alive = false;
    sfx.death();
    floater(defender.x, defender.y, 'KO!', '#ff5a4d', 30);
    pushLog(state, `${defender.name} falls!`);
  }
  await sleep(260);
  return true;
}

async function resolveAttack(attacker, defender, skill) {
  const hit = await dealDamage(attacker, defender, skill);
  if (hit && skill && attacker.cls === 'archer') {
    const bx = defender.x + Math.sign(defender.x - attacker.x);
    const by = defender.y + Math.sign(defender.y - attacker.y);
    const behind = unitAt(state, bx, by);
    if (behind && behind.side !== attacker.side) {
      pushLog(state, 'The arrow pierces through!');
      await dealDamage(attacker, behind, false);
    }
  }
  if (skill && attacker.cls === 'mage') {
    sfx.fire(); state.shake = 10;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const u = unitAt(state, defender.x + dx, defender.y + dy);
      if (u && u.side !== attacker.side && u.alive) {
        u.hp -= 5; u.flash = 1;
        floater(u.x, u.y, '-5', '#ffb84d', 21);
        if (u.hp <= 0) { u.hp = 0; u.alive = false; floater(u.x, u.y, 'KO!', '#ff5a4d', 28); }
      }
    }
    await sleep(240);
  }
  // Counterattack when the defender survives in range (not vs skills).
  if (!skill && defender.alive && inRange(state, defender, attacker.x, attacker.y)) {
    pushLog(state, `${defender.name} counters!`);
    await dealDamage(defender, attacker, false);
  }
  checkEnd();
}

function checkEnd() {
  if (!living(state, 'foe').length) {
    state.phase = 'won'; sfx.win();
  } else if (!living(state, 'hero').length) {
    state.phase = 'lost'; sfx.lose();
  }
}

function finishHero(unit) {
  unit.acted = true;
  state.selected = null; state.mode = 'move'; state.preview = null;
  checkEnd();
  if (state.phase === 'hero' && living(state, 'hero').every(u => u.acted)) enemyPhase();
}

async function enemyPhase() {
  state.phase = 'foe'; state.selected = null; state.preview = null;
  pushLog(state, `— Enemy turn (round ${state.round}) —`);
  sfx.turn();
  await sleep(550);
  for (const foe of living(state, 'foe')) {
    if (!foe.alive || state.phase !== 'foe') continue;
    if (foe.stunned) {
      foe.stunned = false;
      floater(foe.x, foe.y, 'STUNNED', '#ffe9a8', 18);
      pushLog(state, `${foe.name} is stunned and skips its turn.`);
      await sleep(450); continue;
    }
    state.selected = foe;
    const plan = planEnemyMove(state, foe);
    if (plan && (plan.x !== foe.x || plan.y !== foe.y)) {
      sfx.move();
      foe.movedTiles = plan.cost;
      await animateMove(foe, plan.x, plan.y);
    }
    if (plan && plan.target && plan.target.alive) {
      await resolveAttack(foe, plan.target, false);
    }
    foe.acted = true;
    await sleep(300);
    if (state.phase !== 'foe') return;
  }
  // Fort healing + new round.
  for (const u of state.units) {
    if (u.alive && TERRAIN[terrainAt(state, u.x, u.y)].heal) {
      const amt = Math.min(TERRAIN[terrainAt(state, u.x, u.y)].heal, u.maxHp - u.hp);
      if (amt > 0) { u.hp += amt; floater(u.x, u.y, `+${amt}`, '#7ed957', 19); }
    }
    u.acted = false; u.movedTiles = 0;
  }
  state.round++;
  state.phase = 'hero'; state.selected = null;
  pushLog(state, `— Round ${state.round}: your turn —`);
  sfx.turn();
}

function updatePreview() {
  state.preview = null;
  const sel = state.selected;
  if (!sel || !state.hover || state.phase !== 'hero') return;
  const target = unitAt(state, state.hover.x, state.hover.y);
  if (!target) return;
  if (state.mode === 'skill' && sel.cls === 'cleric' && target.side === 'hero' && target !== sel
      && inRange(state, sel, target.x, target.y)) {
    state.preview = { title: `✦ Mend → ${target.name}`,
      lines: [`Heal ${Math.min(12, target.maxHp - target.hp)} HP (now ${target.hp}/${target.maxHp})`, 'No counter. Cleric ends turn.'] };
    return;
  }
  if ((state.mode === 'attack' || state.mode === 'skill') && target.side === 'foe'
      && inRange(state, sel, target.x, target.y)) {
    const skill = state.mode === 'skill';
    const p = previewAttack(state, sel, target, skill);
    state.preview = {
      title: `${skill ? '✦ ' + CLASSES[sel.cls].skill : '⚔ Attack'} → ${target.name} (${target.hp} HP)`,
      lines: [
        `${p.dmg} damage · ${p.hit}% hit${p.kills ? ' · LETHAL ☠' : ''}`,
        p.notes.length ? p.notes.join(' · ') : 'Clean shot, no cover.',
        p.counterDmg ? `Counter: ${p.counterDmg} damage back` : 'No counterattack.',
      ],
    };
  }
}

async function onTile(tile) {
  if (state.animating) return;
  if (state.phase === 'won' || state.phase === 'lost') return advanceCampaign();
  if (state.phase !== 'hero') return;
  const clicked = unitAt(state, tile.x, tile.y);
  const sel = state.selected;
  // Select / reselect a hero.
  if (clicked && clicked.side === 'hero' && !clicked.acted && state.mode === 'move') {
    state.selected = clicked; sfx.select(); updatePreview(); return;
  }
  if (!sel || sel.acted) return;
  if (state.mode === 'move') {
    const reach = reachableTiles(state, sel);
    const cost = reach.get(key(tile.x, tile.y));
    if (cost != null && (tile.x !== sel.x || tile.y !== sel.y)) {
      state.animating = true; sfx.move();
      sel.movedTiles = cost;
      await animateMove(sel, tile.x, tile.y);
      state.animating = false;
      state.mode = 'attack';
      pushLog(state, `${sel.name} moves ${cost} — now attack, skill, or wait.`);
      updatePreview();
    } else if (clicked === sel) {
      state.mode = 'attack'; updatePreview();
    }
    return;
  }
  // attack / skill targeting
  if (state.mode === 'skill' && sel.cls === 'cleric') {
    if (clicked && clicked.side === 'hero' && clicked !== sel && inRange(state, sel, clicked.x, clicked.y)) {
      state.animating = true;
      const amt = Math.min(12, clicked.maxHp - clicked.hp);
      clicked.hp += amt; sfx.heal();
      floater(clicked.x, clicked.y, `+${amt}`, '#7ed957', 26);
      pushLog(state, `${sel.name} mends ${clicked.name} for ${amt}.`);
      await sleep(350);
      state.animating = false;
      finishHero(sel);
    }
    return;
  }
  if (clicked && clicked.side === 'foe' && inRange(state, sel, clicked.x, clicked.y)) {
    state.animating = true;
    await resolveAttack(sel, clicked, state.mode === 'skill');
    state.animating = false;
    if (state.phase === 'hero') finishHero(sel);
  }
}

function advanceCampaign() {
  if (state.phase === 'won' && state.mapIndex < 2) {
    const hp = {};
    for (const u of state.units) if (u.side === 'hero') hp[u.cls] = u.alive ? u.hp : 1;
    state = newBattle(state.mapIndex + 1, hp);
  } else {
    state = newBattle(0);
  }
  sfx.turn();
}

canvas.addEventListener('mousemove', ev => {
  state.hover = tileFromEvent(canvas, ev);
  updatePreview();
});
canvas.addEventListener('click', async ev => {
  if (state.phase === 'won' || state.phase === 'lost') return advanceCampaign();
  const btn = buttonFromEvent(canvas, ev);
  if (btn && state.phase === 'hero' && !state.animating) {
    if (btn.id === 'endturn') {
      living(state, 'hero').forEach(u => { u.acted = true; });
      state.selected = null;
      return enemyPhase();
    }
    const sel = state.selected;
    if (!sel || sel.acted) return;
    if (btn.id === 'wait') { pushLog(state, `${sel.name} waits.`); return finishHero(sel); }
    state.mode = btn.id; sfx.select(); updatePreview();
    return;
  }
  const tile = tileFromEvent(canvas, ev);
  if (tile) onTile(tile);
});
window.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (k === 'a') state.mode = 'attack';
  if (k === 's') state.mode = 'skill';
  if (k === 'm' || k === 'escape') state.mode = 'move';
  if (k === ' ' || k === 'enter') {
    ev.preventDefault();
    if (state.phase === 'hero' && !state.animating) {
      living(state, 'hero').forEach(u => { u.acted = true; });
      enemyPhase();
    }
  }
  updatePreview();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last); last = now;
  for (const u of state.units) if (u.flash > 0) u.flash = Math.max(0, u.flash - dt / 320);
  state.shake = Math.max(0, state.shake - dt / 28);
  for (const f of state.floaters) { f.y -= dt / 26; f.life -= dt / 1100; }
  state.floaters = state.floaters.filter(f => f.life > 0);
  render(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (shot) updatePreview();
