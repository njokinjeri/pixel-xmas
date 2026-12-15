import * as THREE from 'three';
import { THEMES } from '../config/themes.ts';
import type { FinalePhase, SnowLevel, ThemeId } from '../types/world.ts';
import type { LightingRig } from '../scene/lighting.ts';
import {
  PACKAGE_BASE_POS,
  STAR_BASE_INTENSITY,
  type WorldController
} from '../scene/worldBuilder.ts';
import {
  DEFAULT_CAM_TGT,
  DRONE_CAM_POS,
  FINALE_CAM_TGT,
  type ScenePipeline
} from '../scene/renderer.ts';
import type { ParticleSystem } from './particles.ts';

export interface FinaleCallbacks {
  onPhaseChange: (phase: FinalePhase) => void;
  onShowNote: () => void;
  onHideNote: () => void;
  onCloseMobileMenu: () => void;
}

export interface FinaleController {
  getPhase: () => FinalePhase;
  setPhase: (phase: FinalePhase) => void;
  isMagicActive: () => boolean;
  startFinale: (themeKey: ThemeId, isDay: boolean) => void;
  returnToTree: (isDrone: boolean, snowLevel: SnowLevel) => void;
  update: (
    dt: number,
    elapsed: number,
    ctx: {
      themeKey: ThemeId;
      isDay: boolean;
      lightsOn: boolean;
      snowLevel: SnowLevel;
      packageJiggle: number;
      packageBounce: number;
      onConsumeJiggle: (next: number) => void;
      onConsumeBounce: (next: number) => void;
    }
  ) => void;
}

const VEC_UNIT = new THREE.Vector3(1, 1, 1);
const VEC_BLOOM_STAR = new THREE.Vector3(1.06, 1.06, 1.06);

