import * as THREE from 'three';
import { THEMES } from '../config/themes.ts';
import type { ThemeId } from '../types/world.ts';

export interface LightingRig {
  hemi: THREE.HemisphereLight;
  moon: THREE.DirectionalLight;
  rim: THREE.DirectionalLight;
  treeFill: THREE.PointLight;
  auraLight: THREE.PointLight;
  auraLight2: THREE.PointLight;
  applyEnvironment: (
    themeKey: ThemeId,
    isDay: boolean,
    leafMaterials?: THREE.MeshStandardMaterial[],
    onTextureLookup?: (base: string, shades: readonly string[], seed: number) => THREE.CanvasTexture
  ) => void;
  setFinaleDimmed: (themeKey: ThemeId, isDay: boolean) => void;
  restoreFinaleLighting: (themeKey: ThemeId, isDay: boolean, progress: number) => void;
}

export function createLightingRig(scene: THREE.Scene, isMobile: boolean): LightingRig {
  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 0.6);
  scene.add(hemi);

  const moon = new THREE.DirectionalLight(0xffffff, 1.0);
  moon.position.set(-9, 16, 8);
  moon.castShadow = true;
  const shadowRes = isMobile ? 1024 : 1536;
  moon.shadow.mapSize.set(shadowRes, shadowRes);
  moon.shadow.camera.left = -18;
  moon.shadow.camera.right = 18;
  moon.shadow.camera.top = 20;
  moon.shadow.camera.bottom = -14;
  scene.add(moon);

  const rim = new THREE.DirectionalLight(0x8899cc, 0.45);
  rim.position.set(12, 10, -12);
  scene.add(rim);

  const treeFill = new THREE.PointLight(0xffeedd, 0, 20, 1.5);
  treeFill.position.set(0, 5, 4);
  scene.add(treeFill);

  const auraLight = new THREE.PointLight(0xffcc66, 0, 26, 1.35);
  auraLight.position.set(0, 5, 0);
  scene.add(auraLight);

  const auraLight2 = new THREE.PointLight(0xaa55ee, 0, 22, 1.4);
  auraLight2.position.set(0, 5, 0);
  scene.add(auraLight2);

  const applyEnvironment = (
    themeKey: ThemeId,
    isDay: boolean,
    leafMaterials: THREE.MeshStandardMaterial[] = [],
    onTextureLookup?: (base: string, shades: readonly string[], seed: number) => THREE.CanvasTexture
  ): void => {
    const theme = THEMES[themeKey];
    const p = isDay ? theme.day : theme.night;

    if (scene.background instanceof THREE.Color) {
      scene.background.setHex(p.bg);
    }
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.setHex(p.fog);
      scene.fog.density = 0.008;
    }

    hemi.color.setHex(p.hemiSky);
    hemi.groundColor.setHex(p.hemiGround);
    hemi.intensity = p.hemi;
    moon.color.setHex(p.moonColor);
    moon.intensity = p.moon;
    rim.color.setHex(p.rimColor);
    rim.intensity = p.rim;
    treeFill.intensity = p.fill;
    treeFill.color.setHex(isDay ? 0xffeecc : 0xffe8c2);

    if (leafMaterials.length > 0 && onTextureLookup) {
      const specs = isDay ? theme.dayLeafSpecs : theme.nightLeafSpecs;
      for (let i = 0; i < leafMaterials.length; i++) {
        const [base, shades, seed] = specs[i % specs.length];
        leafMaterials[i].map = onTextureLookup(base, shades, seed);
        leafMaterials[i].emissive.setHex(p.leafEmissive);
        leafMaterials[i].emissiveIntensity = p.leafEmissiveInt;
        leafMaterials[i].needsUpdate = true;
      }
    }
  };

  const setFinaleDimmed = (themeKey: ThemeId, isDay: boolean): void => {
    const env = isDay ? THEMES[themeKey].day : THEMES[themeKey].night;
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.density = 0.0065;
    }
    hemi.intensity = env.hemi * 0.62;
    moon.intensity = env.moon * 0.65;
    rim.intensity = env.rim * 0.65;
  };

  const restoreFinaleLighting = (themeKey: ThemeId, isDay: boolean, progress: number): void => {
    const env = isDay ? THEMES[themeKey].day : THEMES[themeKey].night;
    hemi.intensity = env.hemi * (0.62 + 0.38 * progress);
    moon.intensity = env.moon * (0.65 + 0.35 * progress);
    rim.intensity = env.rim * (0.65 + 0.35 * progress);
  };

  return {
    hemi,
    moon,
    rim,
    treeFill,
    auraLight,
    auraLight2,
    applyEnvironment,
    setFinaleDimmed,
    restoreFinaleLighting
  };
}
