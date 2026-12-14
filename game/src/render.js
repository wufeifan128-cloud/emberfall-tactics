// Canvas rendering: board, terrain art, unit silhouettes, overlays, HUD panels.
import { BOARD_X, BOARD_Y, CLASSES, COLS, ROWS, TERRAIN, TILE } from './config.js';
import { terrainAt, turnOrder } from './world.js';
import { attackTiles, key, previewAttack, reachableTiles } from './rules.js';

export const W = 1280, H = 800;
const PANEL_X = BOARD_X + COLS * TILE + 22;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawTerrain(ctx, state, t) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const ch = terrainAt(state, x, y), ter = TERRAIN[ch];
    const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
    ctx.fillStyle = (x + y) % 2 ? ter.fill : shade(ter.fill, 8);
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(20,16,10,.28)'; ctx.lineWidth = 1;
    ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
    const cx = px + TILE / 2, cy = py + TILE / 2;
    if (ch === 'F') { // pine trees
      for (const [ox, oy, s] of [[-16, 8, 1], [12, 12, .8], [0, -8, .9]]) {
        ctx.fillStyle = '#2e5230';
        ctx.beginPath(); ctx.moveTo(cx + ox, cy + oy - 22 * s);
        ctx.lineTo(cx + ox - 13 * s, cy + oy + 8 * s); ctx.lineTo(cx + ox + 13 * s, cy + oy + 8 * s);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#5a4030'; ctx.fillRect(cx + ox - 2, cy + oy + 8 * s, 4, 7);
      }
    } else if (ch === 'H') {
      ctx.fillStyle = 'rgba(90,70,40,.55)';
      ctx.beginPath(); ctx.moveTo(cx - 24, cy + 16); ctx.lineTo(cx, cy - 20); ctx.lineTo(cx + 24, cy + 16);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath(); ctx.moveTo(cx - 7, cy - 9); ctx.lineTo(cx, cy - 20); ctx.lineTo(cx + 7, cy - 9);
      ctx.closePath(); ctx.fill();
    } else if (ch === '~') {
      ctx.strokeStyle = 'rgba(210,235,250,.65)'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) {
        const wy = py + 18 + i * 20 + Math.sin(t / 500 + x + i) * 2;
        ctx.beginPath(); ctx.moveTo(px + 10, wy);
        ctx.quadraticCurveTo(px + TILE / 2, wy - 7, px + TILE - 10, wy); ctx.stroke();
      }
    } else if (ch === 'T') {
      ctx.fillStyle = '#6e5f4c'; ctx.fillRect(px + 12, py + 14, TILE - 24, TILE - 28);
      ctx.fillStyle = '#93836a';
      for (let i = 0; i < 4; i++) ctx.fillRect(px + 12 + i * 14, py + 8, 9, 10);
      ctx.fillStyle = '#3a2f22'; ctx.fillRect(cx - 6, cy + 2, 12, 20);
      ctx.fillStyle = '#ffb84d'; ctx.beginPath(); ctx.arc(cx, cy - 8, 4, 0, 7); ctx.fill();
    } else if (ch === 'R') {
      ctx.fillStyle = 'rgba(60,54,48,.7)';
      ctx.fillRect(px + 12, py + 30, 16, 26); ctx.fillRect(px + 44, py + 20, 14, 36);
      ctx.fillRect(px + 26, py + 46, 24, 10);
      ctx.fillStyle = 'rgba(230,220,200,.5)'; ctx.fillRect(px + 44, py + 20, 14, 5);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.10)';
      ctx.fillRect(px + 12 + ((x * 37 + y * 17) % 40), py + 14 + ((x * 13 + y * 29) % 44), 7, 3);
    }
  }
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16) + amt), g = Math.min(255, ((n >> 8) & 255) + amt), b = Math.min(255, (n & 255) + amt);
  return `rgb(${r},${g},${b})`;
}

