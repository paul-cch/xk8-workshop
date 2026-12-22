// A separate scene per car, using the workshop's lighting, orbit gestures and on-demand frame loop.
import * as THREE from 'three';
import {createStage} from '../stage/stage.js';
import {createCameraRig} from '../stage/camera.js';
import {createRegistry, LAYER} from '../car/registry.js';
import {accent, lookMaterial} from '../car/materials.js';
import {createStore} from '../state.js';
import {createEngineSound} from '../ui/sound.js';
import {buildBody as mini} from './mini.js';
import {buildBody as porsche} from './porsche.js';
import {axleBase} from './axles.js';
import {bodyInternals} from './body-detail.js';
import {timingCutaway} from './timing-detail.js';
import {engineCutaway} from './engine-labels.js';
import {parentPart} from './catalogue.js';
import {buildEngine} from './c5-engine.js';
import {buildChassis} from './c5-chassis.js';
import {buildElectrics} from './c5-electrics.js';
import {buildGear} from './running-gear.js';

// Only the covers fade in the motorcycle cutaway. The bare chassis remains an orientation cue.
const bikeCovers = new Set(['c5-tank', 'c5-tank-badge', 'c5-knee-pad', 'c5-seat', 'c5-tool-lid', 'c5-battery-cover', 'c5-air-lid',
  'c5-battery-lock', 'c5-tool-lock', 'c5-utility-lock', 'c5-tool-box', 'c5-air-box',
  'c5-engine-cover', 'c5-primary-cover', 'c5-primary-seal', 'c5-engine-seal', 'c5-liner', 'c5-inlet-cover', 'c5-exhaust-cover',
  'c5-engine', 'c5-head', 'c5-barrel', 'c5-gearbox', 'c5-chain-guard', 'c5-rear-drum', 'c5-fork-shroud',
  'c5-fork-slider', 'c5-front-tyre', 'c5-rear-tyre', 'c5-utility-lid', 'c5-nacelle', 'c5-headlight-lens']);
const bikeDrive = new Set(['c5-gearbox', 'c5-chain', 'c5-front-wheel', 'c5-rear-wheel', 'c5-front-disc', 'c5-rear-drum']);
const engineCastings = new Set(['c5-engine', 'c5-head', 'c5-barrel', 'c5-liner', 'c5-head-gasket',
  'c5-barrel-gasket', 'c5-inlet-cover', 'c5-exhaust-cover']);
const bikeViews = {
  motor: [68, 10, ['c5-engine', 'c5-head', 'c5-barrel', 'c5-gearbox']],
  primary: [-86, 4, ['c5-primary-chain', 'c5-clutch', 'c5-primary-cover']],
  final: [87, 8, ['c5-chain', 'c5-rear-sprocket']],
  fork: [39, 7, ['c5-fork', 'c5-front-tyre']],
  swingarm: [115, 8, ['c5-swingarm', 'c5-rear-tyre', 'c5-rear-shock']],
};
const chainParts = new Set(['c5-primary-sprocket', 'c5-primary-chain', 'c5-chain-tensioner', 'c5-clutch',
  'c5-chain', 'c5-sprocket', 'c5-rear-sprocket', 'c5-mainshaft', 'c5-layshaft',
  'c5-sleeve-gear', 'c5-first-gear', 'c5-second-gear', 'c5-third-gear', 'c5-fourth-gear', 'c5-high-gear']);
const valvePart = /^c5-(?:pinion|cam-|decompressor|valve-|rocker-bearing|(?:inlet|exhaust)-(?:cam|tappet|pushrod|rocker|valve))/;
function buildBike(spec, add) {
  const engine = buildEngine(spec, add);
  const chassis = buildChassis(spec, add);
  buildElectrics(spec, add);
  return (...inputs) => { engine(...inputs); chassis(...inputs); };
}

const SKIN = new Set(['body', 'bonnet', 'glass', 'doors', 'boot', 'lamps', 'grille']);
const CORNERS = new Set(['tyre-valve', 'bearing-seal', 'disc-screw', 'pad-backing', 'brake-piston', 'bleed-screw',
  'caliper-bolt', 'speed-sensor', 'ball-boot', 'damper-rod', 'damper-boot', 'spring-seat', 'bump-stop', 'strut-nut',
  'wheels', 'tyre', 'wheel-bolt', 'centre-cap', 'hub', 'bearing', 'brakes', 'brake-shield',
  'brake-pad', 'brake-hose', 'caliper', 'suspension', 'damper', 'spring', 'strut-top', 'control-arm', 'arm-bush',
  'ball-joint', 'drop-link', 'wheel-arch']);
