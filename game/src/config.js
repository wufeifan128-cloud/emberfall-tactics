// Static game data: board size, terrain, unit classes and campaign maps.
export const COLS = 10;
export const ROWS = 8;
export const TILE = 76;
export const BOARD_X = 36;
export const BOARD_Y = 92;

// Terrain: move cost to enter, defence bonus, hit penalty for attackers shooting in.
export const TERRAIN = {
  '.': { name: 'Plain',  cost: 1, def: 0, cover: 0,  fill: '#7d9b57', edge: '#6c8a4a' },
  'F': { name: 'Forest', cost: 2, def: 2, cover: 20, fill: '#4d7345', edge: '#3f6139' },
  'H': { name: 'Hill',   cost: 2, def: 1, cover: 10, fill: '#a98d5f', edge: '#93794e' },
  '~': { name: 'River',  cost: 99, def: 0, cover: 0, fill: '#3f6d8e', edge: '#355d7a' },
  'T': { name: 'Fort',   cost: 1, def: 3, cover: 15, fill: '#8a7a63', edge: '#74654f', heal: 4 },
  'R': { name: 'Ruins',  cost: 2, def: 2, cover: 25, fill: '#7b7268', edge: '#665e55' },
};

// Unit classes: silhouette key drives the drawn shape in render.js.
export const CLASSES = {
  knight: { label: 'Knight', hp: 30, atk: 10, def: 5, move: 4, range: [1, 1], speed: 5,
            skill: 'Shield Bash', skillText: 'Hit + stun: target skips its next turn.',
            color: '#4f83cc', trim: '#d8e6f5', shape: 'shield' },
  lancer: { label: 'Lancer', hp: 24, atk: 11, def: 3, move: 6, range: [1, 1], speed: 8,
            skill: 'Ember Charge', skillText: '+2 damage for every 2 tiles moved this turn.',
            color: '#d97b3f', trim: '#f7e3c8', shape: 'spear' },
  archer: { label: 'Archer', hp: 20, atk: 9, def: 2, move: 5, range: [2, 3], speed: 7,
            skill: 'Piercing Shot', skillText: 'Shoot through the target into the tile behind.',
            color: '#5da85f', trim: '#e2f2d8', shape: 'bow' },
  mage:   { label: 'Mage', hp: 18, atk: 12, def: 1, move: 4, range: [1, 2], speed: 4,
            skill: 'Fireball', skillText: 'Blast a tile and its neighbours; ignores cover.',
            color: '#9a5fc0', trim: '#ecd9f7', shape: 'staff' },
  cleric: { label: 'Cleric', hp: 21, atk: 7, def: 3, move: 5, range: [1, 2], speed: 6,
            skill: 'Mend', skillText: 'Heal an ally for 12 HP instead of attacking.',
            color: '#e3c15a', trim: '#fff3cf', shape: 'cross' },
  brute:  { label: 'Brute', hp: 34, atk: 11, def: 4, move: 4, range: [1, 1], speed: 3,
            skill: 'Cleave', skillText: 'Heavy swing.', color: '#b04a4a', trim: '#f3d3d3', shape: 'axe' },
  stalker:{ label: 'Stalker', hp: 20, atk: 10, def: 2, move: 6, range: [1, 1], speed: 9,
            skill: 'Ambush', skillText: 'Fast blades.', color: '#7a4a6b', trim: '#ecd7e6', shape: 'dagger' },
  hexer:  { label: 'Hexer', hp: 18, atk: 11, def: 1, move: 4, range: [1, 2], speed: 5,
            skill: 'Hex Bolt', skillText: 'Dark magic.', color: '#5a4a8a', trim: '#d9d2f2', shape: 'orb' },
  slinger:{ label: 'Slinger', hp: 19, atk: 8, def: 2, move: 5, range: [2, 3], speed: 6,
            skill: 'Stone Rain', skillText: 'Lobbed stones.', color: '#a06a3f', trim: '#f2e2cc', shape: 'sling' },
};

export const MAPS = [
  {
    name: 'Map 1 · Ember Ford',
    brief: 'Cross the ford. Forest and ruins blunt enemy shots — end turns in cover.',
    rows: [
      '..F....F..',
      '.F..~~..R.',
      '....~~....',
      '.H..~~..F.',
      '....~~....',
      '.R..~~..H.',
      '....~~..F.',
      '..F.T....F',
    ],
    heroes: [['knight', 1, 3], ['lancer', 1, 5], ['archer', 0, 2], ['mage', 0, 5], ['cleric', 1, 4]],
    foes: [['brute', 8, 3], ['stalker', 8, 5], ['slinger', 9, 2], ['hexer', 9, 5], ['stalker', 7, 4]],
  },
  {
    name: 'Map 2 · Ashen Ruins',
    brief: 'Hold the ruins. Hills extend archer and mage range by one.',
    rows: [
      '.F..RR..F.',
      '....RR....',
      '.H......H.',
      '..F.TT.F..',
      '..F.TT.F..',
      '.H......H.',
      '....RR....',
      '.F..RR..F.',
    ],
    heroes: [['knight', 1, 3], ['lancer', 1, 4], ['archer', 0, 2], ['mage', 0, 5], ['cleric', 1, 6]],
    foes: [['brute', 8, 3], ['brute', 8, 4], ['stalker', 7, 1], ['stalker', 7, 6], ['hexer', 9, 4], ['slinger', 9, 2]],
  },
  {
    name: 'Map 3 · The Last Lantern',
    brief: 'The Emberlord waits beyond the river. Stun him, burn him, finish him.',
    rows: [
      '..F.~~.F..',
      '.H..~~..H.',
      '....~~....',
      '.R..TT..R.',
      '....TT....',
      '.F..~~..F.',
      '....~~....',
      '..H.~~.H..',
    ],
    heroes: [['knight', 1, 3], ['lancer', 1, 5], ['archer', 0, 2], ['mage', 0, 5], ['cleric', 1, 4]],
    foes: [['brute', 8, 4], ['stalker', 7, 2], ['stalker', 7, 5], ['hexer', 9, 3], ['slinger', 9, 6], ['hexer', 8, 6]],
  },
];
