'use strict';

/* ============================================================
   Constants, roster, chambers, boons
   ============================================================ */
const TAU = Math.PI * 2;
const HALF_PI = Math.PI / 2;
const WORLD = { w: 1200, h: 680, minX: 98, maxX: 1102, minY: 204, maxY: 620 };
const STORAGE_KEY = 'mk-vault-of-tartarus-best-v1';

const FIGHTERS = {
  scorpion: {
    id: 'scorpion',
    name: 'SCORPION',
    role: 'HELLFIRE RONIN',
    hp: 220,
    speed: 234,
    dmgMul: 1.0,
    atkSpeed: 1.0,
    dashCd: 0.86,
    cost: 28,
    radius: 21,
    accent: '#ff7a24',
    accent2: '#ffd166',
    specialName: 'HELLFIRE SPEAR',
    specialShort: 'SPEAR',
    specialIcon: 'assets/icons/fire-wave.svg',
    specialDesc: 'A chained spear that impales, drags, and ignites the first foe it strikes.',
    quote: 'BURN IN THE NETHERREALM.',
    finisherLabel: 'FATALITY',
  },
  subzero: {
    id: 'subzero',
    name: 'SUB-ZERO',
    role: 'CRYOMANCER',
    hp: 262,
    speed: 204,
    dmgMul: 1.08,
    atkSpeed: 0.94,
    dashCd: 0.96,
    cost: 30,
    radius: 22,
    accent: '#63d8ff',
    accent2: '#d4f7ff',
    specialName: 'ABSOLUTE ZERO',
    specialShort: 'ICE BLAST',
    specialIcon: 'assets/icons/ice-spear.svg',
    specialDesc: 'A freezing shard that locks enemies in ice. Frozen foes take bonus damage and can be shattered.',
    quote: 'STAY FROZEN.',
    finisherLabel: 'FATALITY',
  },
  kitana: {
    id: 'kitana',
    name: 'KITANA',
    role: 'FALLEN PRINCESS',
    hp: 196,
    speed: 260,
    dmgMul: 0.9,
    atkSpeed: 1.16,
    dashCd: 0.72,
    cost: 24,
    radius: 20,
    accent: '#7ea6ff',
    accent2: '#ffe3a1',
    specialName: 'FAN STORM',
    specialShort: 'FANS',
    specialIcon: 'assets/icons/handheld-fan.svg',
    specialDesc: 'Three razor fans fan out in a wide arc, cutting through everything in their path.',
    quote: 'THE VAULT CLAIMS YOU.',
    finisherLabel: 'FATALITY',
  },
};
const FIGHTER_ORDER = ['scorpion', 'subzero', 'kitana'];

const CHAMBERS = [
  {
    id: 'gate',
    roman: 'I',
    name: 'THE BONE GATE',
    sub: 'Where the condemned are sorted',
    feature: 'gate',
    theme: {
      floor: ['#272832', '#22232d', '#2b2c37'],
      floorGlow: '#5a4a55',
      wall: ['#302e3a', '#1c1b24', '#403d4c'],
      accent: '#ff7a2e',
      accent2: '#5ad8c5',
      fog: 'rgba(120,130,160,0.075)',
      sky: '#35241f',
    },
    waves: [
      ['thrall', 'hound', 'thrall'],
      ['hound', 'acolyte', 'thrall'],
    ],
  },
  {
    id: 'cistern',
    roman: 'II',
    name: 'THE BLOOD CISTERN',
    sub: 'The pipes remember every scream',
    feature: 'cistern',
    theme: {
      floor: ['#2d2027', '#281c23', '#32242b'],
      floorGlow: '#6a2c34',
      wall: ['#38252d', '#21151b', '#4b313b'],
      accent: '#ff3a50',
      accent2: '#ff9a6a',
      fog: 'rgba(140,40,55,0.08)',
      sky: '#3a131a',
    },
    waves: [
      ['hound', 'hound', 'acolyte', 'thrall'],
      ['acolyte', 'acolyte', 'thrall', 'hound'],
    ],
  },
  {
    id: 'forge',
    roman: 'III',
    name: 'THE EMBER FORGE',
    sub: 'Souls are the only fuel',
    feature: 'forge',
    theme: {
      floor: ['#31251f', '#2a201b', '#382a23'],
      floorGlow: '#8a441c',
      wall: ['#3a2920', '#231712', '#503a2c'],
      accent: '#ff8a1f',
      accent2: '#ffd66b',
      fog: 'rgba(180,90,30,0.085)',
      sky: '#4a2412',
    },
    waves: [
      ['thrall', 'brute', 'acolyte'],
      ['hound', 'hound', 'brute', 'acolyte'],
    ],
  },
  {
    id: 'soulpit',
    roman: 'IV',
    name: 'THE SOUL PIT',
    sub: 'Nothing stays dead for long',
    feature: 'soulpit',
    theme: {
      floor: ['#212737', '#1c2231', '#272d3e'],
      floorGlow: '#2b6c72',
      wall: ['#263048', '#161c2d', '#394563'],
      accent: '#5fe5d3',
      accent2: '#b38cff',
      fog: 'rgba(90,210,210,0.07)',
      sky: '#102b34',
    },
    waves: [
      ['acolyte', 'acolyte', 'hound', 'hound'],
      ['thrall', 'thrall', 'brute', 'acolyte', 'hound'],
    ],
  },
  {
    id: 'throne',
    roman: 'V',
    name: 'THRONE OF MALGOR',
    sub: 'The Soulbound Warden awaits',
    feature: 'throne',
    theme: {
      floor: ['#2b2130', '#251b2a', '#322638'],
      floorGlow: '#6b2550',
      wall: ['#312235', '#1b131f', '#4a3552'],
      accent: '#ff4058',
      accent2: '#c09aff',
      fog: 'rgba(150,70,190,0.075)',
      sky: '#3d1636',
    },
    waves: [['acolyte', 'boss', 'acolyte']],
  },
];