const PAIRED = new Set(['window-regulator', 'window-motor', 'waist-seal', 'door-glass', 'quarter-glass', 'sill-cover',
  'number-plate', 'front-bracket', 'rear-bracket', 'door-speaker', 'door-pocket', 'seat-belt', 'belt-reel', 'mirror-glass']);
const UNDER = new Set(['gearbox-fill', 'gearbox-drain', 'obd-socket', 'sump-seal', 'sump-bolt', 'oil-strainer', 'subframe', 'subframe-bolt', 'arb-bush', 'arb-clamp', 'brake-line', 'floor', 'oil-plug', 'oil-pump', 'sump', 'exhaust', 'shaft', 'gearbox', 'control-arm', 'steering-pump']);
const MOVING = new Set([...engineCutaway, ...timingCutaway, 'piston', 'crankshaft', 'connecting-rod', 'camshaft', 'valve']);
const TRANSMISSION = new Set(['gearbox', 'shaft', 'wheels', 'engine', 'belt']);
const CHASSIS = new Set(['tie-end', 'rack-boot', 'subframe', 'arb-bush', 'arb-clamp', 'steering', 'tie-rod', 'column', 'handwheel', 'anti-roll-bar']);
const ACTIVE = new Set(['spring', 'tie-rod', 'handwheel']);
const REFERENCE = new Set(['engine', 'gearbox', 'wheels', 'tyre', 'brakes', 'hub', 'suspension', 'damper',
  'fuel', 'intake', 'radiator', 'floor', 'interior', 'seats', 'body', 'doors', 'bonnet', 'boot', 'glass']);
const exterior = (id) => SKIN.has(parentPart(id)) && id !== 'washer' && !bodyInternals.has(id);
// End-on views need space for the near bumper and the tyres, which project beyond the body's centre plane.
const VIEWS = {hero: [43, 13, 0.98], side: [90, 2, 0.88], front: [0, 2, 0.74], rear: [180, 2, 0.74], top: [90, 89, 0.88], under: [90, -88, 0.88]};

