import * as THREE from "../../vendor/three.module.min.js";
import { loadMeshes, loadVoxel } from "../../js/scanner.js";
import { lightPrints, printMaterial, preparePrint } from "../../js/miniatures.js";
import { fitTurntable } from "../../js/print-preview.js";
import { drawModelIcon } from "../../js/model-icon.js";
import { makePlinth } from "./plinth.js";
import { makePrintSurface } from "../../js/print-surface.js";
import { makeParticles } from "../../js/finish-particles.js";
import { makeRollEffects } from "../../js/roll-effects.js";

const $ = id => document.getElementById(id);
const canvas = $("live"), select = $("art"), belt = $("conveyor");
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
renderer.setClearColor(0,0);
renderer.autoClear = false;
const {min, max, sin} = Math, clamp = THREE.MathUtils.clamp;
const mods = new Map(MODS.map(mod => [mod.id,mod]));
const defaults = ["mix_diary_mammoth","vault","secret","mix_bonsai_game"];
const pairings = ["burnt","gold","soggy","haunted"];
const modes = [...document.querySelectorAll("[data-level]")];
const params = new URLSearchParams(location.search);
let paired = params.has("pairs"), paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
const picks = paired ? [] : [...new Set((params.get("mods") || "").split(","))].filter(id=>mods.has(id)).slice(0,2);
const views = ["current","surface","full"];
let level = views.includes(params.get("view")) ? views.indexOf(params.get("view")) : 2;
belt.hidden = !params.has("belt");
let seconds = .7, lastFrame, frameID, dragging, layoutDirty = true, beltWidth;
const scenes = defaults.map(makeScene);
const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,20);
camera.position.z = 6;

function makeScene(art, index) {
  const finish = Recipes.profile(art).finish;
  const cell = document.createElement("figure");
  cell.style.setProperty("--light",finish.color);
  cell.style.setProperty("--wash",finish.color+"24");
  cell.innerHTML = '<div class="viewport" tabindex="0" role="img"></div>' +
    '<figcaption><div class="name"></div>' +
    '<div class="finish">'+finish.name+'<span>+'+finish.points+'%</span></div>' +
    '<div class="picks"></div></figcaption>';
  $("lineup").append(cell);
  const scene = new THREE.Scene(), pivot = new THREE.Group();
  lightPrints(scene);
  const plinth = makePlinth(finish.color);
  scene.add(pivot,plinth);
  const view = cell.querySelector(".viewport");
  const item = {scene,pivot,plinth,index,art,finish,cell,view,turn:0,tilt:0};
  view.addEventListener("pointerdown",event => {
    if (event.button !== 0) return;
    view.setPointerCapture(event.pointerId);
    dragging = {x:event.clientX, y:event.clientY, id:event.pointerId, item};
  });
  view.addEventListener("pointermove",event => {
    if (dragging?.id !== event.pointerId || dragging.item !== item) return;
    const rate = 6 / view.clientWidth;
    item.turn += (event.clientX - dragging.x)*rate;
    item.tilt = clamp(item.tilt + (event.clientY - dragging.y)*rate,-1.25,1.15);
    dragging.x = event.clientX;
    dragging.y = event.clientY;
    draw();
  });
  view.addEventListener("lostpointercapture",() => dragging = null);
  view.addEventListener("keydown",e => {
    if (e.key === "ArrowRight") item.turn += .28;
    else if (e.key === "ArrowLeft") item.turn -= .28;
    else if (e.key === "Home") item.turn = item.tilt = 0;
    else return;
    e.preventDefault();
    draw();
  });
  return item;
}

