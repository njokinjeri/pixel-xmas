import * as THREE from 'three';
import { THEMES } from '../config/themes.ts';
import type { FinalePhase, ThemeId } from '../types/world.ts';
import { PACKAGE_BASE_POS } from '../scene/worldBuilder.ts';
import { getSparkTexture } from './sparkTexture.ts';

interface AmbientSpark {
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  nearStar: boolean;
  angle: number;
  radius: number;
  baseY: number;
  speed: number;
  phase: number;
  twinkle: number;
  scale: number;
}

interface StreamSpark {
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  delay: number;
  progress: number;
  wobblePhase: number;
  wobbleAmp: number;
  scale: number;
}

interface HelixSpark {
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  strand: number;
  trailOffset: number;
  jitterR: number;
  jitterY: number;
  scale: number;
}

interface BurstSpark {
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  vel: THREE.Vector3;
  scale: number;
}

type StardustMode = 'HALO' | 'DISSOLVE';

interface StardustSpark {
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  layer: number;
  baseAngle: number;
  baseRadius: number;
  baseY: number;
  phase: number;
  twinkle: number;
  orbit: number;
  baseScale: number;
  active: boolean;
  mode: StardustMode;
}

export interface ParticleSystem {
  stardustCount: number;
  applyPalette: (themeKey: ThemeId) => void;
  resetForStream: (palette: readonly number[]) => void;
  hideStreamSparks: () => void;
  showHelixSparks: () => void;
  hideHelixSparks: () => void;
  activateStardustUpTo: (wrapProgress: number) => void;
  triggerStarBurst: (palette: readonly number[]) => void;
  hideBurstSparks: () => void;
  dissolveActiveStardust: () => void;
  clearStardust: () => void;
  updateAmbient: (elapsed: number, finalePhase: FinalePhase) => void;
  updateStream: (dt: number, duration: number) => boolean;
  updateHelix: (dt: number, elapsed: number, wrapProgress: number) => void;
  updateBurst: (dt: number, progress: number) => void;
  updateStardust: (dt: number, elapsed: number, palette: readonly number[]) => void;
}

