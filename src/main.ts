import * as THREE from 'three';
import './styles/main.css';
import type { SnowLevel, ThemeId } from './types/world.ts';
import { createScenePipeline, DEFAULT_CAM_TGT, DRONE_CAM_POS } from './scene/renderer.ts';
import { createLightingRig } from './scene/lighting.ts';
import { buildWorld } from './scene/worldBuilder.ts';
import { createParticleSystem } from './fx/particles.ts';
import { createFinaleController } from './fx/finaleController.ts';
import { createToastController } from './ui/toast.ts';
import { createHudController } from './ui/hudController.ts';
import { createPackageInteraction } from './ui/packageInteraction.ts';

function requireElement<T extends HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) {
    throw new Error(`Missing required DOM element: ${selector}`);
  }
  return el;
}

const initialMobile = window.innerWidth <= 800;
let currentTheme: ThemeId = 'PURPLE_PINK';

const toastEl = requireElement<HTMLElement>('#toast');
const flashEl = requireElement<HTMLElement>('#flash');

const toast = createToastController(toastEl);

const pipeline = createScenePipeline(initialMobile);
const lighting = createLightingRig(pipeline.scene, initialMobile);
const world = buildWorld(pipeline.scene, lighting, currentTheme, true, true, initialMobile);
const particles = createParticleSystem(world.fxGroup, currentTheme, initialMobile);

let packageControllerRef: ReturnType<typeof createPackageInteraction> | null = null;
let hudControllerRef: ReturnType<typeof createHudController> | null = null;

const finale = createFinaleController(pipeline, lighting, world, particles, flashEl, {
  onPhaseChange: () => {
    // State transitions handled across finale, snow, and interaction controllers
  },
  onShowNote: () => {
    packageControllerRef?.showNote();
  },
  onHideNote: () => {
    packageControllerRef?.hideNote();
  },
  onCloseMobileMenu: () => {
    hudControllerRef?.setMenuOpen(false);
  }
});

const syncSnowVisibility = (snowLevel: SnowLevel): void => {
  const magicActive = finale.isMagicActive();
  const pointsMat = world.snow.points.material as THREE.PointsMaterial;

  if (snowLevel === 0) {
    world.snow.points.visible = !magicActive;
    pointsMat.opacity = 0.85;
    pointsMat.size = 0.45;
  } else if (snowLevel === 1) {
    world.snow.points.visible = !magicActive;
    pointsMat.opacity = 1.0;
    pointsMat.size = 0.7;
  } else {
    world.snow.points.visible = false;
  }
};

const hud = createHudController(toast, {
  onSelectTheme: (nextTheme) => {
    currentTheme = nextTheme;
    world.applyTheme(currentTheme, hud.isDaytime(), finale.getPhase());
    particles.applyPalette(currentTheme);
  },
  onToggleDroneView: (isDrone) => {
    if (isDrone) {
      pipeline.startCameraTween(DRONE_CAM_POS, DEFAULT_CAM_TGT, 0.85);
    } else {
      pipeline.startCameraTween(pipeline.getDefaultCamPos(), DEFAULT_CAM_TGT, 0.85);
    }
  },
  onToggleDayNight: (isDay) => {
    lighting.applyEnvironment(currentTheme, isDay);
    world.setStarfieldVisible(!isDay);
  },
  onCycleSnow: (snowLevel) => {
    syncSnowVisibility(snowLevel);
  },
  onToggleLights: (lightsOn) => {
    world.setLightsVisible(lightsOn);
  },
  isMagicActive: () => finale.isMagicActive()
});
hudControllerRef = hud;

const packageInteraction = createPackageInteraction(
  pipeline.renderer.domElement,
  pipeline.camera,
  world,
  finale,
  hud,
  toast,
  () => currentTheme
);
packageControllerRef = packageInteraction;

// Render initial frame immediately
pipeline.controls.update();
pipeline.composer.render();

const timer = new THREE.Timer();
timer.connect(document);

function animate(timestamp: number): void {
  window.requestAnimationFrame(animate);
  timer.update(timestamp);
  const dt = Math.min(timer.getDelta(), 0.05);
  const elapsed = timer.getElapsed();

  pipeline.updateCameraTween(dt);

  finale.update(dt, elapsed, {
    themeKey: currentTheme,
    isDay: hud.isDaytime(),
    lightsOn: hud.areLightsOn(),
    snowLevel: hud.getSnowLevel(),
    packageJiggle: packageInteraction.getJiggle(),
    packageBounce: packageInteraction.getBounce(),
    onConsumeJiggle: (next) => packageInteraction.setJiggle(next),
    onConsumeBounce: (next) => packageInteraction.setBounce(next)
  });

  world.snow.update(dt, elapsed, hud.getSnowLevel(), finale.isMagicActive());

  pipeline.controls.update();
  pipeline.composer.render();
}

window.requestAnimationFrame(animate);

window.addEventListener('resize', () => {
  const mobile = window.innerWidth <= 800;
  pipeline.resize(window.innerWidth, window.innerHeight, mobile);
  hud.handleResize();
});
