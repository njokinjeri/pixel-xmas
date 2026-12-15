import * as THREE from 'three';

let cachedSparkTexture: THREE.CanvasTexture | null = null;

export function getSparkTexture(): THREE.CanvasTexture {
  if (cachedSparkTexture) {
    return cachedSparkTexture;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable for spark texture');
  }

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
    [6, 11],
    [9, 11],
    [5, 12],
    [6, 12],
    [9, 12],
    [10, 12],
    [7, 13],
    [8, 13],
    [7, 14],
    [8, 14],
    [7, 6],
    [8, 6],
    [7, 9],
    [8, 9],
    [6, 7],
    [9, 7],
    [6, 8],
    [9, 8]
  ];

  for (const [x, y] of pixels) {
    ctx.fillRect(x, y, 1, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  cachedSparkTexture = texture;
  return texture;
}
