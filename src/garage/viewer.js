// A separate scene per car, using the workshop's lighting, orbit gestures and on-demand frame loop.
import * as THREE from 'three';
import {createStage} from '../stage/stage.js';
import {createCameraRig} from '../stage/camera.js';
import {createRegistry, LAYER} from '../car/registry.js';
import {accent, lookMaterial} from '../car/materials.js';
import {createStore} from '../state.js';
import {buildBody as mini} from './mini.js';
import {buildBody as porsche} from './porsche.js';
import {buildGear} from './running-gear.js';

const SKIN = new Set(['body', 'bonnet', 'glass', 'doors', 'boot', 'lamps', 'grille']);
const CORNERS = new Set(['wheels', 'brakes', 'suspension']);
// End-on views need space for the near bumper and the tyres, which project beyond the body's centre plane.
const VIEWS = {hero: [43, 13, 0.98], side: [90, 2, 0.88], front: [0, 2, 0.74], rear: [180, 2, 0.74], top: [90, 89, 0.88], under: [90, -88, 0.88]};

// Travel in metres, in car space. Repeated instances on opposite sides move away from one another.
function displacement(id, centre, engineEnd) {
  const side = Math.abs(centre.z) > 0.08 ? Math.sign(centre.z) : 0;
  const end = Math.sign(centre.x);
  const travel = {
    body: [0, 0.73, 0], glass: [0, 1.24, 0], interior: [0, 0.14, 0],
    bonnet: [0.68, 1.24, 0], boot: [-0.68, 1.24, 0], doors: [0, 0.54, side * 1.03],
    lamps: [0.78 * end, 0.38, side * 0.18], grille: [0.86, 0.08, 0],
    wheels: [0, 0, side * 1.04], brakes: [0, 0, side * 0.66],
    suspension: [0, 0.06, side * 0.32], steering: [0.12, 0.19, 0],
    engine: [0.28 * engineEnd, 0.19, 0], intake: [0.28 * engineEnd, 0.55, 0],
    belt: [0.46 * engineEnd, 0.19, side * 0.29], gearbox: [-0.18 * engineEnd, 0.08, 0],
    cooling: [0.48, 0.05, side * 0.16], battery: [0.22 * end, 0.38, side * 0.4],
    shaft: [0, -0.15, 0], exhaust: [-0.32, -0.32, 0], fuel: [-0.18, 0.15, 0],
  };
  return new THREE.Vector3(...(travel[id] ?? [0, 0, 0]));
}