// Travel in metres, in car space. Repeated instances on opposite sides move away from one another.
function displacement(id, centre, engineEnd) {
  id = axleBase(id);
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
  // Dismantled views spread service items independently of their parent castings.
  const separate = {
    'oil-filter-seal': [.33 * engineEnd, engineEnd * .19, side * .39],
    'oil-strainer': [.22 * engineEnd, .019, 0], 'sump-bolt': [.22 * engineEnd, -.12, 0],
    'sump-seal': [.22 * engineEnd, .042, 0],
    'compression-ring': [.28 * engineEnd, .287, 0], 'oil-control-ring': [.28 * engineEnd, .251, 0],
    'gudgeon-pin': [.28 * engineEnd, .19, side * .08],
    'valve-spring': [.28 * engineEnd, .274, 0], 'valve-retainer': [.28 * engineEnd, .303, 0],
    'brake-piston': [0, .26, side * .72], 'pad-backing': [0, .14, side * .84],
    'bleed-screw': [0, .43, side * .69], 'caliper-bolt': [0, .30, side * .62],
    'strut-nut': [0, .405, side * .24], 'damper-boot': [0, .17, side * .265],
    'seat-belt': [0, .37, side * .25], 'belt-guide': [0, .43, side * .25],
    'headlight-bulb': [.59, .38, side * .18], 'headlight-cover': [.5, .38, side * .18],
    'washer-pump': [.48, .07, side * .16], 'door-seal': [0, .54, side * .65],
    'window-motor': [0, .51, side * .78], 'window-regulator': [0, .54, side * .85],
    'front-bumper': [.74, 0, 0], 'rear-bumper': [-.74, 0, 0],
    'front-valance': [.83, -.10, 0], 'rear-valance': [-.83, -.10, 0],
    'front-bracket': [.49, 0, 0], 'rear-bracket': [-.49, 0, 0],
    'number-plate': [end * 1.05, 0, 0], 'plate-light': [-.97, .04, 0],
    'sill-cover': [0, -.06, side * 1.05], 'fuel-flap': [0, .06, side * .72],
    'repeater-lamp': [0, .06, side * .78], 'door-handle': [0, .43, side * 1.19],
    'door-glass': [0, .76, side * .94], 'quarter-glass': [0, .70, side * .81],
    'waist-seal': [0, .57, side * .90], 'rear-view': [0, -.18, 0],
    windscreen: [.50, 1.13, 0], 'screen-seal': [.40, 1.02, 0],
    'rear-window': [-.50, 1.13, 0], 'rear-window-seal': [-.40, 1.02, 0],
    'rear-demister': [-.35, .94, 0], 'washer-jet': [.30, 1.39, 0],
    tyre: [0, 0, side * 1.28], 'centre-cap': [0, 0, side * 1.46], 'wheel-bolt': [0, 0, side * 1.41],
    caliper: [0, .32, side * .69], 'brake-pad': [0, .14, side * .81], hub: [0, 0, side * .48],
    spring: [0, .24, side * .26], 'strut-top': [0, .36, side * .24], 'control-arm': [0, -.095, side * .31],
    'brake-fluid': [.28, .48, 0], 'master-cylinder': [.28, .27, 0], servo: [.15, .15, 0],
    'oil-housing': [.33 * engineEnd, engineEnd * .11, side * .39], 'oil-filter': [.33 * engineEnd, engineEnd * .28, side * .39],
    'oil-plug': [.22 * engineEnd, -.13, 0], sump: [.22 * engineEnd, -.05, 0],
    'air-filter': [.28 * engineEnd, .72, 0], 'air-lid': [.28 * engineEnd, .84, 0],
    'coolant-tank': [0, .47, side * .21], 'coolant-cap': [0, .59, side * .21],
    'fuel-rail': [.28 * engineEnd, .45, 0], injector: [.28 * engineEnd, .38, 0],
    'fuel-filter': [0, .25, side * .16], 'fuel-pump': [0, .38, 0],
    'battery-clamp': [.19, .11, side * .21], terminals: [.22 * end, .52, side * .4],
    'gear-lever': [0, .48, 0], instrument: [.16, .45, 0], seats: [0, .41, side * .13],
  };
  const lift = {'connecting-rod': .056, piston: .118, valve: .216, camshaft: .302,
    head: .22, 'valve-cover': .39, 'spark-plug': .52, coil: .64, 'ignition-wiring': .72};
  if (lift[id]) return new THREE.Vector3(.28 * engineEnd, .19 + (engineEnd > 0 ? lift[id] : 0), engineEnd < 0 ? side * lift[id] : 0);
  return new THREE.Vector3(...(separate[id] ?? travel[parentPart(id)] ?? [0, 0, 0]));
}