function makeSparkSprite(
  parent: THREE.Group,
  texture: THREE.CanvasTexture,
  color: number,
  opacity = 0,
  visible = true
): { sprite: THREE.Sprite; material: THREE.SpriteMaterial } {
  const material = new THREE.SpriteMaterial({
    map: texture,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const sprite = new THREE.Sprite(material);
  sprite.visible = visible;
  parent.add(sprite);
  return { sprite, material };
}

export function createParticleSystem(
  fxGroup: THREE.Group,
  initialThemeKey: ThemeId,
  isMobile: boolean
): ParticleSystem {
  const sparkTex = getSparkTexture();
  const initialPalette = THEMES[initialThemeKey].magicPalette;

  // 1. Ambient sparkles
  const ambientCount = isMobile ? 28 : 42;
  const ambientSparks: AmbientSpark[] = [];
  for (let i = 0; i < ambientCount; i++) {
    const { sprite, material } = makeSparkSprite(
      fxGroup,
      sparkTex,
      initialPalette[i % initialPalette.length],
      0,
      true
    );
    const nearStar = i < ambientCount * 0.45;
    ambientSparks.push({
      sprite,
      material,
      nearStar,
      angle: Math.random() * Math.PI * 2,
      radius: nearStar ? 1.1 + Math.random() * 1.6 : 2.5 + Math.random() * 4.2,
      baseY: nearStar ? 10.8 + Math.random() * 2.2 : 2.2 + Math.random() * 8.5,
      speed: (Math.random() > 0.5 ? 1 : -1) * (0.25 + Math.random() * 0.45),
      phase: Math.random() * Math.PI * 2,
      twinkle: 1.8 + Math.random() * 2.4,
      scale: nearStar ? 0.16 + Math.random() * 0.14 : 0.14 + Math.random() * 0.12
    });
  }

  // 2. Gift-to-tree stream sparks
  const streamCount = isMobile ? 48 : 72;
  const streamSparks: StreamSpark[] = [];
  for (let i = 0; i < streamCount; i++) {
    const { sprite, material } = makeSparkSprite(fxGroup, sparkTex, 0xffdd77, 0, false);
    streamSparks.push({
      sprite,
      material,
      delay: (i / streamCount) * 0.65,
      progress: 0,
      wobblePhase: Math.random() * Math.PI * 2,
      wobbleAmp: 0.25 + Math.random() * 0.55,
      scale: 0.24 + Math.random() * 0.18
    });
  }

  // 3. Dual-strand helix sparks
  const helixCount = isMobile ? 76 : 112;
  const helixSparks: HelixSpark[] = [];
  for (let i = 0; i < helixCount; i++) {
    const { sprite, material } = makeSparkSprite(fxGroup, sparkTex, 0xffdd88, 0, false);
    helixSparks.push({
      sprite,
      material,
      strand: i % 2,
      trailOffset: (Math.floor(i / 2) / (helixCount / 2)) * 0.28,
      jitterR: (Math.random() - 0.5) * 0.65,
      jitterY: (Math.random() - 0.5) * 0.45,
      scale: 0.26 + Math.random() * 0.22
    });
  }

  // 4. Radial starlight burst sparks
  const burstCount = isMobile ? 54 : 84;
  const burstSparks: BurstSpark[] = [];
  for (let i = 0; i < burstCount; i++) {
    const { sprite, material } = makeSparkSprite(fxGroup, sparkTex, 0xffee99, 0, false);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const speed = 3.2 + Math.random() * 5.8;
    burstSparks.push({
      sprite,
      material,
      vel: new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.abs(Math.cos(phi)) * speed * 0.85 + 1.0,
        Math.sin(phi) * Math.sin(theta) * speed
      ),
      scale: 0.28 + Math.random() * 0.24
    });
  }

  // 5. Orbiting stardust halo
  const stardustCount = isMobile ? 130 : 190;
  const stardust: StardustSpark[] = [];
  for (let i = 0; i < stardustCount; i++) {
    const { sprite, material } = makeSparkSprite(
      fxGroup,
      sparkTex,
      initialPalette[i % initialPalette.length],
      0,
      false
    );
    const layer = i % 3;
    const yNorm = Math.random();
    const coneR = 5.4 * (1 - yNorm * 0.68) + 1.1;
    const baseRadius =
      layer === 0
        ? coneR + Math.random() * 0.9
        : layer === 1
          ? coneR + 1.4 + Math.random() * 1.4
          : 6.4 + Math.random() * 2.5;

    stardust.push({
      sprite,
      material,
      layer,
      baseAngle: Math.random() * Math.PI * 2,
      baseRadius,
      baseY: 1.8 + yNorm * 10.2,
      phase: Math.random() * Math.PI * 2,
      twinkle: 1.8 + Math.random() * 2.8,
      orbit: (layer === 1 ? -1 : 1) * (0.14 + Math.random() * 0.22),
      baseScale: 0.2 + Math.random() * 0.2,
      active: false,
      mode: 'HALO'
    });
  }

  const applyPalette = (themeKey: ThemeId): void => {
    const palette = THEMES[themeKey].magicPalette;
    ambientSparks.forEach((sp, i) => {
      sp.material.color.setHex(palette[i % palette.length]);
    });
    stardust.forEach((sp, i) => {
      sp.material.color.setHex(palette[i % palette.length]);
    });
  };

  const resetForStream = (palette: readonly number[]): void => {
    streamSparks.forEach((sp, i) => {
      sp.progress = -sp.delay;
      sp.sprite.visible = true;
      sp.material.opacity = 0;
      sp.material.color.setHex(palette[i % palette.length]);
      sp.sprite.position.copy(PACKAGE_BASE_POS);
    });

    helixSparks.forEach((sp, i) => {
      sp.sprite.visible = false;
      sp.material.opacity = 0;
      sp.material.color.setHex(palette[i % palette.length]);
    });

    stardust.forEach((sp, i) => {
      sp.active = false;
      sp.mode = 'HALO';
      sp.sprite.visible = false;
      sp.material.opacity = 0;
      sp.material.color.setHex(palette[i % palette.length]);
    });
  };

  const hideStreamSparks = (): void => {
    for (const sp of streamSparks) {
      sp.sprite.visible = false;
    }
  };

  const showHelixSparks = (): void => {
    for (const sp of helixSparks) {
      sp.sprite.visible = true;
    }
  };

  const hideHelixSparks = (): void => {
    for (const sp of helixSparks) {
      sp.sprite.visible = false;
    }
  };

  const activateStardustUpTo = (wrapProgress: number): void => {
    for (let i = 0; i < stardust.length; i++) {
      const spark = stardust[i];
      const threshold = (i / stardustCount) * 0.85;
      if (!spark.active && wrapProgress > threshold) {
        spark.active = true;
        spark.mode = 'HALO';
        spark.sprite.visible = true;
      }
    }
  };

  const triggerStarBurst = (palette: readonly number[]): void => {
    burstSparks.forEach((bp, i) => {
      bp.sprite.visible = true;
      bp.sprite.position.set(0, 11.7, 0);
      bp.material.opacity = 1.0;
      bp.material.color.setHex(palette[i % palette.length]);
      bp.sprite.scale.setScalar(bp.scale * 1.4);
    });
  };

  const hideBurstSparks = (): void => {
    for (const bp of burstSparks) {
      bp.sprite.visible = false;
    }
  };

  const dissolveActiveStardust = (): void => {
    for (const spark of stardust) {
      if (spark.active) {
        spark.mode = 'DISSOLVE';
      }
    }
  };

  const clearStardust = (): void => {
    for (const spark of stardust) {
      spark.active = false;
      spark.sprite.visible = false;
      spark.material.opacity = 0;
      spark.mode = 'HALO';
    }
  };

  const updateAmbient = (elapsed: number, finalePhase: FinalePhase): void => {
    const mult = finalePhase === 'IDLE' ? 1.0 : 0.4;
    for (const sp of ambientSparks) {
      const angle = sp.angle + elapsed * sp.speed;
      const bob = Math.sin(elapsed * 1.4 + sp.phase) * (sp.nearStar ? 0.28 : 0.45);
      sp.sprite.position.set(
        Math.cos(angle) * sp.radius,
        sp.baseY + bob,
        Math.sin(angle) * sp.radius
      );
      const tw = 0.5 + 0.5 * Math.sin(elapsed * sp.twinkle + sp.phase);
      sp.material.opacity = (sp.nearStar ? 0.72 : 0.45) * tw * mult;
      sp.sprite.scale.setScalar(sp.scale * (0.85 + 0.35 * tw));
    }
  };

  const updateStream = (dt: number, duration: number): boolean => {
    let allArrived = true;
    for (const sp of streamSparks) {
      sp.progress += dt / (duration * 0.65);
      if (sp.progress < 0) {
        allArrived = false;
        continue;
      }
      const p = Math.min(1, sp.progress);
      if (p < 1) {
        allArrived = false;
      }

      const inv = 1 - p;
      const ctrlX = -3.0 + Math.cos(p * Math.PI * 3 + sp.wobblePhase) * sp.wobbleAmp * 2.5;
      const ctrlY = 4.6;
      const ctrlZ = 3.5 + Math.sin(p * Math.PI * 3 + sp.wobblePhase) * sp.wobbleAmp * 2.5;

      const x = inv * inv * PACKAGE_BASE_POS.x + 2 * inv * p * ctrlX;
      const y = inv * inv * (PACKAGE_BASE_POS.y + 0.3) + 2 * inv * p * ctrlY + p * p * 2.0;
      const z = inv * inv * PACKAGE_BASE_POS.z + 2 * inv * p * ctrlZ;

      sp.sprite.position.set(x, y, z);
      sp.material.opacity = Math.sin(p * Math.PI) * 0.95;
      sp.sprite.scale.setScalar(sp.scale * (0.7 + 0.6 * Math.sin(p * Math.PI)));
    }
    return allArrived;
  };

  const updateHelix = (_dt: number, elapsed: number, wrapProgress: number): void => {
    const coneRadius = (yVal: number): number => Math.max(0.8, 5.1 * (1 - (yVal - 1.8) / 10.6));
    const activeFade = wrapProgress > 0.85 ? 1 - (wrapProgress - 0.85) / 0.15 : 1;

    for (let idx = 0; idx < helixSparks.length; idx++) {
      const sp = helixSparks[idx];
      const p = Math.max(0, Math.min(1, wrapProgress - sp.trailOffset));
      const trailFade = Math.max(0, 1 - sp.trailOffset * 3.1);
      const y = 1.8 + p * 9.9 + sp.jitterY;
      const r = coneRadius(y) + sp.jitterR;
      const angle = p * Math.PI * 5 + (sp.strand === 1 ? Math.PI : 0);

      sp.sprite.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      sp.material.opacity = 0.95 * trailFade * activeFade;
      sp.sprite.scale.setScalar(sp.scale * (0.8 + 0.4 * Math.sin(elapsed * 10 + idx)));
    }
  };

  const updateBurst = (dt: number, progress: number): void => {
    for (const bp of burstSparks) {
      bp.sprite.position.addScaledVector(bp.vel, dt);
      bp.vel.y -= 2.4 * dt;
      bp.vel.multiplyScalar(1 - 1.3 * dt);
      bp.material.opacity = Math.max(0, 1 - progress * 1.15);
      bp.sprite.scale.setScalar(bp.scale * (1.3 - progress * 0.7));
    }
  };

  const updateStardust = (dt: number, elapsed: number, palette: readonly number[]): void => {
    for (let idx = 0; idx < stardust.length; idx++) {
      const s = stardust[idx];
      if (!s.active) continue;

      if (s.mode === 'DISSOLVE') {
        s.sprite.position.y += 2.6 * dt;
        s.material.opacity = Math.max(0, s.material.opacity - 1.15 * dt);
        continue;
      }

      const angle = s.baseAngle + elapsed * s.orbit;
      const radialPulse = s.layer === 0 ? Math.sin(elapsed * 1.5 + s.phase) * 0.25 : 0;
      s.sprite.position.set(
        Math.cos(angle) * (s.baseRadius + radialPulse),
        s.baseY + Math.sin(elapsed * 1.4 + s.phase) * 0.38,
        Math.sin(angle) * (s.baseRadius + radialPulse)
      );

      const tw = 0.55 + 0.45 * Math.sin(elapsed * s.twinkle + s.phase);
      s.material.opacity = 0.92 * tw;
      s.sprite.scale.setScalar(s.baseScale * (0.85 + 0.3 * tw));

      if (idx % 4 === 0) {
        s.material.color.setHex(palette[(idx + Math.floor(elapsed * 2)) % palette.length]);
      }
    }
  };

  return {
    stardustCount,
    applyPalette,
    resetForStream,
    hideStreamSparks,
    showHelixSparks,
    hideHelixSparks,
    activateStardustUpTo,
    triggerStarBurst,
    hideBurstSparks,
    dissolveActiveStardust,
    clearStardust,
    updateAmbient,
    updateStream,
    updateHelix,
    updateBurst,
    updateStardust
  };
}