// Share the game's print loader, surfaces and modifiers without a game save.
const packs = new Map();
async function geometry(art) {
  const {edition,pack} = PRINT_BY_ART.get(art);
  const file = edition ? edition+".glb" : (pack || "discoveries")+".glb.gz";
  if (!packs.has(file)) {
    const url = "assets/editions/" + file;
    const request = edition ? loadVoxel(url).then(g=>new Map([[art,g]])) : loadMeshes(url);
    packs.set(file,request.catch(e=>{ packs.delete(file); throw e; }));
  }
  const model = (await packs.get(file)).get(art);
  if (!model) throw Error("Missing 3D print for " + art);
  return model;
}
function makeSlot(art, raw, finish, ids) {
  const slot = {
    item:{mods:ids,finish}, w:{subject:art,copy:0,raw:{width:192}},
    m:new THREE.Group(),paint:printMaterial()
  };
  preparePrint(slot,new Map([[art,raw]]),null,8245);
  slot.m.rotation.z = slot.flipped ? Math.PI : 0;
  return slot;
}
function dress(entry) {
  const {cell, art, raw, finish, pivot, index} = entry;
  const ids = paired ? [pairings[index]] : picks.slice();
  const name = PRINT_BY_ART.get(art).name;
  entry.view.setAttribute("aria-label",name+", "+finish.name+" finish. Drag or use arrow keys to turn.");
  cell.querySelector(".name").textContent = name;
  const tags = cell.querySelector(".picks");
  tags.replaceChildren();
  for (const id of ids) {
    const mod = mods.get(id), tag = document.createElement("span");
    tag.textContent = mod.name + " ×" + mod.x;
    tag.classList.toggle("bad",mod.x<1);
    tags.append(tag);
  }
  if (entry.slot) {
    entry.rolls?.dispose();
    entry.particles.dispose();
    entry.slot.m.removeFromParent();
    entry.slot.ink?.dispose();
    entry.slot.paint.dispose();
    // Release the GPU buffers of the previously displayed variant. Raw
    // GLBs stay cached so switching back doesn't fetch another pack.
    if (entry.slot.w.subject !== art) entry.slot.m.children[0].geometry.dispose();
  }
  const slot = entry.slot = makeSlot(art,raw,finish.id,ids);
  const fit = fitTurntable(slot.m);
  pivot.scale.setScalar(min(1.025,fit*(ids.length ? .57 : .60)));
  pivot.add(slot.m);
  const match = ids.includes(pairings[index]);
  entry.surface = makePrintSurface(slot.paint);
  entry.surface.set(finish.id,ids);
  entry.particles = makeParticles(slot.m.children[0],finish.id,match);
  entry.scene.add(entry.particles.mesh);
  entry.rolls = null;
  setLayer(entry);
}
function setLayer(entry) {
  if (!entry.slot) return;
  entry.particles.mesh.visible = level === 2;
  if (level === 2 && !entry.rolls) {
    entry.rolls = makeRollEffects(entry.slot);
    entry.slot.m.add(entry.rolls.group);
  } else if (level !== 2 && entry.rolls) {
    entry.rolls.dispose();
    entry.rolls = null;
  }
}
function updateControls() {
  $("belt").setAttribute("aria-pressed",!belt.hidden);
  $("belt").textContent = belt.hidden ? "Show belt" : "Hide belt";
  $("clear").disabled = !paired && picks.length === 0;
  $("pairs").setAttribute("aria-pressed",paired);
  $("selection").textContent = paired ? "Each finish has a different roll." :
    picks.length ? picks.map(id=>mods.get(id).name).join(" + ") + "  ·  ×" +
      +picks.reduce((n,id)=>n*mods.get(id).x,1).toFixed(3) + " print value" :
      "Pick up to two to try on all four models.";
  for (const button of $("mods").children) {
    button.setAttribute("aria-pressed",picks.includes(button.dataset.mod));
  }
  for (const button of modes) button.setAttribute("aria-pressed",+button.dataset.level === level);
  const label = paused ? "Play animation" : "Pause animation";
  $("play").title = label;
  $("play").setAttribute("aria-label",label);
  $("play").querySelector("path").setAttribute("d",paused?"M5 3v14l12-7z":"M4 3h4v14H4zm8 0h4v14h-4z");
  const query = new URLSearchParams();
  if (select.value) query.set("model",select.value);
  if (level !== 2) query.set("view",views[level]);
  if (paired) query.set("pairs","1");
  if (picks.length) query.set("mods",picks.join(","));
  if (!belt.hidden) query.set("belt","1");
  const search = query.size ? "?" + query : "";
  if (location.protocol !== "file:" && location.search !== search) history.replaceState(null,"",location.pathname+search);
}
function refresh() {
  updateControls();
  for (const entry of scenes) if (entry.raw) dress(entry);
  layoutDirty = true;
  draw();
}

