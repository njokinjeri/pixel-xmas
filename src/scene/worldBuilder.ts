import * as THREE from 'three';
import { THEMES } from '../config/themes.ts';
import type {
  FinalePhase,
  LampActor,
  OrnamentActor,
  SnowLevel,
  ThemeId,
  VoxelTransform
} from '../types/world.ts';
import type { LightingRig } from './lighting.ts';
import {
  applyTextureSpec,
  createBlockMaterial,
  createInstancedVoxels,
  createVoxelCube,
  getCachedPixelTexture
} from './voxelBuilder.ts';

export const PACKAGE_BASE_POS = new THREE.Vector3(-6, 0.15, 7);
export const STAR_BASE_INTENSITY = 30;

interface SharedWorldMaterials {
  trunkMat: THREE.MeshStandardMaterial;
  glowMat: THREE.MeshStandardMaterial;
  ribbonMat: THREE.MeshStandardMaterial;
  groundMat: THREE.MeshStandardMaterial;
  starMat: THREE.MeshStandardMaterial;
  baseOrnamentMats: THREE.MeshStandardMaterial[];
  presentMats: THREE.MeshStandardMaterial[];
}

export interface SnowSystem {
  points: THREE.Points;
  geometry: THREE.BufferGeometry;
  count: number;
  speeds: Float32Array;
  phases: Float32Array;
  update: (dt: number, elapsed: number, snowLevel: SnowLevel, isMagicActive: boolean) => void;
}

export interface WorldController {
  treeGroup: THREE.Group;
  groundGroup: THREE.Group;
  packageGroup: THREE.Group;
  fxGroup: THREE.Group;
  starGroup: THREE.Group;
  starLight: THREE.PointLight;
  beacon: THREE.PointLight;
  qSprite: THREE.Sprite;
  starsPoints: THREE.Points;
  snow: SnowSystem;
  lamps: LampActor[];
  ornaments: OrnamentActor[];
  applyTheme: (themeKey: ThemeId, isDay: boolean, finalePhase: FinalePhase) => void;
  setLightsVisible: (visible: boolean) => void;
  setStarfieldVisible: (visible: boolean) => void;
  resetPackageVisual: () => void;
}

function createSnowflakeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable for snowflake texture');
  }

  ctx.clearRect(0, 0, 16, 16);
  ctx.fillStyle = '#ffffff';
  const pixels: readonly (readonly [number, number])[] = [
    [7, 1],
    [8, 1],
    [7, 2],
    [8, 2],
    [5, 3],
    [6, 3],
    [9, 3],
    [10, 3],
    [6, 4],
    [9, 4],
    [5, 5],
    [6, 5],
    [9, 5],
    [10, 5],
    [7, 6],
    [8, 6],
    [3, 7],
    [4, 7],
    [5, 7],
    [6, 7],
    [9, 7],
    [10, 7],
    [11, 7],
    [12, 7],
    [3, 8],
    [4, 8],
    [5, 8],
    [6, 8],
    [9, 8],
    [10, 8],
    [11, 8],
    [12, 8],
    [7, 9],
    [8, 9],
    [5, 10],
    [6, 10],
    [9, 10],
    [10, 10],
    [6, 11],
    [9, 11],
    [5, 12],
    [6, 12],
    [9, 12],
    [10, 12],
    [7, 13],
    [8, 13],
    [7, 14],
    [8, 14]
  ];
  for (const [px, py] of pixels) {
    ctx.fillRect(px, py, 1, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function createQuestionSprite(): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable for question sprite');
  }

  ctx.fillStyle = '#ffdd88';
  ctx.font = 'bold 90px "VT323", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false
    })
  );
  sprite.position.set(-6, 1.6, 7);
  sprite.scale.set(0.7, 0.7, 1);
  return sprite;
}

