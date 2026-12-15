import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { CameraTweenState } from '../types/world.ts';

export const DEFAULT_CAM_TGT = new THREE.Vector3(-0.6, 5.0, 0.6);
export const DRONE_CAM_POS = new THREE.Vector3(0, 27, 21);
export const FINALE_CAM_TGT = new THREE.Vector3(0, 6.8, 0);

export interface ScenePipeline {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer;
  bloomPass: UnrealBloomPass;
  controls: OrbitControls;
  camTween: CameraTweenState;
  getDefaultCamPos: () => THREE.Vector3;
  getFinaleCamPos: () => THREE.Vector3;
  startCameraTween: (
    targetPos: THREE.Vector3,
    targetLookAt: THREE.Vector3,
    duration?: number
  ) => void;
  updateCameraTween: (dt: number) => void;
  resize: (width: number, height: number, isMobile: boolean) => void;
}

export function createScenePipeline(isMobile: boolean): ScenePipeline {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x7a7288);
  scene.fog = new THREE.FogExp2(0x7a7288, 0.008);

  const getDefaultCamPos = (): THREE.Vector3 => {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    if (aspect < 0.75) {
      return new THREE.Vector3(24, 21, 36);
    }
    if (aspect < 1.1) {
      return new THREE.Vector3(21, 18.5, 31);
    }
    return new THREE.Vector3(18, 16, 26);
  };

  const getFinaleCamPos = (): THREE.Vector3 => {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    return aspect < 0.85 ? new THREE.Vector3(0, 16, 40) : new THREE.Vector3(0, 14.5, 33);
  };

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 180);
  camera.position.copy(getDefaultCamPos());

  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.domElement.style.position = 'fixed';
  renderer.domElement.style.inset = '0';
  renderer.domElement.style.zIndex = '1';
  document.body.appendChild(renderer.domElement);

  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.floor(window.innerWidth * 0.5), Math.floor(window.innerHeight * 0.5)),
    0.15,
    0.15,
    1.25
  );
  composer.addPass(bloomPass);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(DEFAULT_CAM_TGT);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 10;
  controls.maxDistance = 56;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.update();

  const camTween: CameraTweenState = {
    active: false,
    elapsed: 0,
    duration: 1.2,
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    startTgt: new THREE.Vector3(),
    endTgt: new THREE.Vector3()
  };

  controls.addEventListener('start', () => {
    camTween.active = false;
    if (!isMobile) {
      renderer.domElement.style.cursor = 'grabbing';
    }
  });

  controls.addEventListener('end', () => {
    if (!isMobile) {
      renderer.domElement.style.cursor = 'grab';
    }
  });

  if (!isMobile) {
    renderer.domElement.style.cursor = 'grab';
  }

  const startCameraTween = (
    targetPos: THREE.Vector3,
    targetLookAt: THREE.Vector3,
    duration = 1.2
  ): void => {
    camTween.active = true;
    camTween.elapsed = 0;
    camTween.duration = duration;
    camTween.startPos.copy(camera.position);
    camTween.endPos.copy(targetPos);
    camTween.startTgt.copy(controls.target);
    camTween.endTgt.copy(targetLookAt);
  };

  const updateCameraTween = (dt: number): void => {
    if (!camTween.active) return;
    camTween.elapsed += dt;
    const raw = Math.min(1, camTween.elapsed / camTween.duration);
    const ease = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
    camera.position.lerpVectors(camTween.startPos, camTween.endPos, ease);
    controls.target.lerpVectors(camTween.startTgt, camTween.endTgt, ease);
    if (raw >= 1) {
      camTween.active = false;
    }
  };

  const resize = (width: number, height: number, mobile: boolean): void => {
    isMobile = mobile;
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    composer.setSize(width, height);
    bloomPass.resolution.set(Math.floor(width * 0.5), Math.floor(height * 0.5));
  };

  return {
    scene,
    camera,
    renderer,
    composer,
    bloomPass,
    controls,
    camTween,
    getDefaultCamPos,
    getFinaleCamPos,
    startCameraTween,
    updateCameraTween,
    resize
  };
}