export function createFinaleController(
  pipeline: ScenePipeline,
  lighting: LightingRig,
  world: WorldController,
  particles: ParticleSystem,
  flashEl: HTMLElement,
  callbacks: FinaleCallbacks
): FinaleController {
  let phase: FinalePhase = 'IDLE';
  let phaseTimer = 0;
  let returnTimer = 0;
  let starSpinBoost = 0;

  const transitionTo = (next: FinalePhase): void => {
    phase = next;
    phaseTimer = 0;
    callbacks.onPhaseChange(next);
  };

  const getPhase = (): FinalePhase => phase;

  const setPhase = (next: FinalePhase): void => {
    phase = next;
    callbacks.onPhaseChange(next);
  };

  const isMagicActive = (): boolean =>
    phase === 'GIFT_STREAM' ||
    phase === 'HELIX_WRAP' ||
    phase === 'STAR_IGNITE' ||
    phase === 'BLOOM' ||
    phase === 'NOTE';

  const startFinale = (themeKey: ThemeId, isDay: boolean): void => {
    callbacks.onCloseMobileMenu();
    transitionTo('GIFT_STREAM');
    starSpinBoost = 0.6;

    const palette = THEMES[themeKey].magicPalette;

    world.packageGroup.visible = false;
    world.qSprite.visible = false;
    world.beacon.intensity = 0;
    world.snow.points.visible = false;

    flashEl.classList.remove('go');
    void flashEl.offsetWidth;
    flashEl.classList.add('go');

    lighting.setFinaleDimmed(themeKey, isDay);

    world.starLight.intensity = 8;
    world.starGroup.scale.setScalar(0.8);

    particles.resetForStream(palette);
    pipeline.startCameraTween(pipeline.getFinaleCamPos(), FINALE_CAM_TGT, 1.8);
  };

  const returnToTree = (isDrone: boolean, snowLevel: SnowLevel): void => {
    if (phase === 'RETURN' || phase === 'IDLE') return;
    callbacks.onHideNote();
    transitionTo('RETURN');
    returnTimer = 0;

    if (snowLevel !== 2) {
      world.snow.points.visible = true;
      const mat = world.snow.points.material as THREE.PointsMaterial;
      mat.opacity = 0.05;
    }

    particles.dissolveActiveStardust();
    const targetPos = isDrone ? DRONE_CAM_POS : pipeline.getDefaultCamPos();
    pipeline.startCameraTween(targetPos, DEFAULT_CAM_TGT, 1.3);
  };

  const update = (
    dt: number,
    elapsed: number,
    ctx: {
      themeKey: ThemeId;
      isDay: boolean;
      lightsOn: boolean;
      snowLevel: SnowLevel;
      packageJiggle: number;
      packageBounce: number;
      onConsumeJiggle: (next: number) => void;
      onConsumeBounce: (next: number) => void;
    }
  ): void => {
    const { themeKey, isDay, lightsOn, snowLevel } = ctx;
    const palette = THEMES[themeKey].magicPalette;

    // Tree sway & star spin
    world.treeGroup.rotation.y = Math.sin(elapsed * 0.1) * 0.025;
    starSpinBoost = Math.max(0, starSpinBoost - dt * 0.45);
    world.starGroup.rotation.y += dt * (0.25 + starSpinBoost * 3.8);

    if (lightsOn && phase === 'IDLE') {
      world.starLight.intensity = STAR_BASE_INTENSITY + Math.sin(elapsed * 3.0) * 8;
    }

    // Ambient sparkles
    particles.updateAmbient(elapsed, phase);

    // Package idle & feedback animations
    if (phase === 'IDLE') {
      world.packageGroup.position.y = PACKAGE_BASE_POS.y + Math.sin(elapsed * 1.8) * 0.08;
      world.packageGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.05;
      if (Math.sin(elapsed * 0.5) > 0.96) {
        world.packageGroup.rotation.z = Math.sin(elapsed * 30) * 0.03;
      } else {
        world.packageGroup.rotation.z *= 0.9;
      }
      world.beacon.intensity = 1.5 + Math.sin(elapsed * 3) * 1.0;
      world.qSprite.position.y = 1.6 + Math.sin(elapsed * 2) * 0.15;
      world.qSprite.material.opacity = 0.8 + Math.sin(elapsed * 4) * 0.2;
    }

    if (ctx.packageJiggle > 0) {
      const nextJiggle = Math.max(0, ctx.packageJiggle - dt * 1.4);
      world.packageGroup.rotation.z = Math.sin(elapsed * 40) * 0.08 * nextJiggle;
      world.packageGroup.position.x =
        PACKAGE_BASE_POS.x + Math.sin(elapsed * 35) * 0.06 * nextJiggle;
      ctx.onConsumeJiggle(nextJiggle);
    }

    if (ctx.packageBounce > 0) {
      const nextBounce = Math.max(0, ctx.packageBounce - dt * 1.2);
      world.packageGroup.position.y = PACKAGE_BASE_POS.y + Math.sin((1 - nextBounce) * Math.PI) * 3;
      world.packageGroup.position.x = PACKAGE_BASE_POS.x + (1 - nextBounce) * 4;
      world.packageGroup.rotation.z = nextBounce * 6;
      if (nextBounce <= 0.01) {
        world.packageGroup.position.copy(PACKAGE_BASE_POS);
        world.packageGroup.rotation.z = 0;
        ctx.onConsumeBounce(0);
      } else {
        ctx.onConsumeBounce(nextBounce);
      }
    }

    // Finale state machine
    if (phase === 'GIFT_STREAM') {
      phaseTimer += dt;
      const streamDur = 1.25;
      const allArrived = particles.updateStream(dt, streamDur);

      lighting.auraLight.position.set(0, 2.0, 0);
      lighting.auraLight.intensity = Math.min(14, phaseTimer * 12);
      lighting.auraLight.color.setHex(palette[0]);

      if (phaseTimer >= streamDur || allArrived) {
        particles.hideStreamSparks();
        transitionTo('HELIX_WRAP');
        particles.showHelixSparks();
      }
    } else if (phase === 'HELIX_WRAP') {
      phaseTimer += dt;
      const wrapDur = 2.5;
      const wrapProgress = Math.min(1, phaseTimer / wrapDur);

      const waveY = 1.8 + wrapProgress * 9.9;
      const waveAngle = wrapProgress * Math.PI * 5;

      lighting.auraLight.position.set(Math.cos(waveAngle) * 2.2, waveY, Math.sin(waveAngle) * 2.2);
      lighting.auraLight.intensity = 24 + Math.sin(phaseTimer * 8) * 6;
      lighting.auraLight.color.setHex(palette[0]);

      lighting.auraLight2.position.set(
        Math.cos(waveAngle + Math.PI) * 2.2,
        waveY,
        Math.sin(waveAngle + Math.PI) * 2.2
      );
      lighting.auraLight2.intensity = 18;
      lighting.auraLight2.color.setHex(palette[1]);

      particles.updateHelix(dt, elapsed, wrapProgress);

      for (let idx = 0; idx < world.lamps.length; idx++) {
        const lamp = world.lamps[idx];
        if (!lamp.light || !lightsOn) continue;
        const distY = Math.abs(lamp.mesh.position.y - waveY);
        const lAngle = Math.atan2(lamp.mesh.position.z, lamp.mesh.position.x);
        const angleMatch = 0.5 + 0.5 * Math.cos(lAngle - waveAngle);
        const wave = Math.max(0, 1 - distY * 0.42) * (0.45 + 0.55 * angleMatch);
        lamp.light.intensity = lamp.baseIntensity * (1 + wave * 2.2);
        lamp.light.color.setHex(palette[idx % palette.length]);
      }

      for (let idx = 0; idx < world.ornaments.length; idx++) {
        const orn = world.ornaments[idx];
        const distY = Math.abs(orn.mesh.position.y - waveY);
        const angleMatch = 0.5 + 0.5 * Math.cos(orn.angle - waveAngle);
        const wave = Math.max(0, 1 - distY * 0.4) * (0.45 + 0.55 * angleMatch);
        orn.mesh.scale.setScalar(1 + wave * 0.28);
        orn.material.emissive.setHex(palette[idx % palette.length]);
        orn.material.emissiveIntensity = 0.12 + wave * 0.65;
      }

      particles.activateStardustUpTo(wrapProgress);

      if (wrapProgress >= 1) {
        particles.hideHelixSparks();
        transitionTo('STAR_IGNITE');
        starSpinBoost = 2.6;
        particles.triggerStarBurst(palette);
        world.starLight.intensity = 55;
        world.starGroup.scale.setScalar(1.42);
        if (pipeline.scene.fog instanceof THREE.FogExp2) {
          pipeline.scene.fog.density = 0.008;
        }
      }
    } else if (phase === 'STAR_IGNITE') {
      phaseTimer += dt;
      const dur = 0.85;
      const p = Math.min(1, phaseTimer / dur);

      lighting.restoreFinaleLighting(themeKey, isDay, p);
      world.starLight.intensity = 55 - p * (55 - STAR_BASE_INTENSITY * 1.4);
      world.starGroup.scale.setScalar(1.42 - p * 0.34);
      particles.updateBurst(dt, p);

      if (p >= 1) {
        particles.hideBurstSparks();
        transitionTo('BLOOM');
      }
    } else if (phase === 'BLOOM') {
      phaseTimer += dt;
      lighting.auraLight.intensity += (0 - lighting.auraLight.intensity) * Math.min(1, dt * 3);
      lighting.auraLight2.intensity += (0 - lighting.auraLight2.intensity) * Math.min(1, dt * 3);

      world.starGroup.scale.lerp(VEC_BLOOM_STAR, Math.min(1, dt * 4));

      const lampColor = THEMES[themeKey].lampColor;
      for (const lamp of world.lamps) {
        if (lamp.light && lightsOn) {
          const target = lamp.baseIntensity * 1.65;
          lamp.light.intensity += (target - lamp.light.intensity) * Math.min(1, dt * 3);
          lamp.light.color.lerp(new THREE.Color(lampColor), Math.min(1, dt * 2.5));
        }
      }

      for (let idx = 0; idx < world.ornaments.length; idx++) {
        const orn = world.ornaments[idx];
        orn.mesh.scale.lerp(VEC_UNIT, Math.min(1, dt * 4));
        orn.material.emissiveIntensity = 0.28 + 0.18 * Math.sin(elapsed * 3.5 + idx);
      }

      if (phaseTimer > 0.75) {
        transitionTo('NOTE');
        callbacks.onShowNote();
      }
    } else if (phase === 'NOTE') {
      if (lightsOn) {
        world.starLight.intensity = STAR_BASE_INTENSITY * 1.45 + Math.sin(elapsed * 4.0) * 12;
      }
      for (let idx = 0; idx < world.ornaments.length; idx++) {
        world.ornaments[idx].material.emissiveIntensity =
          0.25 + 0.18 * Math.sin(elapsed * 3.2 + idx);
      }
    } else if (phase === 'RETURN') {
      returnTimer += dt;
      lighting.auraLight.intensity = 0;
      lighting.auraLight2.intensity = 0;

      if (snowLevel !== 2) {
        const targetSnowOpacity = snowLevel === 1 ? 1.0 : 0.85;
        const snowMat = world.snow.points.material as THREE.PointsMaterial;
        snowMat.opacity += (targetSnowOpacity - snowMat.opacity) * Math.min(1, dt * 3.5);
      }

      for (const orn of world.ornaments) {
        orn.mesh.scale.lerp(VEC_UNIT, Math.min(1, dt * 6));
        orn.material.emissive.copy(orn.baseColor);
        orn.material.emissiveIntensity +=
          (0.08 - orn.material.emissiveIntensity) * Math.min(1, dt * 5);
      }

      const lampColor = THEMES[themeKey].lampColor;
      for (const lamp of world.lamps) {
        if (lamp.light && lightsOn) {
          lamp.light.intensity += (lamp.baseIntensity - lamp.light.intensity) * Math.min(1, dt * 5);
          lamp.light.color.lerp(new THREE.Color(lampColor), Math.min(1, dt * 5));
        }
      }

      world.starGroup.scale.lerp(VEC_UNIT, Math.min(1, dt * 6));
      world.starLight.intensity +=
        (STAR_BASE_INTENSITY - world.starLight.intensity) * Math.min(1, dt * 5);

      if (returnTimer >= 1.1) {
        particles.clearStardust();
        world.applyTheme(themeKey, isDay, 'IDLE');
        world.resetPackageVisual();
        setPhase('IDLE');
      }
    }

    particles.updateStardust(dt, elapsed, palette);
  };

  return {
    getPhase,
    setPhase,
    isMagicActive,
    startFinale,
    returnToTree,
    update
  };
}