export function createViewer(canvas, spec, onPick) {
  const stage = createStage(canvas, {tier: 'low'});
  const registry = createRegistry();
  stage.scene.add(registry.root);
  const engineEnd = spec.id === '996' ? -1 : 1;
  const build = spec.id === '996' ? porsche : mini;
  build(spec, registry.add);
  buildGear(spec, registry.add);

  const pieces = registry.all().flatMap((part) => part.instances.map((inst) => {
    const box = registry.restBox(inst);
    const centre = box.getCenter(new THREE.Vector3());
    const travel = displacement(part.id, centre, engineEnd);
    return {id: part.id, inst, box, centre, travel};
  }));
  const byMesh = new Map();
  for (const piece of pieces) for (const mesh of piece.inst.meshes) byMesh.set(mesh, piece);

  // A local store keeps camera gestures independent of the saved XK8 workshop.
  const store = createStore({view: null, explode: 0});
  const rig = createCameraRig({stage, registry, store, dims: {...spec, trackF: spec.track, trackR: spec.rearTrack ?? spec.track}});
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = null, picked = null, cut = false, amount = 0, target = 0;

  // One selection colour, with enough variation to separate a tyre from its rim or hoses from cast metal.
  const shades = [0.34, 0.65, 1].map((k) => {
    const mat = accent().clone();
    mat.color.multiplyScalar(k);
    mat.emissiveIntensity *= k;
    return mat;
  });
  function highlight(base) {
    if (!base.color) return accent();
    const {r, g, b} = base.color;
    const value = Math.max(r, g, b);
    return shades[value < 0.055 ? 0 : value < 0.3 ? 1 : 2];
  }

  function paint() {
    const internal = selected && !SKIN.has(selected) && selected !== 'wheels';
    for (const {id, inst} of pieces) {
      const hot = id === selected;
      const skin = SKIN.has(id);
      const thin = (skin && cut) || (!hot && internal);
      const tint = thin && lookMaterial(hot ? 'accentGhost' : cut && skin ? 'xray' : 'ghost');
      for (const mesh of inst.meshes) {
        mesh.material = tint || (hot ? highlight(mesh.userData.base) : mesh.userData.base);
        mesh.layers.set(thin ? LAYER.GHOST : mesh.userData.layer);
      }
    }
    stage.markShadows();
    stage.invalidate();
  }

  // Frame the selected corner, not the box around all four wheels. A tap remembers which one.
  function focus() {
    const part = pieces.filter((p) => p.id === selected);
    const near = picked?.id === selected ? picked.inst : registry.nearest(selected, stage.camera.position);
    const ref = part.find((p) => p.inst === near).centre;
    const box = new THREE.Box3();
    for (const p of part) {
      if ((CORNERS.has(selected) || selected === 'doors' || selected === 'lamps') && p.centre.z * ref.z < 0) continue;
      if (selected === 'lamps' && p.centre.x * ref.x < 0) continue;
      box.union(p.box.clone().translate(p.travel.clone().multiplyScalar(target)));
    }
    if (CORNERS.has(selected)) {
      // The running gear batches both axles on a side into one draw group.
      const axle = (picked?.end ?? (stage.camera.position.x < 0 ? -1 : 1)) * spec.wheelbase / 2;
      const span = selected === 'suspension' ? 0.4 : selected === 'brakes' ? 0.2 : spec.radius;
      box.min.x = axle - span;
      box.max.x = axle + span;
    }
    const c = box.getCenter(new THREE.Vector3());
    const side = Math.abs(c.z) > 0.08 ? Math.sign(c.z) : Math.sign(stage.camera.position.z) || 1;
    const end = selected === 'engine' || selected === 'intake' ? engineEnd : Math.sign(c.x);
    let az = (90 - 38 * end) * side, el = 31;
    if (CORNERS.has(selected) || selected === 'doors') { az = (90 - 12 * end) * side; el = 12; }
    if (selected === 'floor' || selected === 'exhaust' || selected === 'shaft') { az = 102; el = -57; }
    if (selected === 'body' || selected === 'glass') { az = 43; el = 18; }
    if (selected === 'interior') { az = 114 * side; el = 37; }
    // Leave enough context around a small component to keep its mounting point recognisable.
    box.expandByScalar(0.07);
    return {az, el, fill: 0.74, box: [box.min.toArray(), box.max.toArray()]};
  }

  function frame(name, seconds = 0.55) {
    const box = new THREE.Box3();
    for (const p of pieces) box.union(p.box.clone().translate(p.travel.clone().multiplyScalar(target)));
    for (const [key, [az, el, fill]] of Object.entries(VIEWS)) {
      const open = key === 'hero' ? target : 0;
      rig.addView(key, {az: az + open * 18, el: el + open * 7, fill,
        box: [box.min.toArray(), box.max.toArray()]});
    }
    if (name === 'focus') rig.addView(name, focus());
    store.set({view: name});
    rig.setView(name, {seconds});
  }

  function select(id) {
    selected = registry.has(id) ? id : null;
    if (picked?.id !== selected) picked = null;
    paint();
    frame(selected ? 'focus' : 'hero');
  }

  stage.onFrame((dt) => {
    if (target !== amount) {
      amount = reduced.matches || Math.abs(target - amount) < 0.001 ? target : THREE.MathUtils.damp(amount, target, 14, dt);
      for (const {inst, travel} of pieces) {
        inst.rig.position.copy(travel).multiplyScalar(amount).toArray(inst.cur);
      }
      stage.markShadows();
    }
    return rig.update(dt) || target !== amount;
  });
  frame('hero', 0);

  // Raycast only on a deliberate tap. Neither a drag returning to its origin nor the last finger of a pinch is a tap.
  const ray = new THREE.Raycaster(), meshes = [...byMesh.keys()];
  ray.layers.enable(LAYER.GLASS);
  function pick(x, y) {
    ray.setFromCamera({x, y}, stage.camera);
    const hit = ray.intersectObjects(meshes, false)[0];
    picked = hit ? {...byMesh.get(hit.object), end: hit.point.x < 0 ? -1 : 1} : null;
    onPick(picked?.id ?? null);
  }
  canvas.style.touchAction = 'none';
  canvas.tabIndex = 0;
  let tap = null;
  canvas.addEventListener('pointerdown', (e) => {
    tap = e.isPrimary && e.button === 0 ? e : null;
  });
  const moved = (e) => !tap || tap.pointerId !== e.pointerId ||
    Math.hypot(e.clientX - tap.clientX, e.clientY - tap.clientY) > (tap.pointerType === 'touch' ? 8 : 4);
  canvas.addEventListener('pointermove', (e) => { if (moved(e)) tap = null; });
  canvas.addEventListener('pointercancel', () => { tap = null; });
  canvas.addEventListener('pointerup', (e) => {
    const valid = !moved(e) && e.timeStamp - tap.timeStamp < 500;
    tap = null;
    if (!valid) return;
    const rect = canvas.getBoundingClientRect();
    pick(2 * (e.clientX - rect.left) / rect.width - 1, 1 - 2 * (e.clientY - rect.top) / rect.height);
  });
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') onPick(null);
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(0, 0); }
  });

  return {
    select,
    view(name) { if (Object.hasOwn(VIEWS, name) || (name === 'focus' && selected)) frame(name); },
    explode(value) {
      const next = THREE.MathUtils.clamp(Number(value) || 0, 0, 1);
      if (target === next) return;
      target = next;
      frame(store.get().view ?? (selected ? 'focus' : 'hero'), 0.24);
    },
    cutaway(on) { cut = on; paint(); },
    setDark: stage.setDark,
    resize: stage.resize,
  };
}