// Build and style the same geometry in the browser and in the offline lift checks.
export function createWorkshopModel(spec) {
  const registry = createRegistry();
  const engineEnd = spec.id === '996' ? -1 : 1;
  const build = spec.id === '996' ? porsche : mini;
  const bike = spec.id === 'c5';
  if (!bike) build(spec, registry.add);
  const pose = bike ? buildBike(spec, registry.add) : buildGear(spec, registry.add);

  const pieces = registry.all().flatMap((part) => part.instances.map((inst) => {
    const box = registry.restBox(inst);
    const centre = box.getCenter(new THREE.Vector3());
    const id = part.id;
    const travel = bike ? new THREE.Vector3(...spec.parts[id].travel) : displacement(id, centre, engineEnd);
    if (bike && part.instances.length > 1 && Math.abs(centre.z) > .01) travel.z = Math.abs(travel.z) * Math.sign(centre.z);
    const drop = UNDER.has(axleBase(id)) || (engineEnd < 0 && id === 'oil-filter');
    const lift = travel.clone().normalize();
    if (bike && Math.abs(centre.z) > .04) lift.set(0, 0, Math.sign(centre.z));
    else if (drop) lift.set(0, -1, 0);
    else if (CORNERS.has(axleBase(id))) lift.set(0, 0, Math.sign(centre.z));
    else if (lift.lengthSq() < .01) lift.set(0, 1, 0);
    lift.multiplyScalar(THREE.MathUtils.clamp(box.getSize(new THREE.Vector3()).length() * .61, .098, .48));
    return {id, inst, box, centre, travel, lift, separated: 0, goal: 0};
  }));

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

  // Slice the castings through the bore axis. Keep the piston and valve train
  // whole, and leave the original finishes untouched for Parts and Jobs.
  const sections = new Map();
  function section(base) {
    if (!sections.has(base)) {
      const material = base.clone();
      material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
      material.side = THREE.DoubleSide;
      material.clipShadows = true;
      sections.set(base, material);
    }
    return sections.get(base);
  }
  // Multiple transparent surfaces accumulate quickly across the full engine bay.
  // Show the selected system against quiet outlines of the shell and key assemblies.
  const faint = lookMaterial('ghost').clone();
  faint.uniforms.faceAlpha.value = .016;
  faint.uniforms.rimAlpha.value = .19;
  // During separation, fade only the surroundings swept by the exterior part.
  // Include the return trip and both ends of any simultaneous explode transition.
  function envelope(p, from, to) {
    if (!from && !to) return p.box;
    const bounds = p.box.clone().translate(p.travel.clone().multiplyScalar(from));
    if (to !== from) bounds.union(p.box.clone().translate(p.travel.clone().multiplyScalar(to)));
    return bounds;
  }
  function paint(selected, mode, cut, amount = 0, target = 0, layers, isolated = false) {
    const internal = selected && (bike || !exterior(selected)) && selected !== 'tyre';
    const system = parentPart(selected, spec);
    const sweeps = [];
    if (!internal && !mode) for (const piece of pieces) {
      if (!piece.goal && !piece.separated) continue;
      const bounds = envelope(piece, amount, target);
      sweeps.push(bounds.clone().translate(piece.lift).union(bounds));
    }
    for (const piece of pieces) {
      const {id, inst} = piece;
      const hot = id === selected;
      if (isolated && selected) {
        inst.rig.visible = hot;
        if (hot) for (const mesh of inst.meshes) {
          mesh.material = mesh.userData.base;
          mesh.layers.set(mesh.userData.layer);
        }
        continue;
      }
      const skin = bike ? bikeCovers.has(id) : exterior(id);
      // Engine mode strips the castings to reveal each bank. In drive mode retain a faint
      // outline of the car for orientation and hide the fixed bodywork between the shafts.
      const moving = bike ? spec.parts[id].moving : MOVING.has(id);
      const family = parentPart(id, spec);
      const layer = !selected && !mode && layers?.get(family);
      const drive = bike ? bikeDrive.has(family) || moving : TRANSMISSION.has(family) || (family === 'brakes' && CORNERS.has(axleBase(id)));
      const related = MOVING.has(selected) ? MOVING.has(id) : system === family;
      const chassis = bike ? spec.parts[id].area === 'chassis' : (CORNERS.has(axleBase(id)) && id !== 'wheel-arch') || CHASSIS.has(axleBase(id));
      const sliced = bike && cut && mode === 'engine' && engineCastings.has(id);
      inst.rig.visible = layer === 'hide' ? false
        : mode === 'engine' ? moving || sliced || (cut && id === 'engine')
        : mode === 'timing' ? moving && valvePart.test(id)
        : mode === 'chains' ? chainParts.has(id)
        : mode === 'drive' ? drive || (skin && !cut)
        : mode === 'chassis' ? chassis || (skin && !cut)
        : bike ? !internal || hot || related || id === family || skin
        : !internal || related || (REFERENCE.has(id) && !(skin && cut));
      const bounds = !hot && sweeps.length && envelope(piece, amount, target);
      const inPath = bounds && sweeps.some((box) => box.intersectsBox(bounds));
      const thin = mode === 'engine' ? !moving && !sliced : mode === 'drive' ? skin || id === 'engine' || (cut && (id === 'gearbox' || id === 'differential'))
        : mode === 'chassis' ? skin || (cut && family === 'wheels')
        : !hot && ((skin && cut) || internal || inPath || layer === 'ghost');
      const tint = thin && (internal && !mode ? faint : lookMaterial(cut && skin ? 'xray' : 'ghost'));
      for (const mesh of inst.meshes) {
        const marker = (mode === 'timing' && id.endsWith('-pushrod')) || (mode === 'engine' && id === 'c5-piston') || (mode === 'engine' && mesh.userData.reference) || (mode === 'chassis' && ACTIVE.has(axleBase(id)));
        mesh.material = sliced ? section(mesh.userData.base) : tint || (marker ? accent() : hot ? highlight(mesh.userData.base) : mesh.userData.base);
        mesh.layers.set(thin ? LAYER.GHOST : mesh.userData.layer);
      }
    }
  }
  return {registry, engineEnd, pieces, pose, paint};
}

