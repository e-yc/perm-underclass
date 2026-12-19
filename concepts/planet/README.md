# Earth and the globe stages

Open [globe.html](globe.html) to try stages 9 through 13. The study has its own progress controls and does not read or write the game's saves. The stage buttons move the camera and can also recenter a view after a drag. Pause freezes the weather and makes stage changes immediate.

| Stage | Focus | Existing hardware |
|---|---|---|
| 9 · United States | Contiguous states, expanding from Ohio | Ohio racks |
| 10 · North America | The continent, including Alaska and Greenland | Completed contiguous USA |
| 11 · Every Continent | Remaining land, viewed across the Atlantic | North American racks |
| 12 · The Oceans | The Pacific intake network and open water | Land racks |
| 13 · The Entire Planet | Global conversion with an uneven skyline | The independent Combined study, starting at 45% |

Build progress is local to each stage. Stages 9–12 share a set of plots, with earlier areas shown fully built. The final stage switches to the larger, asymmetric hardware from the original planet experiment. The positions are illustrative.

Surroundings adjusts how much of the next territory remains visible. The spotlight follows geographic masks as the camera turns. On the global view the falloff moves to the outer edge of the planet. Moving cloud fronts are the default. Wisps stretches a thinner high cloud layer along the wind field, Original reuses the earlier Earth cloud field, and Off removes the clouds and their shadows. All three cloud fields thin over the active region.

`region-maps.js` contains two lossless distance maps derived from Natural Earth 1:50m country, state and lake data. The global map is 2,048 × 1,024 and the regional map is 1,536 × 768. Small islands and inland water are simplified for legibility. Both the shader and the placement code read the same masks. A 1,050 × 526 detail texture from the same NASA mosaic sharpens the continental USA.

## Original comparison

Open `index.html` directly in a WebGL 2 browser. No build step, server or external assets are needed. The game does not load this study.

* **Original** is a capture of the completed stage from the game at `d2826cb`.
* **Asymmetric** keeps the moon, exposed orange core and black racks. Uneven clusters follow the curve of the crust. Four larger stations and one suspended northern cable run break up the skyline.
* **Shadertoy** opens on the Americas with the Earth map enabled. Switch it off to see the procedural world from the supplied shader.
* **Combined** casts the hardware's shadows onto either world, cuts the cloud rays off at solid surfaces, and reduces cloud opacity so the machinery stays legible.

Drag to orbit or turn with the arrows. Pause freezes spin, lighting and weather. Build progress is a visual timeline for each hardware view. The two views remember separate values.

## Earth textures

`earth-maps.js` embeds three north-up, equirectangular WebP maps for offline use. All were scaled from NASA's 5,400 × 2,700 global JPEGs.

* The 2,304 × 1,152 color map comes from the [August Blue Marble Next Generation mosaic](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/) from NASA Earth Observatory.
* The 1,536 × 768 [land elevation and ocean depth maps](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/topography-bathymetry-maps/) are by Jesse Allen, NASA Earth Observatory, using GEBCO data from the British Oceanographic Data Centre.

Earth uses a sphere at the rack foundations. Elevation changes the surface normals and depth controls shelf color. Ocean glints and the thinner, moving cloud layer are simulated. The weather is illustrative.

## Rendering

`shaders.js` adapts Morgan McGuire's (@CasualEffects) planet and cloud shaders supplied for this study. The original noise helpers credit [Shadertoy 4dS3Wd](https://www.shadertoy.com/view/4dS3Wd). The reflection cubemap was absent from the supplied buffers, so `engine.js` builds a sky and horizon locally. Camera rotation is shared with the instanced geometry in `hardware.js`.

Buffer A stores radiance and eye distance. Buffer B marches the clouds at two thirds of the width and height for Earth and one third for the procedural planet. Buffer C swaps two history targets, discarding history on changes. The image pass adds bloom. Rendering requires WebGL 2 and `EXT_color_buffer_float`. Each view has a local WebP capture for browsers without those capabilities.
