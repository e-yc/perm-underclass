# Earth maps

Starting in Ohio, the voxel renderer loads three local maps for ocean depth and territory masks. The optional smooth renderer also loads the two color maps and the elevation map. All six are north-up WebPs.

* `earthColor.webp` and `usaColor.webp` are a 2,304 × 1,152 global map and a 1,050 × 526 regional crop from NASA Earth Observatory’s [August Blue Marble Next Generation mosaic](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/).
* `earthHeight.webp` and `earthDepth.webp` are 1,536 × 768 reductions of the [elevation and ocean depth maps](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/topography-bathymetry-maps/) by Jesse Allen, NASA Earth Observatory, using GEBCO data from the British Oceanographic Data Centre.
* `worldMask.webp` and `usaMask.webp` are distance fields derived from public domain [Natural Earth](https://www.naturalearthdata.com/) 1:50m country, lake and state boundaries. The red and green global channels select land and North America. The US crop spans 130°W–60°W and 20°N–55°N. Red selects the contiguous states, green locates state borders, and blue selects Ohio. Small islands and inland waterways are simplified.

Run `python3 tools/globe-plots.py` with Pillow installed after changing the masks, global color map or elevation map. The script samples each land tile at 25 points and encodes eight colors and five height levels in `js/globe-plots.js`. The terrain and racks use these same rows. Three partial coastal tiles keep Florida and Maine connected, and four cells under Ohio are reserved for the previous stage.

The sea extends under the land to fill seams between grids. Only the original ocean plots take racks. `js/water.js` finds exposed edges on the actual land blocks and checks the world mask just offshore to keep foam out of inland gaps. Water and foam sample the same swell in globe coordinates.

The Three.js shaders adapt Morgan McGuire’s supplied [Casual Effects](https://casual-effects.com/) planet and cloud work, including the [noise helpers](https://www.shadertoy.com/view/4dS3Wd) credited there. The animated weather is illustrative. The renderer interpolates two cloud density maps. On the voxel Earth, `js/clouds.js` samples them on a finer grid above the terrain to size each cloud block. The visible blocks and their shadows use the same geometry, and clicks pass through to the globe. The smooth preview still uses volume ray marching.
