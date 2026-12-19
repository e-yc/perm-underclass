import * as T from "../vendor/three.module.min.js";
import { takeoverWaves } from "./stage-cash.js";

// The longest flight lasts one launch window. Even as waves overlap,
// the peak is bounded by the densest window (40% of the planet payment).
const capacity = 144;

// Reuse the buyer's turntable frames in the floor's pixel camera. All
// the pieces share one draw, with no extra canvas or animation clock.
export function makeTakeoverCash(sheet, rows, camera, clearView, land) {
  const map = new T.Texture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(capacity * 12), 3).setUsage(T.DynamicDrawUsage);
  const uv = new T.BufferAttribute(new Float32Array(capacity * 8), 2).setUsage(T.DynamicDrawUsage);
  const index = [];
  for (let j = 0; j < 4 * capacity; j += 4) index.push(j, j+1, j+2, j, j+2, j+3);
  geo.setIndex(index);
  geo.setAttribute("position", pos);
  geo.setAttribute("uv", uv);
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false }));
  mesh.name = "Takeover cash";
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 100;

  function quad(i, x, y, size, tilt, frame, row) {
    const a = Math.cos(tilt)*size/2, b = Math.sin(tilt)*size/2;
    const j = i*4;
    pos.setXY(j, x-a+b, y-a-b);
    pos.setXY(j+1, x+a+b, y-a+b);
    pos.setXY(j+2, x+a-b, y+a+b);
    pos.setXY(j+3, x-a-b, y+a-b);
    const u = frame/20, v = 1 - (row+1)/4;
    uv.setXY(j, u, v);
    uv.setXY(j+1, u+.05, v);
    uv.setXY(j+2, u+.05, v+.25);
    uv.setXY(j+3, u, v+.25);
  }

  const pieces = [], p = new T.Vector3();
  let rush = 0, nextSpark = 0;
  function start(stage, small) {
    mesh.visible = false;
    geo.setDrawRange(0, 0);
    pieces.length = 0;
    nextSpark = 0;
    rush = T.MathUtils.smoothstep(stage, 7, 12);
    takeoverWaves(stage, small).forEach((wave, w) => {
      for (let j = 0; j < wave.length; j++) {
        const i = pieces.length;
        const angle = i * 2.4, radius = (.42 + .56 * (i * .732 % 1)) * (.58 + .21*w + .19*rush);
        pieces.push({
          kind: wave[j], start: .012 + w*.247 + .217*j/wave.length, flight: .171 + .046 * (i * .413 % 1),
          dx: Math.cos(angle)*radius, dy: Math.sin(angle)*radius,
          lane: i * .307 % 1, spin: i * .213 % 1, plot: undefined,
        });
      }
    });
  }

  // Steer the last stretch onto a real visible plot. Early in the zoom
  // the old place can fill the frame, with no new plots in sight yet.
  function nearest(x, y, reach, rect, world) {
    const units = world.f.units;
    let best = reach*reach, plot = null;
    const stride = Math.max(1, Math.ceil(units.length / 256));
    for (let j = 0; j < units.length; j += stride) {
      p.fromArray(units[j].p);
      if (!clearView(p)) continue;
      p.project(camera);
      if (Math.abs(p.z) > 1) continue;
      const d = ((.5 + .5*p.x)*rect.width - x)**2 + ((.5 - .5*p.y)*rect.height - y)**2;
      if (d < best) { best = d; plot = units[j].p; }
    }
    return plot;
  }

  function step(t, from, centre, rect, world) {
    const cx = centre.x - rect.left, cy = centre.y - rect.top;
    const x0 = from.x0 - rect.left, y0 = from.y0 - rect.top;
    const span = Math.min(centre.w, centre.h), width = Math.min(centre.w * .39, span * (world.globe ? .36 : .48));
    const size = Math.min(1, rect.width/700 + .18, Math.max(.67, span/450));
    let count = 0;
    for (const piece of pieces) {
      const age = (t - piece.start) / piece.flight;
      if (age < 0) break;
      if (age >= 1) {
        // Several bars can hit on one frame. Share the impact sparks.
        if (piece.plot && t >= nextSpark && (piece.kind === "gold" || piece.kind === "bag")) {
          land(p.fromArray(piece.plot));
          nextSpark = t + .012;
        }
        piece.plot = null;
        continue;
      }
      const u = age * (1 + .44*(1-age)); // quick off the balance, slowing on approach
      let x = cx + piece.dx*width, y = cy + piece.dy*span*(world.globe ? .3 : .215);
      if (u > .62) {
        if (piece.plot === undefined) piece.plot = nearest(x, y, span*.17, rect, world);
        if (piece.plot) {
          p.fromArray(piece.plot).project(camera);
          const lock = T.MathUtils.smoothstep(u, .62, .98);
          x += ((.5 + .5*p.x)*rect.width - x)*lock;
          y += ((.5 - .5*p.y)*rect.height - y)*lock;
        }
      }

      // Leave the balance horizontally above the shop. On a phone the
      // money is below the world, so fan upwards from the bottom instead.
      // Spread the heavier showers into wider arcs around the globe.
      const arc = 4*u*(1-u), lane = piece.lane - .5;
      if (y0 > cy) {
        x = x0 + (x-x0)*u + (.04 + lane*(.52 + .18*rush))*span*arc;
        y = y0 + (y-y0)*u - span*(.14 + piece.spin*.16)*arc;
      } else {
        x = x0 + (x-x0)*u + (.06 + piece.spin*(.22 + .32*rush))*span*arc;
        y = y0 + (y-y0)*u*u + (.08 + .14*rush + lane*(.44 + .38*rush))*span*arc*u;
      }
      const gold = piece.kind === "gold", bill = piece.kind === "bill";
      const scale = size * (gold ? 54 : bill ? 42 : 48) * (.83 + piece.spin*.28 - .24*rush) * Math.min(1, .22+age*5, (1-age)*3.3);
      const turn = (piece.spin + age) % 1;
      const tilt = (bill ? .62 : .32) * Math.sin(2*Math.PI*turn);
      quad(count++, x, rect.height - y, scale, tilt, Math.floor(turn*20), rows[piece.kind]);
    }
    mesh.visible = count > 0;
    geo.setDrawRange(0, count*6);
    if (count) pos.needsUpdate = uv.needsUpdate = true;
  }
  return { mesh, start, step };
}
