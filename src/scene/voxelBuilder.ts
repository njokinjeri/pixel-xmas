import * as THREE from 'three';
import type { TextureSpec, VoxelTransform } from '../types/world.ts';

export const SHARED_VOXEL_GEO = new THREE.BoxGeometry(1, 1, 1);

const textureCache = new Map<string, THREE.CanvasTexture>();
const dummyObj = new THREE.Object3D();

export function getCachedPixelTexture(
  base: string,
  colors: readonly string[],
  seed = 1
): THREE.CanvasTexture {
  const key = `${base}|${colors.join(',')}|${seed}`;
  const cached = textureCache.get(key);
  if (cached) {
    return cached;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable for pixel texture generation');
  }

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 16, 16);

  let state = seed >>> 0;
  const nextRand = (): number => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };

  for (let i = 0; i < 105; i++) {
    ctx.fillStyle = colors[Math.floor(nextRand() * colors.length)];
    ctx.globalAlpha = 0.35 + nextRand() * 0.55;
    ctx.fillRect(
      Math.floor(nextRand() * 16),
      Math.floor(nextRand() * 16),
      1 + Math.floor(nextRand() * 3),
      1 + Math.floor(nextRand() * 2)
    );
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, texture);
  return texture;
}

export function createBlockMaterial(
  base: string,
  shades: readonly string[],
  seed: number,
  emissive = 0x000000,
  intensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: getCachedPixelTexture(base, shades, seed),
    roughness: 1,
    emissive,
    emissiveIntensity: intensity
  });
}

export function applyTextureSpec(material: THREE.MeshStandardMaterial, spec: TextureSpec): void {
  const [base, shades, seed, emissive = 0x000000, intensity = 0] = spec;
  material.map = getCachedPixelTexture(base, shades, seed);
  material.emissive.setHex(emissive);
  material.emissiveIntensity = intensity;
  material.needsUpdate = true;
}

export function createVoxelCube(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  sx = 1,
  sy = sx,
  sz = sx
): THREE.Mesh {
  const mesh = new THREE.Mesh(SHARED_VOXEL_GEO, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function createInstancedVoxels(
  parent: THREE.Object3D,
  transforms: readonly VoxelTransform[],
  material: THREE.Material,
  castShadow = true,
  receiveShadow = true
): THREE.InstancedMesh | null {
  if (transforms.length === 0) {
    return null;
  }

  const instanced = new THREE.InstancedMesh(SHARED_VOXEL_GEO, material, transforms.length);
  instanced.castShadow = castShadow;
  instanced.receiveShadow = receiveShadow;

  for (let i = 0; i < transforms.length; i++) {
    const tr = transforms[i];
    dummyObj.position.set(tr.x, tr.y, tr.z);
    dummyObj.scale.set(tr.sx ?? 1, tr.sy ?? tr.sx ?? 1, tr.sz ?? tr.sx ?? 1);
    dummyObj.updateMatrix();
    instanced.setMatrixAt(i, dummyObj.matrix);
  }

  instanced.instanceMatrix.needsUpdate = true;
  parent.add(instanced);
  return instanced;
}
