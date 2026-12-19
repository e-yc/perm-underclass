import * as THREE from "../vendor/three.module.min.js";

// The target is linear, with an opaque model over a transparent clear. Flip
// the WebGL rows and encode RGB for a regular sRGB canvas while downsampling.
const srgb = Uint8ClampedArray.from({ length: 256 }, (_, i) =>
  255 * THREE.ColorManagement.fromWorkingColorSpace(new THREE.Color(i/255, 0, 0), THREE.SRGBColorSpace).r);

// Equipment and print portraits share one small offscreen buffer. Leave the
// active scene, render target and clear colour as the game left them.
export const ICON_SIZE = 112;
const width = ICON_SIZE, side = 2 * width;
const target = new THREE.WebGLRenderTarget(side, side);
const pixels = new Uint8Array(side * side * 4);

export function drawModelIcon(renderer, canvas, scene, camera) {
  const prev = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel();
  const clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
  try {
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);
    renderer.clear(true, true, false);
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, side, side, pixels);
  } finally {
    renderer.setRenderTarget(prev, face, mip);
    renderer.setClearColor(clear, alpha);
  }

  canvas.width = canvas.height = width;
  const ctx = canvas.getContext("2d"), image = ctx.createImageData(width, width);
  const stride = side * 4;
  const sum = k => pixels[k] + pixels[k+4] + pixels[k+stride] + pixels[k+stride+4];
  for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4, j = (side - 2 - 2 * y) * stride + 8 * x;
    const a = sum(j + 3);
    if (!a) continue;
    image.data[i + 3] = a / 4;
    for (let k = 0; k < 3; k++) image.data[i+k] = srgb[Math.round(sum(j+k) * 255 / a)];
  }
  ctx.putImageData(image, 0, 0);
}