export function createViewer(canvas, spec, onPick, onOrbitStop) {
  const stage = createStage(canvas, {tier: 'low'});
  const {registry, engineEnd, pieces, pose, paint: styleModel} = createWorkshopModel(spec);
  stage.scene.add(registry.root);
  const byMesh = new Map();
  for (const piece of pieces) for (const mesh of piece.inst.meshes) byMesh.set(mesh, piece);

  // A local store keeps camera gestures independent of the saved XK8 workshop.
  const store = createStore({view: null, explode: 0});
  const rig = createCameraRig({stage, registry, store, dims: {...spec, trackF: spec.track, trackR: spec.rearTrack ?? spec.track}});
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let selected = null, picked = null, cut = false, amount = 0, target = 0;
  let layers, isolated = false;

  // As on the XK8, make room for the side profile only from the whole vehicle view.
  let turning = false, turnUntil = 0, turnDist = 0;
  function orbit(on) {
    if (turning === on) return;
    turning = on;
    turnUntil = performance.now() + 240000;
    turnDist = on && store.get().view === 'hero' ? rig.turnDistance() : 0;
    stage.invalidate();
    if (!on) onOrbitStop?.();
  }
  const stopOrbit = () => orbit(false);
  for (const event of ['pointerdown', 'keydown', 'wheel']) canvas.addEventListener(event, stopOrbit, {passive: true});

  let mode = null, crank = 0, wheels = 0, crankSpeed = 0, wheelSpeed = 0;
  // One exhaust pulse per two turns. The Jaguar synthesiser also accepts a single cylinder.
  let audio, sound, soundRpm = 0, soundScale = 1;
  function updateSound() {
    sound?.update({running: !!crankSpeed, rpm: soundRpm, crank: crank * 180 / Math.PI}, soundScale);
  }
  function enableSound(on) {
    if (on && !sound) {
      audio = new AudioContext();
      sound = createEngineSound(audio, {firingOrder: '1A'});
      audio.resume();
      updateSound();
    } else if (!on && sound) {
      sound.stop();
      audio.close();
      audio = sound = null;
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopOrbit();
      audio?.suspend();
    } else audio?.resume();
  });
  let lifting = false;
  const targetBox = (p) => p.box.clone().translate(p.travel.clone().multiplyScalar(target)).translate(p.lift.clone().multiplyScalar(p.goal));

  function paint() {
    stage.renderer.localClippingEnabled = spec.id === 'c5' && mode === 'engine' && cut;
    styleModel(selected, mode, cut, amount, target, layers, isolated);
    stage.markShadows();
    stage.invalidate();
  }

  // Frame one corner, remembering the tapped instance even after an exploded view.
  function focus() {
    const part = pieces.filter((p) => p.id === selected);
    const near = picked?.id === selected ? picked.inst : registry.nearest(selected, stage.camera.position);
    const box = new THREE.Box3();
    for (const p of part) {
      if (p.inst !== near && (spec.id === 'c5' || CORNERS.has(axleBase(selected)) || PAIRED.has(selected) || ['doors', 'lamps', 'wiper', 'sill'].includes(parentPart(selected)))) continue;
      box.union(targetBox(p));
      if (p.goal && !isolated) box.union(p.box.clone().translate(p.travel.clone().multiplyScalar(target)));
    }
    const c = box.getCenter(new THREE.Vector3());
    const side = Math.abs(c.z) > 0.08 ? Math.sign(c.z) : Math.sign(stage.camera.position.z) || 1;
    const end = selected === 'engine' || selected === 'intake' ? engineEnd : Math.sign(c.x);
    let az = (90 - 38 * end) * side, el = 31;
    if (CORNERS.has(axleBase(selected)) || selected === 'doors') { az = (90 - 12 * end) * side; el = 12; }
    if (selected === 'brake-pad') az = (90 - 51 * end) * side;
    if (UNDER.has(axleBase(selected)) || (engineEnd < 0 && selected === 'oil-filter')) { az = 102; el = -57; }
    if (selected === 'body' || selected === 'glass') { az = 43; el = 18; }
    if (['radio', 'climate-controls', 'vent-adjuster', 'ignition-switch', 'pedal-box', 'brake-pedal', 'accelerator-pedal', 'clutch-pedal'].includes(selected)) {
      az = 164; el = 10;
    }
    if (selected === 'interior') { az = 114 * side; el = 37; }
    if (spec.id === 'c5') {
      az = (90 - Math.sign(c.x) * 17) * (Math.abs(c.z) > .01 ? Math.sign(c.z) : side);
      el = c.y < .22 ? -34 : c.y > .9 ? 32 : 14;
    }
    // Leave enough context around a small component to keep its mounting point recognisable.
    const size = box.getSize(new THREE.Vector3()).length();
    if (!isolated) box.expandByScalar(Math.min(.07, size * .23));
    return {az, el, fill: 0.74, box: [box.min.toArray(), box.max.toArray()]};
  }

  function frame(name, seconds = 0.55) {
    stopOrbit();
    const box = new THREE.Box3();
    for (const p of pieces) if ((!mode && !isolated) || p.inst.rig.visible) box.union(targetBox(p));
    if (mode === 'engine') box.expandByScalar(.015);
    for (const [key, [az, el, fill]] of Object.entries(VIEWS)) {
      if (spec.id === 'c5' && key === 'hero') {
        const angle = {engine: 58, drive: 78, chassis: 48, timing: 81, chains: 103}[mode] ?? 61;
        rig.addView(key, {az: angle, el: 11 + 7 * target, fill: .96, box: [box.min.toArray(), box.max.toArray()]});
        continue;
      }
      if (mode === 'engine' && key === 'hero') {
        rig.addView(key, {az: engineEnd > 0 ? 31 : 154, el: engineEnd > 0 ? 14 : 51, fill: .92,
          box: [box.min.toArray(), box.max.toArray()]});
        continue;
      }
      if (mode === 'chassis' && key === 'hero') {
        rig.addView(key, {az: 37, el: 20, fill: .97, box: [box.min.toArray(), box.max.toArray()]});
        continue;
      }
      const open = key === 'hero' ? target : 0;
      rig.addView(key, {az: az + open * 18, el: el + open * 7, fill,
        box: [box.min.toArray(), box.max.toArray()]});
    }
    if (spec.id === 'c5' && Object.hasOwn(bikeViews, name)) {
      const [az, el, ids] = bikeViews[name];
      const close = new THREE.Box3();
      for (const p of pieces) if (ids.includes(p.id)) close.union(targetBox(p));
      rig.addView(name, {az, el, fill: .83, box: [close.min.toArray(), close.max.toArray()]});
    }
    if (name === 'focus') rig.addView(name, focus());
    store.set({view: name});
    rig.setView(name, {seconds});
  }

  function select(id, separate = false, alone = false) {
    selected = registry.has(id) ? id : null;
    isolated = !!selected && alone;
    if (picked?.id !== selected) picked = null;
    for (const p of pieces) {
      p.goal = separate && p.id === selected ? 1 : 0;
      if (p.goal !== p.separated) lifting = true;
    }
    paint();
    frame(selected ? 'focus' : 'hero');
  }

  function setMode(next) {
    if (mode === next) return;
    if (mode === 'chassis') {
      registry.root.position.y = 0;
      registry.root.rotation.z = 0;
      pose(crank, wheels, 0, 0);
    }
    mode = next;
    paint();
    const view = store.get().view;
    frame(Object.hasOwn(VIEWS, view) ? view : 'hero');
  }

  function run(rpm, view = null, wheelRpm = 0, secondsScale = 1 / 40) {
    const detail = spec.id === 'c5' && (view === 'timing' || view === 'chains');
    const next = view === 'engine' || view === 'drive' || detail ? view : null;
    const scale = next && Number.isFinite(secondsScale) ? Math.PI / 30 * secondsScale : 0;
    crankSpeed = Number.isFinite(rpm) ? rpm * scale : 0;
    soundRpm = rpm;
    soundScale = secondsScale;
    if (!next) {
      if (spec.id === 'c5' && mode) cut = false;
      enableSound(false);
    } else updateSound();
    wheelSpeed = crankSpeed && (next === 'drive' || next === 'chains') && Number.isFinite(wheelRpm) ? wheelRpm * scale : 0;
    setMode(next);
    stage.invalidate();
  }

  function angle(degrees) {
    if (Number.isFinite(degrees)) {
      crank = ((degrees % 720 + 720) % 720) * Math.PI / 180;
      pose(crank, wheels);
      stage.markShadows();
      stage.invalidate();
    }
    // Round off conversion noise so a scrub to an exact degree stays on that tick.
    const phase = crank * 180 / Math.PI % 720;
    return (Math.round(phase * 1e8) / 1e8) % 720;
  }

  // Normalised inputs. Keep the contact patches on the ground as the suspension travels.
  const fraction = (n) => Number.isFinite(n) ? THREE.MathUtils.clamp(n, -1, 1) : 0;
  function chassis(steer, travel, rearTravel = travel) {
    if (steer === undefined && travel === undefined) return run(0);
    crankSpeed = wheelSpeed = 0;
    enableSound(false);
    setMode('chassis');
    const dy = fraction(travel) * (spec.id === 'c5' ? .04 : .05);
    const rear = spec.id === 'c5' ? fraction(rearTravel) * .04 : dy;
    registry.root.position.y = -(dy + rear) / 2;
    if (spec.id === 'c5') registry.root.rotation.z = Math.atan2(rear - dy, spec.wheelbase);
    pose(crank, wheels, fraction(steer), dy, rear);
    stage.markShadows();
    stage.invalidate();
  }

  const approach = (a, b, dt) => reduced.matches || Math.abs(a - b) < .001 ? b : THREE.MathUtils.damp(a, b, 14, dt);
  stage.onFrame((dt) => {
    if (target !== amount || lifting) {
      amount = approach(amount, target, dt);
      lifting = false;
      for (const p of pieces) {
        const {inst, travel, lift, goal} = p;
        p.separated = approach(p.separated, goal, dt);
        if (goal !== p.separated) lifting = true;
        inst.rig.position.copy(travel).multiplyScalar(amount).addScaledVector(lift, p.separated).toArray(inst.cur);
      }
      if (!lifting && amount === target) paint();
      else stage.markShadows();
    }
    if (crankSpeed) {
      crank += crankSpeed * dt;
      wheels += wheelSpeed * dt;
      pose(crank, wheels);
      updateSound();
      stage.markShadows();
    }
    if (turning && performance.now() >= turnUntil) stopOrbit();
    if (turning) {
      const {az, dist} = rig.pose;
      rig.fly({az: az + 7 * dt, dist: turnDist ? THREE.MathUtils.damp(dist, turnDist, 1.5, dt) : dist}, 0);
    }
    return rig.update(dt) || turning || target !== amount || lifting || !!crankSpeed;
  });
  frame('hero', 0);

  // Raycast only on a deliberate tap. Neither a drag returning to its origin nor the last finger of a pinch is a tap.
  const ray = new THREE.Raycaster(), meshes = [...byMesh.keys()];
  ray.layers.enable(LAYER.GLASS);
  function pick(x, y) {
    ray.setFromCamera({x, y}, stage.camera);
    const hit = ray.intersectObjects(meshes, false).find(({object, point}) =>
      byMesh.get(object).inst.rig.visible && !object.material.clippingPlanes?.some(plane => plane.distanceToPoint(point) < 0));
    picked = hit ? byMesh.get(hit.object) : null;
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
    select, run, angle, chassis, enableSound, orbit,
    trackParts(spots, place) {
      for (const spot of spots) spot.at = registry.partBox(spot.id).getCenter(new THREE.Vector3());
      return stage.onFrame(() => place(stage, spots));
    },
    layers(next) { stopOrbit(); layers = next; paint(); },
    view(name) { if (Object.hasOwn(VIEWS, name) || (spec.id === 'c5' && Object.hasOwn(bikeViews, name)) || (name === 'focus' && selected)) frame(name); },
    explode(value) {
      const next = THREE.MathUtils.clamp(Number(value) || 0, 0, 1);
      if (target === next) return;
      stopOrbit();
      target = next;
      if (selected) paint();
      const view = store.get().view;
      if (view) frame(view, 0.24);
      else stage.invalidate();
    },
    cutaway(on) { stopOrbit(); if (cut !== on) { cut = on; paint(); } },
    setDark: stage.setDark,
    setInsets(insets) {
      if (Object.keys(insets).some((key) => stage.insets[key] !== insets[key])) stage.setInsets(insets);
    },
    resize: stage.resize,
  };
}
