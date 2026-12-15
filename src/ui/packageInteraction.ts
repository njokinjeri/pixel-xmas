import * as THREE from 'three';
import { PACKAGE_BASE_POS, type WorldController } from '../scene/worldBuilder.ts';
import type { FinaleController } from '../fx/finaleController.ts';
import type { HudController } from './hudController.ts';
import type { ToastController } from './toast.ts';

export interface PackageInteractionController {
  getJiggle: () => number;
  setJiggle: (value: number) => void;
  getBounce: () => number;
  setBounce: (value: number) => void;
  showNote: () => void;
  hideNote: () => void;
}

export function createPackageInteraction(
  domElement: HTMLCanvasElement,
  camera: THREE.PerspectiveCamera,
  world: WorldController,
  finale: FinaleController,
  hud: HudController,
  toast: ToastController,
  getCurrentTheme: () => 'PURPLE_PINK' | 'CLASSIC' | 'ICE'
): PackageInteractionController {
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const pkgModal = document.querySelector<HTMLElement>('#pkgModal');
  const naughtyBtn = document.querySelector<HTMLButtonElement>('#naughtyBtn');
  const niceBtn = document.querySelector<HTMLButtonElement>('#niceBtn');
  const noteOverlay = document.querySelector<HTMLElement>('#noteOverlay');

  if (!pkgModal || !naughtyBtn || !niceBtn || !noteOverlay) {
    throw new Error('Required package modal or note elements not found');
  }

  let pointerDownPos: { x: number; y: number } | null = null;
  let lastHoverCheck = 0;
  let jiggle = 0;
  let bounce = 0;
  let naughtyTimeoutId: number | undefined;

  const setPointerNdc = (clientX: number, clientY: number): void => {
    pointerNdc.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
  };

  const hitsPackage = (): boolean => {
    raycaster.setFromCamera(pointerNdc, camera);
    return raycaster.intersectObjects(world.packageGroup.children, true).length > 0;
  };

  const openPackageMenu = (): void => {
    if (window.innerWidth <= 800) {
      hud.setMenuOpen(false);
    }
    finale.setPhase('CONFIRM');
    pkgModal.classList.add('show');
    jiggle = 1.0;
    world.qSprite.visible = false;
    if (!hud.isMobileViewport()) {
      domElement.style.cursor = 'default';
    }
  };

  domElement.addEventListener('pointermove', (e) => {
    if (hud.isMobileViewport() || pointerDownPos) return;
    if (finale.getPhase() !== 'IDLE') {
      domElement.style.cursor = 'grab';
      return;
    }

    const now = performance.now();
    if (now - lastHoverCheck < 50) return;
    lastHoverCheck = now;

    setPointerNdc(e.clientX, e.clientY);
    domElement.style.cursor = hitsPackage() ? 'pointer' : 'grab';
  });

  domElement.addEventListener('pointerdown', (e) => {
    if (e.target !== domElement) return;
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  domElement.addEventListener('pointerup', (e) => {
    if (!pointerDownPos || e.target !== domElement) {
      pointerDownPos = null;
      return;
    }
    const travel = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    pointerDownPos = null;
    if (travel >= 6 || finale.getPhase() !== 'IDLE') return;

    setPointerNdc(e.clientX, e.clientY);
    if (hitsPackage()) {
      openPackageMenu();
    }
  });

  naughtyBtn.addEventListener('click', () => {
    pkgModal.classList.remove('show');
    toast.show('Naughty? Santa saw that. Try again.');
    bounce = 1.0;
    window.clearTimeout(naughtyTimeoutId);
    naughtyTimeoutId = window.setTimeout(() => {
      world.packageGroup.position.copy(PACKAGE_BASE_POS);
      world.packageGroup.rotation.z = 0;
      finale.setPhase('IDLE');
      world.qSprite.visible = true;
    }, 1600);
  });

  niceBtn.addEventListener('click', () => {
    pkgModal.classList.remove('show');
    finale.startFinale(getCurrentTheme(), hud.isDaytime());
  });

  const showNote = (): void => {
    noteOverlay.classList.add('show');
  };

  const hideNote = (): void => {
    noteOverlay.classList.remove('show');
  };

  noteOverlay.addEventListener('click', () => {
    finale.returnToTree(hud.isDroneView(), hud.getSnowLevel());
  });

  return {
    getJiggle: () => jiggle,
    setJiggle: (value: number) => {
      jiggle = value;
    },
    getBounce: () => bounce,
    setBounce: (value: number) => {
      bounce = value;
    },
    showNote,
    hideNote
  };
}
