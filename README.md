# Pixel Xmas

Pixel Xmas is a cozy, interactive 3D holiday snowglobe built for the browser with TypeScript, Three.js, and Vite. Step into a miniature voxel forest, shift the mood from crisp winter daylight to glowing midnight snowfall, and unwrap a mystery gift beneath the tree for a surprise light show.

## Previews

### Site Walkthrough

<img src="./docs/site-walkthrough.gif" width="100%" alt="Pixel Xmas Site Walkthrough" />

### Voxel Themes

|               **Purple & Pink**                |                   **Classic**                    |                 **Ice**                  |
| :--------------------------------------------: | :----------------------------------------------: | :--------------------------------------: |
| ![Purple Xmas Preview](./docs/purple-xmas.gif) | ![Classic Xmas Preview](./docs/classic-xmas.gif) | ![Ice Xmas Preview](./docs/ice-xmas.gif) |
|             Electric twilight glow             |             Fireside gold & crimson              |         Sub-zero crystal shimmer         |

## What You Can Do

- **Switch Color Worlds:** Flip between three distinct holiday palettes—**Purple & Pink**, **Classic**, and **Ice**—complete with custom pixel textures and matching ambient lighting.
- **Shape the Atmosphere:** Shift seamlessly between **Day** and **Night**, cycle **Snow** from gentle flurries to a heavy storm (or turn it off), toggle the tree **Lights**, and switch between free-orbit and overhead **Drone** camera views.
- **Unwrap the Mystery Gift:** Click the glowing `?` package tucked beside the tree to answer the **Naughty or Nice** prompt. Pick **Nice** to trigger a multi-stage finale—twin ribbons of light spiral up the branches, ignite the rooftop star, and shower the clearing in orbiting stardust before revealing a holiday note.

## Under the Hood

- **Crisp Voxel Craft:** Procedural 16×16 pixel textures cached on HTML5 canvases with nearest-neighbor filtering keep every block edge razor-sharp.
- **Batched 3D Rendering:** `InstancedMesh` rendering and shared unit geometries keep frame rates smooth even with dense snowfields and layered foliage.
- **Post-Processing & Timing:** Selective `UnrealBloomPass` lighting gives the star, lamps, and finale sparks a soft halo, driven by `THREE.Timer` for consistent frame-delta animation.

## Project Structure

```
pixel-xmas/
├── docs/                  # Preview GIFs for README showcase
├── public/                # Static assets, favicon, and manifest
├── src/
│   ├── config/            # Theme palettes, lighting presets, and material specs
│   ├── fx/                # Spark texture, particle pools, and finale state controller
│   ├── scene/             # Renderer/composer, lighting rig, voxel builders, and world assembly
│   ├── styles/            # HUD, modal, and responsive styling
│   ├── types/             # Shared TypeScript interfaces and union types
│   ├── ui/                # HUD controls, package raycasting, and toast notifications
│   └── main.ts            # Application entry point and animation loop
├── index.html
├── package.json
└── tsconfig.json
```

## Controls

- Drag: Orbit around the scene

- Scroll: Zoom in and out

- Click Package (?): Open the Naughty / Nice modal to trigger the finale

- Right-Hand HUD: Switch themes, toggle camera view, switch Day/Night, cycle snow intensity, toggle lights, or open info

## Getting Started

```
npm install
npm run dev
```

## Contributing & Iterations

Pixel-xmas plays around with the holiday season theme, and the repo is wide open if you want to take it somewhere else. You might decide to build out something entirely different—perhaps an entire voxel village. Remain curious enough to see your imagination come to life.

_~ KEEP BUILDING_
