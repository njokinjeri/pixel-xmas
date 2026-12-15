import type { ThemeConfig, ThemeId } from '../types/world.ts';

export const THEME_IDS: readonly ThemeId[] = ['PURPLE_PINK', 'CLASSIC', 'ICE'];

export const THEMES: Record<ThemeId, ThemeConfig> = {
  PURPLE_PINK: {
    name: 'PURPLE PINK',
    accent: 0xaa55ee,
    magicPalette: [0xffcc66, 0xdd77ff, 0xff99dd, 0xaa55ee, 0xfff0aa],
    day: {
      bg: 0x7a7288,
      fog: 0x7a7288,
      hemi: 1.3,
      moon: 1.1,
      moonColor: 0xffeeff,
      hemiSky: 0xeeddff,
      hemiGround: 0x2a2238,
      fill: 0.6,
      rim: 0.5,
      rimColor: 0x8899cc,
      leafEmissive: 0x000000,
      leafEmissiveInt: 0
    },
    night: {
      bg: 0x181420,
      fog: 0x181420,
      hemi: 1.18,
      moon: 0.92,
      moonColor: 0xc29eff,
      hemiSky: 0x7c68a6,
      hemiGround: 0x261e36,
      fill: 3.1,
      rim: 1.05,
      rimColor: 0xb99cff,
      leafEmissive: 0x221836,
      leafEmissiveInt: 0.08
    },
    trunkSpec: ['#3a2a1a', ['#2a1a0a', '#4a3a2a', '#1a0a00'], 1],
    dayLeafSpecs: [
      ['#123c20', ['#1c5128', '#245b2c', '#0b301b'], 2],
      ['#164522', ['#20572a', '#2d6332', '#0e351d'], 3],
      ['#10371e', ['#1c4a26', '#285b2d', '#0b2c18'], 4]
    ],
    nightLeafSpecs: [
      ['#1e4a2e', ['#286038', '#34703c', '#163a24'], 2],
      ['#245234', ['#2e6c3a', '#3c7c44', '#1a4226'], 3],
      ['#1c4830', ['#265a34', '#32683c', '#143a20'], 4]
    ],
    ornamentColors: [0xaa55ee, 0xffbbdd, 0xffffff],
    ornamentShades: [
      ['#cc77ff', '#8833cc', '#dd99ff'],
      ['#ffddee', '#dd99bb', '#ffeeff'],
      ['#ffeedd', '#ddccbb', '#fff8ee']
    ],
    ornamentHex: ['#aa55ee', '#ffbbdd', '#ffffff'],
    glowSpec: ['#ffffff', ['#eeeeee', '#cccccc', '#ffffff'], 8, 0xffffff, 1.15],
    ribbonSpec: ['#e8c77a', ['#fff0a8', '#c89b3c', '#ffe082'], 48],
    groundSpec: ['#3a3545', ['#444055', '#2a2535', '#555066'], 9],
    starSpec: ['#ffcc00', ['#ffee55', '#ddaa00', '#ffffaa'], 10, 0xffcc00, 1.55],
    starLightColor: 0xffcc00,
    lampColor: 0xffffff
  },
  CLASSIC: {
    name: 'CLASSIC',
    accent: 0xe8c77a,
    magicPalette: [0xffd866, 0x44dd88, 0xff5555, 0xffe899, 0xffaa33],
    day: {
      bg: 0x9eafba,
      fog: 0x9eafba,
      hemi: 1.5,
      moon: 0.65,
      moonColor: 0xb7c7ef,
      hemiSky: 0x9aa6c7,
      hemiGround: 0x182019,
      fill: 0.4,
      rim: 0.5,
      rimColor: 0x8899cc,
      leafEmissive: 0x000000,
      leafEmissiveInt: 0
    },
    night: {
      bg: 0x0f1a26,
      fog: 0x0f1a26,
      hemi: 1.15,
      moon: 0.85,
      moonColor: 0x9ac0eb,
      hemiSky: 0x6d93b8,
      hemiGround: 0x24384c,
      fill: 3.3,
      rim: 1.0,
      rimColor: 0x9bc2f0,
      leafEmissive: 0x162b22,
      leafEmissiveInt: 0.08
    },
    trunkSpec: ['#684126', ['#8b5a32', '#4c2e1c', '#a16c3b'], 12],
    dayLeafSpecs: [
      ['#123c20', ['#1c5128', '#245b2c', '#0b301b'], 13],
      ['#164522', ['#20572a', '#2d6332', '#0e351d'], 14],
      ['#10371e', ['#1c4a26', '#285b2d', '#0b2c18'], 15]
    ],
    nightLeafSpecs: [
      ['#1e4a2a', ['#286038', '#34703c', '#163a24'], 13],
      ['#265a32', ['#306e3c', '#3e7e46', '#1a4226'], 14],
      ['#1a4226', ['#245430', '#306038', '#123a1e'], 15]
    ],
    ornamentColors: [0xa52628, 0x087b80, 0xd1a326],
    ornamentShades: [
      ['#d64b42', '#681b20', '#e56b5d'],
      ['#20b8b2', '#07565e', '#5bd0c5'],
      ['#f3d34c', '#8e681b', '#ffe17a']
    ],
    ornamentHex: ['#a52628', '#087b80', '#d1a326'],
    glowSpec: ['#a77a35', ['#f5d477', '#e7b94e', '#fff0a0'], 19, 0xffb83e, 1.0],
    ribbonSpec: ['#d4af37', ['#f3d34c', '#9e7b1b', '#ffe17a'], 49],
    groundSpec: ['#7a8b99', ['#899ba9', '#6b7c8a', '#9caebc'], 20],
    starSpec: ['#a77a35', ['#f5d477', '#e7b94e', '#fff0a0'], 21, 0xffb83e, 1.35],
    starLightColor: 0xffcc00,
    lampColor: 0xffcc00
  },
  ICE: {
    name: 'ICE',
    accent: 0x88ccff,
    magicPalette: [0x66eeff, 0xaaddff, 0xffffff, 0x9977ff, 0xd8f8ff],
    day: {
      bg: 0x6a8aa8,
      fog: 0x6a8aa8,
      hemi: 1.3,
      moon: 0.9,
      moonColor: 0xccddff,
      hemiSky: 0xaaddff,
      hemiGround: 0x223344,
      fill: 0.5,
      rim: 0.5,
      rimColor: 0x8899cc,
      leafEmissive: 0x000000,
      leafEmissiveInt: 0
    },
    night: {
      bg: 0x081828,
      fog: 0x081828,
      hemi: 1.15,
      moon: 0.88,
      moonColor: 0x9ed4ff,
      hemiSky: 0x6c9bc4,
      hemiGround: 0x122b44,
      fill: 3.1,
      rim: 1.05,
      rimColor: 0x99d6ff,
      leafEmissive: 0x122b44,
      leafEmissiveInt: 0.09
    },
    trunkSpec: ['#4488aa', ['#66aacc', '#224466', '#88ccee'], 31],
    dayLeafSpecs: [
      ['#003366', ['#004488', '#002255', '#0055aa'], 32],
      ['#004488', ['#0055aa', '#003366', '#0066cc'], 33],
      ['#002244', ['#003366', '#001122', '#004488'], 34]
    ],
    nightLeafSpecs: [
      ['#0a4477', ['#0e5590', '#083a66', '#1264a8'], 32],
      ['#0e5588', ['#1468a8', '#0a4477', '#1a7ac0'], 33],
      ['#083a66', ['#0c4a7c', '#062f55', '#105a92'], 34]
    ],
    ornamentColors: [0x88ccff, 0xccddff, 0x5533aa],
    ornamentShades: [
      ['#aaddff', '#5599cc', '#bbddff'],
      ['#ddeeff', '#99bbdd', '#ffffff'],
      ['#7755cc', '#331177', '#8866dd']
    ],
    ornamentHex: ['#88ccff', '#ccddff', '#5533aa'],
    glowSpec: ['#ffffff', ['#aaddff', '#88bbdd', '#ccffff'], 38, 0xaaddff, 1.15],
    ribbonSpec: ['#b8d8f0', ['#e0f2ff', '#7aa4c4', '#ffffff'], 50],
    groundSpec: ['#557799', ['#7799bb', '#334455', '#8899aa'], 39],
    starSpec: ['#ffffff', ['#aaddff', '#ccffff', '#88bbdd'], 40, 0xaaddff, 1.55],
    starLightColor: 0xaaddff,
    lampColor: 0xaaddff
  }
};
