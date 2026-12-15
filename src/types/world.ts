import type * as THREE from 'three';

export type ThemeId = 'PURPLE_PINK' | 'CLASSIC' | 'ICE';

export type SnowLevel = 0 | 1 | 2;

export type FinalePhase =
  'IDLE' | 'CONFIRM' | 'GIFT_STREAM' | 'HELIX_WRAP' | 'STAR_IGNITE' | 'BLOOM' | 'NOTE' | 'RETURN';

export type TextureSpec = readonly [
  base: string,
  shades: readonly string[],
  seed: number,
  emissive?: number,
  intensity?: number
];

export interface EnvironmentLightingSpec {
  bg: number;
  fog: number;
  hemi: number;
  moon: number;
  moonColor: number;
  hemiSky: number;
  hemiGround: number;
  fill: number;
  rim: number;
  rimColor: number;
  leafEmissive: number;
  leafEmissiveInt: number;
}

export interface ThemeConfig {
  name: string;
  accent: number;
  magicPalette: readonly number[];
  day: EnvironmentLightingSpec;
  night: EnvironmentLightingSpec;
  trunkSpec: TextureSpec;
  dayLeafSpecs: readonly TextureSpec[];
  nightLeafSpecs: readonly TextureSpec[];
  ornamentColors: readonly number[];
  ornamentShades: readonly (readonly string[])[];
  ornamentHex: readonly string[];
  glowSpec: TextureSpec;
  ribbonSpec: TextureSpec;
  groundSpec: TextureSpec;
  starSpec: TextureSpec;
  starLightColor: number;
  lampColor: number;
}

export interface CameraTweenState {
  active: boolean;
  elapsed: number;
  duration: number;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTgt: THREE.Vector3;
  endTgt: THREE.Vector3;
}

export interface VoxelTransform {
  x: number;
  y: number;
  z: number;
  sx?: number;
  sy?: number;
  sz?: number;
}

export interface LampActor {
  mesh: THREE.Mesh;
  tier: number;
  light?: THREE.PointLight;
  baseIntensity: number;
}

export interface OrnamentActor {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  tier: number;
  colIdx: number;
  angle: number;
  baseColor: THREE.Color;
}