const ENEMY_DEFS = {
  thrall: {
    name: 'THRALL', hp: 48, speed: 116, radius: 21, dmg: 9, range: 70, arc: 1.75,
    windup: 0.44, recover: 0.52, cdMin: 0.75, cdMax: 1.25, score: 100, kbRes: 1.0, heavy: false,
  },
  hound: {
    name: 'CRYPT HOUND', hp: 34, speed: 170, radius: 22, dmg: 8, range: 74, arc: 1.6,
    windup: 0.34, recover: 0.62, cdMin: 0.95, cdMax: 1.45, score: 90, kbRes: 1.1, heavy: false,
  },
  acolyte: {
    name: 'BONE ACOLYTE', hp: 42, speed: 96, radius: 19, dmg: 11, range: 470, arc: 1.2,
    windup: 0.56, recover: 0.6, cdMin: 1.7, cdMax: 2.5, score: 120, kbRes: 1.15, heavy: false,
  },
  brute: {
    name: 'IRON BRUTE', hp: 160, speed: 74, radius: 33, dmg: 19, range: 104, arc: 2.4,
    windup: 0.84, recover: 0.95, cdMin: 1.35, cdMax: 1.9, score: 280, kbRes: 0.55, heavy: true, aoe: 104,
  },
  boss: {
    name: 'MALGOR, THE SOULBOUND', hp: 560, speed: 108, radius: 44, dmg: 18, range: 124, arc: 2.2,
    windup: 0.56, recover: 0.72, cdMin: 0.9, cdMax: 1.25, score: 1800, kbRes: 0.28, heavy: true, boss: true,
  },
};

const SPAWN_POINTS = [
  [230, 300], [970, 300], [360, 545], [840, 545], [600, 255], [180, 470], [1020, 470], [485, 285], [715, 285], [600, 570],
];

const BOON_POOL = [
  {
    id: 'bloodstone', name: 'BLOODSTONE', rarity: 'RARE BOON', icon: 'assets/icons/heart-bottle.svg',
    desc: '+35 maximum life and restore 35 life immediately.',
    apply(p, mods) { p.maxHp += 35; p.hp = Math.min(p.maxHp, p.hp + 35); },
  },
  {
    id: 'warlord', name: "WARLORD'S EDGE", rarity: 'RARE BOON', icon: 'assets/icons/winged-sword.svg',
    desc: '+22% damage dealt by all attacks and arcana.',
    apply(p, mods) { mods.dmg *= 1.22; },
  },
  {
    id: 'windwalker', name: 'WINDWALKER', rarity: 'COMMON BOON', icon: 'assets/icons/handheld-fan.svg',
    desc: '+10% movement speed and 28% shorter dash cooldown.',
    apply(p, mods) { mods.speed *= 1.1; mods.dashCd *= 0.72; },
  },
  {
    id: 'siphon', name: 'SOUL SIPHON', rarity: 'RARE BOON', icon: 'assets/icons/rune-stone.svg',
    desc: 'Arcana cost 8 less Wrath and every strike grants +2 Wrath.',
    apply(p, mods) { mods.costCut += 8; mods.wrathOnHit += 2; },
  },
  {
    id: 'feast', name: 'CRIMSON FEAST', rarity: 'COMMON BOON', icon: 'assets/icons/blood.svg',
    desc: 'Every kill restores 5% of your maximum life.',
    apply(p, mods) { mods.killHeal += 0.05; },
  },
  {
    id: 'executioner', name: "EXECUTIONER'S RITE", rarity: 'EPIC BOON', icon: 'assets/icons/crowned-skull.svg',
    desc: 'Fatalities restore 20% more life and award +500 score. Begin each chamber with +15 Wrath.',
    apply(p, mods) { mods.finisherHeal += 0.2; mods.finisherScore += 500; mods.startWrath += 15; },
  },
  {
    id: 'ironhide', name: 'IRON HIDE', rarity: 'COMMON BOON', icon: 'assets/icons/skull-shield.svg',
    desc: 'Take 14% less damage from every source.',
    apply(p, mods) { mods.dmgTaken *= 0.86; },
  },
  {
    id: 'emberfury', name: 'EMBER FURY', rarity: 'RARE BOON', icon: 'assets/icons/fire-wave.svg',
    desc: '+14% attack speed. Your blade moves like wildfire.',
    apply(p, mods) { mods.atkSpeed *= 1.14; },
  },
];

function newMods() {
  return {
    dmg: 1, dmgTaken: 1, speed: 1, dashCd: 1, costCut: 0, wrathOnHit: 0,
    killHeal: 0, finisherHeal: 0.2, finisherScore: 0, startWrath: 0, atkSpeed: 1,
  };
}