// Render the actual ornament meshes on the buttons, including the
// ornaments with no illustrated equivalent in the 2D sticker set.
function makeButtons(raw) {
  const scene = new THREE.Scene();
  lightPrints(scene);
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.01,10);
  const paint = new THREE.MeshLambertMaterial({vertexColors:true});
  paint.color.setScalar(1.35);
  const mesh = new THREE.Mesh(undefined,paint);
  mesh.rotation.set(.18,-.32,0);
  scene.add(mesh);
  for (const mod of MODS) {
    const button = document.createElement("button");
    button.className = "mod" + (mod.x < 1 ? " loss" : "");
    button.dataset.mod = mod.id;
    button.innerHTML = '<canvas aria-hidden="true"></canvas><div><b>'+mod.name+'</b><small>×'+mod.x+'</small></div>';
    const slot = makeSlot(defaults[0],raw,null,[mod.id]);
    mesh.geometry = slot.ornaments[0].geometry;
    const bounds = new THREE.Box3().setFromObject(mesh,true);
    const size = bounds.getSize(new THREE.Vector3());
    bounds.getCenter(camera.position);
    camera.position.z += 5;
    camera.zoom = 1.83 / max(size.x,size.y);
    camera.updateProjectionMatrix();
    drawModelIcon(renderer,button.firstChild,scene,camera);
    slot.ink?.dispose();
    slot.paint.dispose();
    button.addEventListener("click",() => {
      paired = false;
      if (picks.includes(mod.id)) picks.splice(picks.indexOf(mod.id),1);
      else {
        if (picks.length === 2) picks.shift();
        picks.push(mod.id);
      }
      refresh();
    });
    $("mods").append(button);
  }
  paint.dispose();
}
let generation = 0;
async function showModels() {
  const version = ++generation;
  const arts = defaults.map(art=>select.value || art);
  $("status").hidden = false;
  $("status").textContent = "Loading models…";
  try {
    const models = await Promise.all(arts.map(geometry));
    if (version !== generation) return;
    if (!$("mods").childElementCount) makeButtons(models[0]);
    scenes.forEach((entry,i) => {entry.art=arts[i]; entry.raw=models[i];});
    refresh();
    $("status").hidden = true;
  } catch (e) {
    if (version !== generation) return;
    console.error(e);
    $("status").textContent = "Couldn’t load that print. Choose another model.";
  }
}
function layout() {
  const rect = canvas.getBoundingClientRect();
  const dpr = min(devicePixelRatio,2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(rect.width,rect.height,false);
  beltWidth = rect.width;
  for (const entry of scenes) {
    const r = entry.view.getBoundingClientRect();
    entry.frame = {x:r.left-rect.left,y:rect.bottom-r.bottom,w:r.width,h:r.height};
  }
  layoutDirty = false;
}
// Compare the same effects at the belt's 34 px print size and base
// travel speed. Repeat the four samples without duplicating their meshes.
function drawBelt() {
  const travel = seconds * 220;
  belt.style.setProperty("--travel",travel+"px");
  camera.left = camera.bottom = -1;
  camera.top = camera.right = 1;
  camera.updateProjectionMatrix();
  renderer.setScissorTest(true);
  renderer.setScissor(0,0,beltWidth,76);
  for (const {scene,plinth,pivot,index,particles} of scenes) {
    const start = (travel+index*96+34) % 384 - 34;
    plinth.visible = false;
    const scale = pivot.scale.x;
    pivot.scale.setScalar(1);
    pivot.rotation.set(.22,.04+.32*sin(3.2*seconds+index),.03*sin(7*seconds+index));
    pivot.position.y = 0;
    if (level === 2) particles.update(seconds);
    for (let x=start; x<beltWidth+34; x+=384) {
      renderer.setViewport(x-34,1+Math.abs(sin(seconds*9+index))*1.2,68,68);
      renderer.render(scene,camera);
    }
    plinth.visible = true;
    pivot.scale.setScalar(scale);
  }
  renderer.setScissorTest(false);
}
function draw() {
  if (!scenes[0].slot) return;
  if (layoutDirty) layout();
  renderer.clear();
  for (const entry of scenes) {
    const {index,frame:{x,y,w,h},pivot,scene} = entry;
    const t = seconds;
    pivot.rotation.set(.22 + entry.tilt, -.35 + .28*sin(.92*t) + entry.turn,0);
    pivot.position.y = .015 + .021*sin(2.5*t+.94*index);
    entry.surface.update(t,level !== 0);
    if (level === 2) {
      entry.rolls.update(t);
      entry.particles.update(t);
    }
    const unit = .87 / min(w,h);
    camera.left = -w*unit; camera.right = w*unit;
    camera.top = h*unit-.065; camera.bottom = -h*unit-.065;
    camera.updateProjectionMatrix();
    renderer.setViewport(x,y,w,h);
    renderer.render(scene,camera);
  }
  if (!belt.hidden) drawBelt();
}
function tick(now) {
  if (!paused) {
    seconds += lastFrame === undefined ? 0 : min(.1,(now-lastFrame)/1000);
    draw();
    lastFrame = now;
    frameID = requestAnimationFrame(tick);
  }
}
$("play").onclick = () => {
  paused = !paused;
  updateControls();
  if (paused) cancelAnimationFrame(frameID);
  else { lastFrame = undefined; frameID = requestAnimationFrame(tick); }
};
$("belt").onclick = () => {
  belt.hidden = !belt.hidden;
  updateControls();
  layoutDirty = true;
  draw();
};
$("reset").onclick = () => {
  for (const entry of scenes) entry.turn = entry.tilt = 0;
  draw();
};
$("pairs").onclick = () => {
  paired = !paired;
  picks.length = 0;
  refresh();
};
$("clear").onclick = () => {
  paired = false;
  picks.length = 0;
  refresh();
};
for (const button of modes) button.onclick = () => {
  level = +button.dataset.level;
  for (const entry of scenes) setLayer(entry);
  updateControls();
  draw();
};
select.add(new Option("Signature combos",""));
const group = document.createElement("optgroup");
group.label = "Compare on one model";
for (const {art,name} of [...PRINT_BY_ART.values()].sort((a,b)=>a.name.localeCompare(b.name))) {
  group.append(new Option(name,art));
}
select.append(group);
if (PRINT_BY_ART.has(params.get("model"))) select.value = params.get("model");
select.onchange = showModels;
const resize = new ResizeObserver(()=>{ layoutDirty = true; draw(); });
resize.observe(canvas);
for (const entry of scenes) resize.observe(entry.view);
document.fonts.ready.then(()=>{layoutDirty = true; draw();});
updateControls();
showModels();
if (!paused) frameID = requestAnimationFrame(tick);
