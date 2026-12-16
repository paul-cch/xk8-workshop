// Moving parts of the transverse four and flat six. The car packs supply bore and stroke.
// The rod lengths, axial pitches and cam shapes here are illustrative, not service dimensions.
// Valve profiles share the workshop's approximate four-stroke timing in sim/kin.js.
import * as THREE from 'three';
import {box, cylinder, extrude, lathe, part, seg, tube} from '../car/kit.js';
import {sliderCrank, valveLift} from '../sim/kin.js';

const TAU = Math.PI * 2;
const disc = (r, length, xyz, inner = 0, axis = 'z', count = 20) =>
  cylinder(r, length, {axis, at: xyz, inner, seg: count});
const block = (w, h, d, at) => box(w, h, d, {at});
const pair = [-1, 1];
const springHeight = .034;

// Half of a machined journal bore, with closed ends on the split line.
function halfShell(inner, outer, width, lower = false) {
  const count = seg(15, 8);
  const arc = (r) => Array.from({length: count + 1}, (_, i) => {
    const a = i * Math.PI / count;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  return extrude([...arc(outer), ...arc(inner).reverse()], width, {axis: 'z'})
    .translate(0, 0, -width / 2).rotateZ(lower ? Math.PI : 0);
}

// Build each rigid group once. Copies use the same buffers, but each element gets
// its own registry entry so a ring can be picked and lifted off a moving piston.
function pistonSet(m, bore) {
  const ring = (y, h, gap) => lathe([[bore - .003, 0], [bore, 0], [bore, h], [bore - .003, h], [bore - .003, 0]],
    {seg: 28, arc: TAU - .04}).translate(0, y, 0).rotateY(gap);
  return {
    piston: part(m, {silver: lathe([
      [bore - .005, -.021], [bore - .001, -.021], [bore - .001, .009], [bore - .003, .009],
      [bore - .003, .025], [bore - .001, .025], [bore - .001, .028], [bore - .003, .029],
      [0, .029], [0, .023], [bore - .005, .023], [bore - .005, -.021],
    ], {seg: 28})}),
    'compression-ring': part(m, {steel: [ring(.0165, .002, 0), ring(.022, .002, 2.1)]}),
    'oil-control-ring': part(m, {steel: [ring(.0095, .0011, 4.2), ring(.0125, .0011, 4.2)],
      bronze: disc(bore - .001, .002, [0, .0115, 0], bore - .003, 'y')}),
    'gudgeon-pin': part(m, {bronze: disc(.0095, bore * 2, [0, 0, 0], .006)}),
  };
}

function rodSet(m, rod, width) {
  const pads = (y) => pair.map((s) => block(.009, .009, width - .001, [s * .018, y, 0]));
  return {
    'connecting-rod': part(m, {
      cast: [halfShell(.0155, .02, width - .001), pads(.0045),
        disc(.013, width - .001, [0, rod, 0], .0095), block(.017, rod - .026, .005, [0, rod / 2, 0])],
      steel: pair.map((k) => block(.004, rod - .024, width - .003, [k * .008, rod / 2, 0])),
    }),
    'rod-cap': part(m, {cast: [halfShell(.0155, .02, width - .001, true), pads(-.0045)]}),
    'rod-bolt': part(m, {steel: pair.map((s) => [
      disc(.003, .02, [s * .018, 0, 0], 0, 'y', 8),
      disc(.005, .005, [s * .018, -.0115, 0], 0, 'y', 6),
    ])}),
    'rod-bearing': part(m, {bronze: [false, true].map((lower) => halfShell(.014, .0155, width - .002, lower))}),
  };
}

function valveSet(m, mini) {
  // The paired valves share timing. Show the W10 rocker bridge or individual M96 buckets.
  const stems = (r, h, y, inner = 0) => pair.map((k) => disc(r, h, [0, y, k * .016], inner, 'y', 12));
  const springs = pair.map((k) => tube(Array.from({length: 41}, (_, i) => {
    const angle = TAU * i / 8;
    return [.009 * Math.cos(angle), springHeight * i / 40, .009 * Math.sin(angle) + k * .016];
  }), .0017, {seg: 52, radial: 5}));
  return {
    fixed: {
      'valve-guide': part(m, {bronze: stems(.005, .021, .018, .003)}),
      'valve-stem-seal': part(m, {rubber: stems(.006, .006, .029, .003)}),
      'valve-seat': part(m, {cast: stems(.014, .004, .002, .012)}),
    },
    moving: {
      valve: part(m, {bright: stems(.003, .064, .032), cast: stems(.0125, .005, 0)}),
      'valve-retainer': part(m, {steel: stems(.011, .004, .058, .0045)}),
      'valve-collet': part(m, {silver: pair.map((k) => [false, true].map((lower) =>
        halfShell(.003, .0045, .006, lower).rotateX(Math.PI / 2).translate(0, .058, k * .016)))}),
    },
    follower: mini ? part(m, {cast: [block(.012, .005, .045, [0, .064, 0]),
      block(.022, .006, .011, [-.012, .064, .012])]})
      : part(m, {cast: [stems(.0125, .003, .065), stems(.0125, .009, .059, .0115)]}),
    spring: part(m, {bronze: springs}),
  };
}

// The through-holes use the same bore centres as the animated pistons. Fastener
// spacing is diagrammatic. extrude() on Y takes coordinates in the X,-Z plane.
function headJoint(m, mini, centres, bore, deck) {
  const w = mini ? .103 : .096, d = .205;
  const circle = (x, z, r, n) => Array.from({length: n}, (_, i) =>
    [x + r * Math.cos(TAU * i / n), -z + r * Math.sin(TAU * i / n)]);
  const outline = [[-w, -d + .02], [-w + .02, -d], [w - .02, -d], [w, -d + .02],
    [w, d - .02], [w - .02, d], [-w + .02, d], [-w, d - .02]];
  const holes = centres.map((z) => circle(0, z, bore + .001, seg(36, 20)));
  const fasteners = [];
  const n = mini ? 5 : 6;
  for (const side of pair) for (let i = 0; i < n; i++) {
    const x = side * .073, z = .36 * (i / (n - 1) - .5);
    holes.push(circle(x, z, .006, 8));
    fasteners.push(disc(.005, .112, [x, deck + .009, z], 0, 'y', 8),
      disc(.01, .009, [x, deck + .069, z], 0, 'y', 6));
  }
  const gasket = extrude(outline, .002, {holes}).translate(0, deck - .001, 0);
  return {
    gasket: part(m, {steel: gasket, silver: centres.map((z) =>
      disc(bore + .004, .0025, [0, deck, z], bore + .001, 'y', 32))}),
    bolts: part(m, {cast: fasteners}),
  };
}

// In each bank's own frame +Y is towards the cylinder head and +Z follows the crank axis.
// The opposite bank rotates 180° so paired pistons run on separate, opposing throws.
export function powerUnit({mini, m, axle, add}, {strokeMm, boreMm}) {
  const radius = strokeMm / 2000;
  const bore = boreMm / 2000;
  const rod = mini ? .131 : .146;
  const deck = rod + radius + .035;
  const origin = mini ? [axle + .105, .339, .1135] : [-axle - .492, .336, 0];
  const engine = new THREE.Quaternion();
  if (!mini) engine.setFromAxisAngle(new THREE.Vector3(1, 1, 1).normalize(), TAU / 3);
  const attach = (id, object, opposite = false) => {
    const mount = new THREE.Group();
    mount.position.set(...origin);
    mount.quaternion.copy(engine);
    if (opposite) mount.rotateZ(Math.PI);
    mount.add(object);
    add(id, mount);
    return object;
  };
  const width = mini ? .022 : .013;
  const pistons = pistonSet(m, bore), rods = rodSet(m, rod, width), valves = valveSet(m, mini);
  const moving = [], cams = [], throws = [], bigEnds = [], slots = [];
  // Phases after firing TDC by row. On the boxer each bank fires once every 240°.
  // 996 workshop manual, technical data p. 17. R50 W10 ignition order, Bosch plug catalogue.
  const banks = mini ? [[0, 540, 180, 360]] : [[360, 600, 120], [0, 240, 480]];
  banks.forEach((timing, bank) => {
    const copy = (set) => Object.entries(set).map(([id, object]) => attach(id, object.clone(), bank));
    const zz = timing.map((_, i) => mini ? (1.5 - i) * .093 : (i - 1) * .122 + (bank ? -.012 : .012));
    const joint = headJoint(m, mini, zz, bore, deck);
    attach('head-gasket', joint.gasket, bank);
    attach('head-fastener', joint.bolts, bank);
    const camY = deck + .078;
    for (const side of mini ? [0] : pair) {
      const lobes = [];
      timing.forEach((fire, i) => {
        for (const face of mini ? pair : [side]) {
          const inlet = mini ? face === 1 : (bank ? -face : face) === 1;
          // Angle the nose towards the valve at maximum lift.
          const peak = inlet ? 467.5 : 252.5;
          const angle = -(peak + fire) * Math.PI / 360;
          for (const d of mini ? [face * .012] : [-.017, .017]) {
            lobes.push(disc(.014, .014, [0, -.006, zz[i] + d]).rotateZ(angle));
          }
        }
      });
      const cam = attach('camshaft', part(m, {steel: disc(.01, .375, [0, 0, 0]), bright: lobes}), bank);
      cam.position.set(side * .022, camY, 0);
      cams.push(cam);
    }
    timing.forEach((fire, i) => {
      const z = zz[i], pin = (bank ? Math.PI : 0) - fire * Math.PI / 180;
      const tx = -radius * Math.sin(pin), ty = radius * Math.cos(pin);
      slots.push({z, half: width / 2 + .004});
      throws.push(disc(.014, width, [tx, ty, z]));
      for (const dir of pair) {
        const face = z + dir * (width / 2 + .002);
        bigEnds.push(block(.029, radius + .03, .004, [0, radius / 2, face]).rotateZ(pin),
          disc(.024, .004, [0, -.023, face]).rotateZ(pin));
      }
      const piston = copy(pistons), link = copy(rods);
      if (fire === 0) piston[0].children[0].userData.reference = true;
      const rows = pair.map((side) => {
        const lift = copy(valves.moving);
        const follower = attach('valve-follower', valves.follower.clone(), bank);
        if (mini && side < 0) follower.rotateY(Math.PI);
        lift.push(follower);
        const spring = attach('valve-spring', valves.spring.clone(), bank);
        for (const piece of [...copy(valves.fixed), ...lift, spring]) piece.position.set(side * .02, deck, z);
        return {lift, spring};
      });
      moving.push({fire, z, piston, link, inlet: rows[bank ? 0 : 1], exhaust: rows[bank ? 1 : 0]});
    });
  });
  // Join the webs in axial order. On the boxer this alternates between banks.
  const journals = [], bearings = [];
  let from = mini ? -.226 : -.245;
  const journalTo = (to) => {
    const mid = (from + to) / 2;
    journals.push(disc(.017, to - from, [0, 0, mid]));
    for (const lower of [false, true]) {
      bearings.push(halfShell(.017, .0195, Math.min(.025, to - from), lower).translate(0, 0, mid));
    }
  };
  for (const {z, half} of slots.sort((a, b) => a.z - b.z)) {
    journalTo(z - half);
    from = z + half;
  }
  journalTo(mini ? .24 : .25);
  attach('main-bearing', part(m, {bronze: bearings}));
  const crank = attach('crankshaft', part(m, {steel: bigEnds, silver: [...journals, ...throws]}));
  const open = ({lift, spring}, distance) => {
    for (const piece of lift) piece.position.y = deck - distance;
    spring.position.y = deck + .058 - springHeight;
    spring.scale.y = 1 - distance / springHeight;
  };
  return (radians) => {
    crank.rotation.z = radians;
    for (const cam of cams) cam.rotation.z = radians / 2;
    for (const {fire, z, piston, link, inlet, exhaust} of moving) {
      const phase = radians * 180 / Math.PI - fire;
      const {s, rodDeg} = sliderCrank(phase, radius, rod);
      const theta = phase * Math.PI / 180;
      for (const piece of piston) piece.position.set(0, s, z);
      const tx = -radius * Math.sin(theta), ty = radius * Math.cos(theta);
      for (const piece of link) {
        piece.position.set(tx, ty, z);
        piece.rotation.z = -rodDeg * Math.PI / 180;
      }
      open(inlet, valveLift('inlet', phase) / 1000);
      open(exhaust, valveLift('exhaust', phase) / 1000);
    }
  };
}
