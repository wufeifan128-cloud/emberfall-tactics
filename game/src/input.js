// Mouse + keyboard input: tile picking and panel buttons.
import { BOARD_X, BOARD_Y, COLS, ROWS, TILE } from './config.js';
import { BUTTONS } from './render.js';

export function tileFromEvent(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  const mx = (ev.clientX - rect.left) * (canvas.width / rect.width);
  const my = (ev.clientY - rect.top) * (canvas.height / rect.height);
  const x = Math.floor((mx - BOARD_X) / TILE);
  const y = Math.floor((my - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y, mx, my };
}

export function buttonFromEvent(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  const mx = (ev.clientX - rect.left) * (canvas.width / rect.width);
  const my = (ev.clientY - rect.top) * (canvas.height / rect.height);
  return BUTTONS.find(b => mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) || null;
}