// Distinct silhouette per class, drawn around (cx, cy) with radius r.
function drawUnitShape(ctx, unit, cx, cy, r) {
  const c = CLASSES[unit.cls];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(0,0,0,.30)';
  ctx.beginPath(); ctx.ellipse(0, r * .92, r * .8, r * .26, 0, 0, 7); ctx.fill();
  // body cloak
  ctx.fillStyle = c.color;
  ctx.beginPath();
  ctx.moveTo(-r * .62, r * .9); ctx.quadraticCurveTo(-r * .7, -r * .2, 0, -r * .55);
  ctx.quadraticCurveTo(r * .7, -r * .2, r * .62, r * .9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 2; ctx.stroke();
  // head
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(0, -r * .62, r * .34, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = c.trim; // hood / helm band
  ctx.beginPath(); ctx.arc(0, -r * .7, r * .36, Math.PI, 0); ctx.fill();
  ctx.fillStyle = c.color; ctx.fillRect(-r * .36, -r * .74, r * .72, r * .14);
  // weapon by shape
  ctx.strokeStyle = '#e8e2d4'; ctx.fillStyle = '#e8e2d4'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  const s = c.shape;
  if (s === 'shield') {
    ctx.fillStyle = c.trim;
    ctx.beginPath(); ctx.moveTo(-r * .95, -r * .35); ctx.lineTo(-r * .35, -r * .35);
    ctx.lineTo(-r * .35, r * .35); ctx.quadraticCurveTo(-r * .65, r * .75, -r * .95, r * .35);
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = c.color; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r * .55, r * .5); ctx.lineTo(r * 1.0, -r * .6); ctx.stroke();
  } else if (s === 'spear') {
    ctx.strokeStyle = '#8a6238'; ctx.beginPath(); ctx.moveTo(r * .7, r * .95); ctx.lineTo(r * .95, -r * 1.15); ctx.stroke();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath(); ctx.moveTo(r * .95, -r * 1.45); ctx.lineTo(r * .8, -r * 1.05); ctx.lineTo(r * 1.12, -r * 1.08);
    ctx.closePath(); ctx.fill();
  } else if (s === 'bow') {
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(r * .55, -r * .1, r * .75, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,240,230,.85)'; ctx.lineWidth = 1.4;
    const bx = r * .55 + Math.cos(1.25) * r * .75, by = Math.sin(1.25) * r * .75;
    ctx.beginPath(); ctx.moveTo(bx, -r * .1 - by); ctx.lineTo(bx, -r * .1 + by); ctx.stroke();
  } else if (s === 'staff' || s === 'orb') {
    ctx.strokeStyle = '#6b4a8a'; ctx.beginPath(); ctx.moveTo(r * .65, r * .9); ctx.lineTo(r * .8, -r * .8); ctx.stroke();
    const glow = ctx.createRadialGradient(r * .82, -r * .95, 1, r * .82, -r * .95, r * .5);
    glow.addColorStop(0, '#ffe9a8'); glow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(r * .82, -r * .95, r * .5, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb84d'; ctx.beginPath(); ctx.arc(r * .82, -r * .95, r * .2, 0, 7); ctx.fill();
  } else if (s === 'cross') {
    ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(r * .75, -r * .95); ctx.lineTo(r * .75, r * .1);
    ctx.moveTo(r * .45, -r * .65); ctx.lineTo(r * 1.05, -r * .65); ctx.stroke();
  } else if (s === 'axe') {
    ctx.strokeStyle = '#7a5230'; ctx.beginPath(); ctx.moveTo(r * .5, r * .8); ctx.lineTo(r * .9, -r * .7); ctx.stroke();
    ctx.fillStyle = '#c9ccd4';
    ctx.beginPath(); ctx.moveTo(r * .9, -r * 1.05); ctx.quadraticCurveTo(r * 1.5, -r * .6, r * .95, -r * .15);
    ctx.lineTo(r * .72, -r * .55); ctx.closePath(); ctx.fill();
  } else if (s === 'dagger') {
    ctx.beginPath(); ctx.moveTo(r * .55, r * .35); ctx.lineTo(r * 1.05, -r * .45); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * .55, r * .35); ctx.lineTo(-r * 1.0, -r * .3); ctx.stroke();
  } else if (s === 'sling') {
    ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(r * .7, -r * .75, r * .42, 0, 5.2); ctx.stroke();
    ctx.fillStyle = '#9a9a9a'; ctx.beginPath(); ctx.arc(r * 1.05, -r * .95, r * .16, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawUnits(ctx, state, t) {
  for (const u of state.units) {
    if (!u.alive) continue;
    const cx = BOARD_X + u.x * TILE + TILE / 2 + (u.lungeX || 0);
    const cy = BOARD_Y + u.y * TILE + TILE / 2 + Math.sin(t / 420 + u.id * 1.7) * 1.6 + (u.lungeY || 0);
    const done = u.side === 'hero' && state.phase === 'hero' && u.acted;
    ctx.save();
    if (done) ctx.globalAlpha = 0.45;
    // side ring
    ctx.strokeStyle = u.side === 'hero' ? '#ffd27a' : '#ff7a6b';
    ctx.lineWidth = u.boss ? 4 : 2.6;
    ctx.beginPath(); ctx.ellipse(cx, cy + 26, 26, 9, 0, 0, 7); ctx.stroke();
    drawUnitShape(ctx, u, cx, cy, u.boss ? 27 : 23);
    if (u.flash > 0) {
      ctx.globalAlpha = Math.min(0.75, u.flash);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(cx, cy - 4, 27, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // hp bar
    const bw = 52, bx = cx - bw / 2, by = BOARD_Y + u.y * TILE + 4;
    ctx.fillStyle = 'rgba(10,8,6,.72)'; rr(ctx, bx - 1, by - 1, bw + 2, 9, 3); ctx.fill();
    const frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = frac > .5 ? '#7ed957' : frac > .25 ? '#ffb84d' : '#ff5a4d';
    if (frac > 0) { rr(ctx, bx, by, bw * frac, 7, 3); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(`${u.hp}`, cx, by + 7.5);
    if (u.stunned) {
      ctx.font = '15px system-ui'; ctx.fillText('💫', cx + 22, cy - 26);
    }
    ctx.restore();
  }
}

function drawOverlays(ctx, state, t) {
  const sel = state.selected;
  if (sel && sel.alive && state.phase === 'hero' && !sel.acted) {
    const pulse = 0.30 + Math.sin(t / 220) * 0.07;
    if (state.mode === 'move') {
      for (const [k] of reachableTiles(state, sel)) {
        const [x, y] = k.split(',').map(Number);
        ctx.fillStyle = `rgba(90,170,255,${pulse + 0.1})`;
        ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
      }
    } else {
      for (const [x, y] of attackTiles(state, sel)) {
        ctx.fillStyle = state.mode === 'skill' ? `rgba(255,170,60,${pulse + 0.12})` : `rgba(255,90,70,${pulse + 0.1})`;
        ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
      }
    }
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 3;
    ctx.strokeRect(BOARD_X + sel.x * TILE + 2, BOARD_Y + sel.y * TILE + 2, TILE - 4, TILE - 4);
  }
  if (state.hover) {
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2;
    ctx.strokeRect(BOARD_X + state.hover.x * TILE + 1, BOARD_Y + state.hover.y * TILE + 1, TILE - 2, TILE - 2);
  }
  // projectiles + floaters
  for (const p of state.projectiles) {
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x - p.vx * 3, p.y - p.vy * 3); ctx.lineTo(p.x, p.y); ctx.stroke();
  }
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = `bold ${f.size || 24}px system-ui`;
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,12,6,.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
}

export const BUTTONS = [
  { id: 'attack', label: '⚔ Attack', x: PANEL_X, y: 470, w: 132, h: 44 },
  { id: 'skill', label: '✦ Skill', x: PANEL_X + 142, y: 470, w: 132, h: 44 },
  { id: 'wait', label: '⏳ Wait', x: PANEL_X, y: 522, w: 132, h: 44 },
  { id: 'endturn', label: '▶ End Turn', x: PANEL_X + 142, y: 522, w: 132, h: 44 },
];

function drawPanel(ctx, state) {
  const x = PANEL_X, w = W - PANEL_X - 24;
  ctx.fillStyle = 'rgba(32,25,19,.94)'; rr(ctx, x - 8, 84, w + 16, 624, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,122,.35)'; ctx.lineWidth = 1.5; rr(ctx, x - 8, 84, w + 16, 624, 14); ctx.stroke();
  ctx.textAlign = 'left';
  // turn order strip
  ctx.fillStyle = '#ffd27a'; ctx.font = 'bold 15px system-ui';
  ctx.fillText(`ROUND ${state.round} · ${state.phase === 'hero' ? 'YOUR TURN' : state.phase === 'foe' ? 'ENEMY TURN' : ''}`, x, 112);
  const order = turnOrder(state).slice(0, 8);
  order.forEach((u, i) => {
    const ox = x + i * 35, oy = 124;
    ctx.save();
    if (u.acted && u.side === 'hero') ctx.globalAlpha = .4;
    ctx.fillStyle = u.side === 'hero' ? 'rgba(255,210,122,.16)' : 'rgba(255,110,90,.16)';
    rr(ctx, ox, oy, 31, 38, 6); ctx.fill();
    drawUnitShape(ctx, u, ox + 15.5, oy + 20, 11);
    ctx.restore();
  });
  // selected unit card
  const sel = state.selected;
  ctx.fillStyle = '#f3e9d4'; ctx.font = 'bold 21px system-ui';
  if (sel) {
    const c = CLASSES[sel.cls];
    ctx.fillText(`${sel.name}`, x, 196);
    ctx.font = '14px system-ui'; ctx.fillStyle = '#cbbd9d';
    ctx.fillText(`${c.label} · HP ${sel.hp}/${sel.maxHp} · ATK ${sel.atk} · DEF ${sel.def}`, x, 218);
    ctx.fillText(`Move ${sel.move} · Range ${sel.range[0]}–${sel.range[1]} · Speed ${sel.speed}`, x, 238);
    ctx.fillStyle = '#ffd27a'; ctx.font = 'bold 14px system-ui';
    ctx.fillText(`✦ ${c.skill}`, x, 264);
    ctx.fillStyle = '#cbbd9d'; ctx.font = '13px system-ui';
    wrapText(ctx, c.skillText, x, 282, w, 17);
  } else {
    ctx.fillText(state.phase === 'hero' ? 'Select a hero' : 'Enemy moves…', x, 196);
    ctx.font = '14px system-ui'; ctx.fillStyle = '#cbbd9d';
    wrapText(ctx, 'Click a gold-ringed hero, blue tiles to move, then Attack or Skill. Forest, ruins and forts give cover; hills extend range.', x, 222, w, 19);
  }
  // hover preview
  const pv = state.preview;
  if (pv) {
    ctx.fillStyle = 'rgba(255,90,70,.14)'; rr(ctx, x, 318, w, 92, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,140,110,.5)'; rr(ctx, x, 318, w, 92, 10); ctx.stroke();
    ctx.fillStyle = '#ffd9d0'; ctx.font = 'bold 16px system-ui';
    ctx.fillText(pv.title, x + 12, 342);
    ctx.font = '14px system-ui'; ctx.fillStyle = '#f3e9d4';
    pv.lines.forEach((ln, i) => ctx.fillText(ln, x + 12, 364 + i * 19));
  } else if (state.hover) {
    const ter = TERRAIN[terrainAt(state, state.hover.x, state.hover.y)];
    ctx.fillStyle = '#cbbd9d'; ctx.font = '14px system-ui';
    const bits = [`${ter.name}`];
    if (ter.def) bits.push(`+${ter.def} def`);
    if (ter.cover) bits.push(`${ter.cover}% cover`);
    if (ter.heal) bits.push(`heals ${ter.heal}/turn`);
    if (ter.cost > 50) bits.push('impassable');
    ctx.fillText(bits.join(' · '), x, 342);
  }
  // buttons
  for (const b of BUTTONS) {
    const active = (b.id === state.mode) || (b.id === 'skill' && state.mode === 'skill');
    const enabled = state.phase === 'hero' && !state.animating &&
      (b.id === 'endturn' || (sel && !sel.acted));
    ctx.save();
    if (!enabled) ctx.globalAlpha = .38;
    ctx.fillStyle = active ? '#b4762a' : '#4a3a28';
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = active ? '#ffd27a' : 'rgba(255,210,122,.4)'; ctx.lineWidth = 1.6;
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.stroke();
    ctx.fillStyle = '#fff3dd'; ctx.font = 'bold 16px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 28);
    ctx.restore();
  }
  ctx.textAlign = 'left';
  // battle log
  ctx.fillStyle = '#8f8168'; ctx.font = 'bold 12px system-ui';
  ctx.fillText('BATTLE LOG', x, 592);
  ctx.font = '12.5px system-ui'; ctx.fillStyle = '#d8cbb0';
  state.log.slice(-5).forEach((ln, i) => {
    ctx.fillText(ln.length > 44 ? ln.slice(0, 44) + '…' : ln, x, 612 + i * 17);
  });
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh; line = ''; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

export function render(ctx, state, t) {
  // backdrop: dusk gradient + ember motes
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2b1d16'); g.addColorStop(.55, '#1d150f'); g.addColorStop(1, '#120d0a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) {
    const ex = (i * 173 + Math.sin(t / 900 + i) * 14) % W;
    const ey = H - ((i * 97 + t / 26) % H);
    ctx.fillStyle = `rgba(255,${150 + (i % 60)},70,${0.14 + (i % 5) * 0.05})`;
    ctx.beginPath(); ctx.arc(ex, ey, 1.6 + (i % 3), 0, 7); ctx.fill();
  }
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - .5) * state.shake, (Math.random() - .5) * state.shake);
  // title bar
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd27a'; ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('🔥 Emberfall Tactics', BOARD_X, 46);
  ctx.fillStyle = '#cbbd9d'; ctx.font = '15px system-ui';
  ctx.fillText(state.map.name + '  ·  defeat every enemy', BOARD_X + 2, 70);
  const heroes = state.units.filter(u => u.alive && u.side === 'hero').length;
  const foes = state.units.filter(u => u.alive && u.side === 'foe').length;
  ctx.textAlign = 'right'; ctx.font = 'bold 16px system-ui';
  ctx.fillStyle = '#ffd27a'; ctx.fillText(`Heroes ${heroes}`, BOARD_X + COLS * TILE, 40);
  ctx.fillStyle = '#ff9a8a'; ctx.fillText(`Enemies ${foes}`, BOARD_X + COLS * TILE, 62);
  ctx.textAlign = 'left';
  // board frame
  ctx.fillStyle = '#241a12';
  rr(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,122,.4)'; ctx.lineWidth = 2;
  rr(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 12); ctx.stroke();
  drawTerrain(ctx, state, t);
  drawOverlays(ctx, state, t);
  drawUnits(ctx, state, t);
  drawPanel(ctx, state);
  ctx.restore();
  if (state.phase === 'won' || state.phase === 'lost') drawEndBanner(ctx, state);
}

function drawEndBanner(ctx, state) {
  ctx.fillStyle = 'rgba(10,7,5,.62)'; ctx.fillRect(0, 0, W, H);
  const won = state.phase === 'won';
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillStyle = won ? '#ffd27a' : '#ff8a7a';
  ctx.fillText(won ? '🏆 VICTORY' : '💀 DEFEAT', W / 2, 330);
  ctx.font = '20px system-ui'; ctx.fillStyle = '#f3e9d4';
  ctx.fillText(won
    ? (state.mapIndex < 2 ? `${state.map.name} cleared in ${state.round} rounds. Heroes recover +8 HP.` : `The Emberlord falls. The lanterns of Emberfall burn again — campaign complete in ${state.round} rounds!`)
    : 'The ember fades… but tactics can be relearned. Try cover and focus fire.', W / 2, 376);
  ctx.font = 'bold 18px system-ui'; ctx.fillStyle = '#ffd27a';
  ctx.fillText(won && state.mapIndex < 2 ? 'Click to march to the next map ▶' : 'Click to play again ↻', W / 2, 430);
}