export function buildWorld(
  scene: THREE.Scene,
  lighting: LightingRig,
  initialThemeKey: ThemeId,
  initialDay: boolean,
  initialLightsOn: boolean,
  isMobile: boolean
): WorldController {
  const treeGroup = new THREE.Group();
  const groundGroup = new THREE.Group();
  const packageGroup = new THREE.Group();
  const fxGroup = new THREE.Group();
  scene.add(treeGroup, groundGroup, packageGroup, fxGroup);

  const theme = THEMES[initialThemeKey];

  const trunkMat = createBlockMaterial(...theme.trunkSpec);
  const glowMat = createBlockMaterial(...theme.glowSpec);
  const ribbonMat = createBlockMaterial(...theme.ribbonSpec);
  const groundMat = createBlockMaterial(...theme.groundSpec);
  const starMat = createBlockMaterial(...theme.starSpec);
  const plinthTrimMat = createBlockMaterial('#263342', ['#34475a', '#1c2a3b', '#526071'], 51);

  const leafSpecs = initialDay ? theme.dayLeafSpecs : theme.nightLeafSpecs;
  const activeLeafMats = leafSpecs.map((spec) => createBlockMaterial(...spec));

  const baseOrnamentMats = theme.ornamentHex.map((hex, i) =>
    createBlockMaterial(hex, theme.ornamentShades[i], 5 + i, theme.ornamentColors[i], 0.08)
  );
  const presentMats = [0, 1, 2].map((c) =>
    createBlockMaterial(theme.ornamentHex[c], theme.ornamentShades[c], 60 + c)
  );

  const sharedMats: SharedWorldMaterials = {
    trunkMat,
    glowMat,
    ribbonMat,
    groundMat,
    starMat,
    baseOrnamentMats,
    presentMats
  };

  // Trunk voxels
  const trunkTransforms: VoxelTransform[] = [];
  for (let y = 0; y < 4; y++) {
    trunkTransforms.push({ x: 0, y: y + 0.5, z: 0 });
  }
  createInstancedVoxels(treeGroup, trunkTransforms, trunkMat);

  // Tree tiers, ornaments & lamps
  const leafBuckets: VoxelTransform[][] = [[], [], []];
  const lamps: LampActor[] = [];
  const ornaments: OrnamentActor[] = [];

  const tiers: readonly { y: number; r: number }[] = [
    { y: 2, r: 4.5 },
    { y: 3, r: 4.0 },
    { y: 4, r: 3.5 },
    { y: 5, r: 3.0 },
    { y: 6, r: 2.5 },
    { y: 7, r: 2.0 },
    { y: 8, r: 1.5 },
    { y: 9, r: 1.0 },
    { y: 10, r: 0.5 }
  ];
  const occupied = new Set<string>();
  const posKey = (x: number, y: number, z: number): string => `${x}|${y}|${z}`;
  let lampCounter = 0;

  const addLamp = (x: number, y: number, z: number, tier: number): void => {
    const mesh = createVoxelCube(treeGroup, x, y, z, glowMat);
    mesh.visible = initialLightsOn;
    let light: THREE.PointLight | undefined;
    const baseIntensity = 2.2;

    if (lampCounter % 4 === 0) {
      light = new THREE.PointLight(theme.lampColor, baseIntensity, 4.2, 1.8);
      light.position.set(x, y, z);
      light.visible = initialLightsOn;
      treeGroup.add(light);
    }
    lampCounter++;

    lamps.push({ mesh, tier, light, baseIntensity });
  };

  const addOrnament = (x: number, y: number, z: number, colIdx: number, tier: number): void => {
    const material = baseOrnamentMats[colIdx].clone();
    const mesh = createVoxelCube(treeGroup, x, y, z, material);
    ornaments.push({
      mesh,
      material,
      tier,
      colIdx,
      angle: Math.atan2(z, x),
      baseColor: new THREE.Color(theme.ornamentColors[colIdx])
    });
  };

  for (let ti = 0; ti < tiers.length; ti++) {
    const { y, r } = tiers[ti];
    const ir = Math.floor(r);
    for (let x = -ir; x <= ir; x++) {
      for (let z = -ir; z <= ir; z++) {
        const dist = Math.sqrt(x * x + z * z);
        if (dist <= r) {
          const key = posKey(x, y, z);
          if (!occupied.has(key)) {
            occupied.add(key);
            const matIdx = Math.abs(x * 7 + z * 13 + y * 5) % activeLeafMats.length;
            if (dist > r - 1.0) {
              const rand = Math.random();
              if (rand < 0.45) {
                addOrnament(x, y, z, Math.floor(Math.random() * theme.ornamentHex.length), ti);
              } else if (rand < 0.6) {
                addLamp(x, y, z, ti);
              } else {
                leafBuckets[matIdx].push({ x, y, z });
              }
            } else {
              leafBuckets[matIdx].push({ x, y, z });
            }
          }
        }
      }
    }

    const edgeR = Math.ceil(r) + 0.2;
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
      const ex = Math.round(Math.cos(a) * edgeR);
      const ez = Math.round(Math.sin(a) * edgeR);
      const key = posKey(ex, y, ez);
      if (!occupied.has(key)) {
        occupied.add(key);
        const rand = Math.random();
        if (rand < 0.5) {
          addOrnament(ex, y, ez, Math.floor(Math.random() * theme.ornamentHex.length), ti);
        } else if (rand < 0.65) {
          addLamp(ex, y, ez, ti);
        } else {
          leafBuckets[(ti + 1) % activeLeafMats.length].push({ x: ex, y, z: ez });
        }
      }
    }
  }

  // Treetop star
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 11.7, 0);
  treeGroup.add(starGroup);
  const starCubes: THREE.Mesh[] = [
    createVoxelCube(starGroup, 0, 0, 0, starMat, 1, 1, 1),
    createVoxelCube(starGroup, 0, 1, 0, starMat, 0.8, 1, 0.8),
    createVoxelCube(starGroup, 0, -1, 0, starMat, 0.8, 1, 0.8),
    createVoxelCube(starGroup, 1, 0, 0, starMat, 1, 0.8, 0.8),
    createVoxelCube(starGroup, -1, 0, 0, starMat, 1, 0.8, 0.8),
    createVoxelCube(starGroup, 0, 0, 1, starMat, 0.8, 0.8, 1),
    createVoxelCube(starGroup, 0, 0, -1, starMat, 0.8, 0.8, 1)
  ];

  const starLight = new THREE.PointLight(theme.starLightColor, STAR_BASE_INTENSITY, 16, 1.5);
  starLight.position.set(0, 0, 0);
  starLight.visible = initialLightsOn;
  starGroup.add(starLight);

  // Ground plinth & base gifts
  createVoxelCube(groundGroup, 0, -0.65, 0, groundMat, 15, 0.7, 15);
  createVoxelCube(groundGroup, 0, -1.12, 0, plinthTrimMat, 15.2, 0.25, 15.2);

  const giftColorBuckets: VoxelTransform[][] = [[], [], []];
  const ribbonTransforms: VoxelTransform[] = [];

  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI * 2) / 12;
    const radius = 4.25 + (i % 3) * 0.45;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const size = 0.65 + (i % 3) * 0.12;
    const baseY = -0.28;

    giftColorBuckets[i % 3].push({
      x,
      y: baseY + size * 0.42,
      z,
      sx: size,
      sy: size * 0.84,
      sz: size
    });
    ribbonTransforms.push({ x, y: baseY + size * 0.87, z, sx: size * 1.04, sy: 0.1, sz: 0.17 });
    giftColorBuckets[(i + 2) % 3].push({
      x,
      y: baseY + size * 1.02,
      z,
      sx: 0.22,
      sy: 0.18,
      sz: 0.22
    });
  }

  for (let c = 0; c < 3; c++) {
    createInstancedVoxels(groundGroup, giftColorBuckets[c], presentMats[c]);
  }
  createInstancedVoxels(groundGroup, ribbonTransforms, ribbonMat);

  // Surrounding pine forest
  const forestTrunks: VoxelTransform[] = [];
  for (let i = 0; i < 38; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 10 + Math.random() * 15;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const h = 3 + Math.random() * 5;
    for (let j = 0; j < 4; j++) {
      const w = 1.8 - j * 0.35;
      leafBuckets[(i + j) % activeLeafMats.length].push({
        x,
        y: -0.5 + h * 0.22 + j * h * 0.19,
        z,
        sx: w,
        sy: h * 0.34,
        sz: w
      });
    }
    forestTrunks.push({ x, y: -0.6, z, sx: 0.35, sy: 0.9, sz: 0.35 });
  }

  for (let m = 0; m < activeLeafMats.length; m++) {
    createInstancedVoxels(treeGroup, leafBuckets[m], activeLeafMats[m]);
  }
  createInstancedVoxels(groundGroup, forestTrunks, trunkMat, false, true);

  // Interactive gift package
  packageGroup.position.copy(PACKAGE_BASE_POS);
  const redMat = createBlockMaterial('#cc3333', ['#ff5555', '#aa1111', '#ff7777'], 42);
  const goldMat = createBlockMaterial(
    '#eebb22',
    ['#ffee55', '#cc9900', '#ffffaa'],
    43,
    0xffcc33,
    0.25
  );
  const pkgSize = 0.85;
  createVoxelCube(packageGroup, 0, 0, 0, redMat, pkgSize, pkgSize, pkgSize);
  createVoxelCube(packageGroup, 0, 0, pkgSize * 0.52, goldMat, 0.18, pkgSize * 1.04, 0.08);
  createVoxelCube(packageGroup, 0, 0, -pkgSize * 0.52, goldMat, 0.18, pkgSize * 1.04, 0.08);
  createVoxelCube(packageGroup, pkgSize * 0.52, 0, 0, goldMat, 0.08, pkgSize * 1.04, 0.18);
  createVoxelCube(packageGroup, -pkgSize * 0.52, 0, 0, goldMat, 0.08, pkgSize * 1.04, 0.18);
  createVoxelCube(packageGroup, 0, pkgSize * 0.52, 0, goldMat, pkgSize * 1.04, 0.08, 0.18);
  createVoxelCube(packageGroup, 0, -pkgSize * 0.52, 0, goldMat, pkgSize * 1.04, 0.08, 0.18);
  createVoxelCube(packageGroup, 0, pkgSize * 0.62, 0, goldMat, 0.35, 0.25, 0.35);

  const beacon = new THREE.PointLight(0xffcc66, 0, 8, 2);
  beacon.position.set(-6, 1.0, 7);
  scene.add(beacon);

  const qSprite = createQuestionSprite();
  scene.add(qSprite);

  // Night starfield
  const starsGeo = new THREE.BufferGeometry();
  const starPositions: number[] = [];
  for (let i = 0; i < 900; i++) {
    starPositions.push(
      (Math.random() - 0.5) * 100,
      5 + Math.random() * 55,
      (Math.random() - 0.5) * 100
    );
  }
  starsGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const starsPoints = new THREE.Points(
    starsGeo,
    new THREE.PointsMaterial({ color: 0xe3e5f6, size: 0.12, sizeAttenuation: false })
  );
  starsPoints.visible = !initialDay;
  scene.add(starsPoints);

  // Snow particle system
  const snowCount = isMobile ? 1000 : 1500;
  const positions = new Float32Array(snowCount * 3);
  const speeds = new Float32Array(snowCount);
  const phases = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 35;
    positions[i * 3 + 1] = Math.random() * 24;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 35;
    speeds[i] = 0.6 + Math.random() * 2.1;
    phases[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const flakes = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.45,
      map: createSnowflakeTexture(),
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
      alphaTest: 0.1,
      depthWrite: false
    })
  );
  scene.add(flakes);

  const snow: SnowSystem = {
    points: flakes,
    geometry: snowGeo,
    count: snowCount,
    speeds,
    phases,
    update(dt: number, elapsed: number, snowLevel: SnowLevel, isMagicActive: boolean): void {
      let speedMult = 1.0;
      if (snowLevel === 1) speedMult = 2.5;
      if (snowLevel === 2 || isMagicActive) speedMult = 0;

      if (speedMult <= 0) return;

      const attr = snowGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < snowCount; i++) {
        arr[i * 3 + 1] -= speeds[i] * 1.05 * dt * speedMult;
        arr[i * 3] += 0.3 * dt * Math.sin(elapsed + phases[i]);
        if (arr[i * 3 + 1] < -1) {
          arr[i * 3 + 1] = 23 + Math.random() * 3;
          arr[i * 3] = (Math.random() - 0.5) * 35;
          arr[i * 3 + 2] = (Math.random() - 0.5) * 35;
        }
      }
      attr.needsUpdate = true;
    }
  };

  const applyStarShape = (themeKey: ThemeId): void => {
    if (starCubes.length !== 7) return;
    if (themeKey === 'PURPLE_PINK') {
      starCubes[0].scale.set(1, 1, 1);
      starCubes[1].position.set(0, 1, 0);
      starCubes[1].scale.set(0.8, 1, 0.8);
      starCubes[2].position.set(0, -1, 0);
      starCubes[2].scale.set(0.8, 1, 0.8);
      starCubes[3].position.set(1, 0, 0);
      starCubes[3].scale.set(1, 0.8, 0.8);
      starCubes[4].position.set(-1, 0, 0);
      starCubes[4].scale.set(1, 0.8, 0.8);
      starCubes[5].position.set(0, 0, 1);
      starCubes[5].scale.set(0.8, 0.8, 1);
      starCubes[6].position.set(0, 0, -1);
      starCubes[6].scale.set(0.8, 0.8, 1);
    } else {
      starCubes[0].scale.set(1.2, 1.2, 1.2);
      starCubes[1].position.set(0, 1.1, 0);
      starCubes[1].scale.set(0.85, 1, 0.85);
      starCubes[2].position.set(0, -1.1, 0);
      starCubes[2].scale.set(0.85, 1, 0.85);
      starCubes[3].position.set(1.1, 0, 0);
      starCubes[3].scale.set(1, 0.85, 0.85);
      starCubes[4].position.set(-1.1, 0, 0);
      starCubes[4].scale.set(1, 0.85, 0.85);
      starCubes[5].position.set(0, 0, 1.1);
      starCubes[5].scale.set(0.85, 0.85, 1);
      starCubes[6].position.set(0, 0, -1.1);
      starCubes[6].scale.set(0.85, 0.85, 1);
    }
  };

  const applyTheme = (themeKey: ThemeId, isDay: boolean, finalePhase: FinalePhase): void => {
    const nextTheme = THEMES[themeKey];

    applyTextureSpec(sharedMats.trunkMat, nextTheme.trunkSpec);
    applyTextureSpec(sharedMats.glowMat, nextTheme.glowSpec);
    applyTextureSpec(sharedMats.ribbonMat, nextTheme.ribbonSpec);
    applyTextureSpec(sharedMats.groundMat, nextTheme.groundSpec);
    applyTextureSpec(sharedMats.starMat, nextTheme.starSpec);

    for (let c = 0; c < 3; c++) {
      sharedMats.presentMats[c].map = getCachedPixelTexture(
        nextTheme.ornamentHex[c],
        nextTheme.ornamentShades[c],
        60 + c
      );
      sharedMats.presentMats[c].needsUpdate = true;
    }

    const isMagicActive =
      finalePhase === 'HELIX_WRAP' ||
      finalePhase === 'STAR_IGNITE' ||
      finalePhase === 'BLOOM' ||
      finalePhase === 'NOTE';

    const ornamentTextures = nextTheme.ornamentHex.map((hex, i) =>
      getCachedPixelTexture(hex, nextTheme.ornamentShades[i], 5 + i)
    );

    for (const actor of ornaments) {
      const colIdx = actor.colIdx;
      actor.baseColor.setHex(nextTheme.ornamentColors[colIdx]);
      actor.material.map = ornamentTextures[colIdx];
      if (!isMagicActive) {
        actor.material.emissive.setHex(nextTheme.ornamentColors[colIdx]);
        actor.material.emissiveIntensity = 0.08;
      }
      actor.material.needsUpdate = true;
    }

    for (const lamp of lamps) {
      if (lamp.light) {
        lamp.light.color.setHex(nextTheme.lampColor);
      }
    }

    starLight.color.setHex(nextTheme.starLightColor);
    applyStarShape(themeKey);

    lighting.applyEnvironment(themeKey, isDay, activeLeafMats, getCachedPixelTexture);
    if (finalePhase === 'GIFT_STREAM' || finalePhase === 'HELIX_WRAP') {
      lighting.setFinaleDimmed(themeKey, isDay);
    }
  };

  const setLightsVisible = (visible: boolean): void => {
    for (const lamp of lamps) {
      lamp.mesh.visible = visible;
      if (lamp.light) {
        lamp.light.visible = visible;
      }
    }
    starLight.visible = visible;
  };

  const setStarfieldVisible = (visible: boolean): void => {
    starsPoints.visible = visible;
  };

  const resetPackageVisual = (): void => {
    packageGroup.visible = true;
    packageGroup.position.copy(PACKAGE_BASE_POS);
    packageGroup.rotation.set(0, 0, 0);
    qSprite.visible = true;
  };

  applyTheme(initialThemeKey, initialDay, 'IDLE');

  return {
    treeGroup,
    groundGroup,
    packageGroup,
    fxGroup,
    starGroup,
    starLight,
    beacon,
    qSprite,
    starsPoints,
    snow,
    lamps,
    ornaments,
    applyTheme,
    setLightsVisible,
    setStarfieldVisible,
    resetPackageVisual
  };
}
