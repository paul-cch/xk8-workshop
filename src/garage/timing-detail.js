import * as THREE from 'three';
import {N} from '../i18n.js';
import {box, cylinder, extrude, merge, part, tube} from '../car/kit.js';

export const timingLabels = {
  'crank-sprocket': N('Crankshaft sprocket'),
  'cam-sprocket': N('Camshaft drive sprockets'),
  'cam-chain': N('Camshaft drive chain'),
  'chain-guide': N('Fixed chain guides'),
  'tensioning-rail': N('Chain tensioning rails'),
  'chain-tensioner': N('Hydraulic chain tensioners'),
  'cam-fastener': N('Camshaft sprocket bolts'),
  'cam-sensor': N('Camshaft position sensor'),
  'crank-sensor': N('Crankshaft position sensor'),
  'crank-reluctor': N('Crankshaft trigger wheel'),
  'knock-sensor': N('Knock sensor'),
  'oil-pressure': N('Oil pressure sender'),
  'relief-valve': N('Oil pressure relief valve'),
  'relief-spring': N('Oil pressure relief spring'),
  'breather-hose': N('Crankcase breather hoses'),
  'oil-pump-drive': N('Oil pump drive'),
  'timing-cover': N('Timing chain cover'),
  'pcv-valve': N('Crankcase ventilation valve'),
  'rocker-shaft': N('Rocker shafts'),
  'pump-cover': N('Oil pump cover'),
  'ims': N('Intermediate shaft (IMS)'),
  'ims-bearing': N('IMS bearing'),
  'ims-flange': N('IMS bearing flange'),
  'ims-drive': N('IMS driven sprocket'),
  'ims-chain': N('Intermediate shaft drive chain'),
  'ims-sprocket': N('IMS output sprockets'),
  'intercam-chain': N('Inter-camshaft chains'),
  'intercam-sprocket': N('Inter-camshaft sprockets'),
  'variocam': N('VarioCam tensioning units'),
  'oil-separator': N('Air-oil separator'),
  'oil-scavenge': N('Cylinder head oil scavenge pumps'),
  'oil-level': N('Engine oil level sensor'),
  'oil-cooler': N('Engine oil cooler'),
};
export const timingFamilies = {engine: Object.keys(timingLabels)};
export const timingExclusive = {
  r50: ['timing-cover', 'pcv-valve', 'rocker-shaft', 'pump-cover'],
  '996': ['ims', 'ims-bearing', 'ims-flange', 'ims-drive', 'ims-chain', 'ims-sprocket',
    'intercam-chain', 'intercam-sprocket', 'variocam', 'oil-separator', 'oil-scavenge', 'oil-level', 'oil-cooler'],
};
export const timingCutaway = [
  'crank-sprocket', 'cam-sprocket', 'cam-chain', 'chain-guide', 'tensioning-rail', 'chain-tensioner', 'cam-fastener',
  'ims', 'ims-bearing', 'ims-drive', 'ims-chain', 'ims-sprocket', 'intercam-chain', 'intercam-sprocket', 'variocam',
];

// Both drives are modelled in a local XY plane. Z runs along the crankshaft.
// W10 geometry follows the R50 timing component diagram. The five-chain M96
// follows Porsche General Servicing & Repair – Sports Cars, Engine 1.18–1.19.
// Pitch, rail profiles, clearances and auxiliary locations are illustrative.
const TAU = 2 * Math.PI;
const pair = [-1, 1];
const many = (n, f) => Array.from({length: n}, (_, i) => f(TAU * i / n, i));
const disc = (r, d, at, inner = 0, seg = 18, axis = 'z') => cylinder(r, d, {axis, at, inner, seg});
const brick = (w, h, d, at) => box(w, h, d, {at, bevel: .001});
const radial = (r, a) => [r * Math.cos(a), r * Math.sin(a)];

// Two outer tangents and the two wrap arcs give a continuous, closed pitch line.
// Solve the pitch for an integral number of links at the model's shaft spacing.
function path(a, b, links) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const distance = Math.hypot(dx, dy), bearing = Math.atan2(dy, dx);
  let pitch = 2 * distance / (links - (a.teeth + b.teeth) / 2);
  let span, turn, length;
  for (let i = 0; i < 10; i++) {
    a.r = pitch * a.teeth / TAU;
    b.r = pitch * b.teeth / TAU;
    turn = Math.acos((a.r - b.r) / distance);
    span = distance * Math.sin(turn);
    length = 2 * span + 2 * turn * b.r + (TAU - 2 * turn) * a.r;
    pitch = length / links;
  }
  const start = bearing - turn, end = bearing + turn;
  const point = (c, angle, s) => {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    return {x: c.x + c.r * cos - s * sin, y: c.y + c.r * sin + s * cos, angle};
  };
  const sample = (s) => {
    s %= length;
    if (s < 0) s += length;
    if (s < span) return point(a, start, s);
    s -= span;
    if (s < 2 * turn * b.r) return point(b, start + s / b.r, 0);
    s -= 2 * turn * b.r;
    if (s < span) return point(b, end, s);
    return point(a, end + (s - span) / a.r, 0);
  };
  return {pitch, span, sample, opposite: span + 2 * turn * b.r};
}

// Reuse one set of link plates and one roller buffer per loop, even for the
// duplex runs. A single contrasting link makes the direction of travel visible.
function chain(m, loop, count, duplex, drive) {
  const {pitch, sample} = loop;
  const width = duplex ? .014 : .008;
  const plates = new THREE.InstancedMesh(merge(...(duplex ? [-1, 0, 1] : pair).map((side) =>
    box(pitch * .68, pitch * .93, .0014, {bevel: 0, at: [0, 0, side * width / 2]}))), m.steel, count);
  const pins = new THREE.InstancedMesh(disc(pitch * .25, width + .003, [0, 0, 0], 0, 6), m.silver, count);
  plates.setColorAt(0, new THREE.Color(3.3, 1.4, .24));
  const group = new THREE.Group();
  group.add(plates, pins);
  const matrix = new THREE.Matrix4();
  const update = (crank) => {
    const advance = drive.r * drive.ratio * crank;
    for (let i = 0; i < count; i++) {
      const {x, y, angle} = sample(advance + i * pitch);
      matrix.makeRotationZ(angle).setPosition(x, y, 0);
      plates.setMatrixAt(i, matrix);
      pins.setMatrixAt(i, matrix);
    }
    plates.instanceMatrix.needsUpdate = pins.instanceMatrix.needsUpdate = true;
  };
  update(0);
  for (const mesh of [plates, pins]) {
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    // The registry fits the geometry bounds. Enclose all instances and the
    // link's local picking volume, plus the small shift between cyclic poses.
    mesh.geometry.computeBoundingBox();
    mesh.geometry.boundingBox.union(mesh.boundingBox).expandByScalar(pitch);
    mesh.boundingSphere.radius += pitch;
  }
  return {group, update};
}

function driveTrain(c, x) {
  const {mini, m, add, driven} = c;
  const origin = mini ? [x, .339, .1135] : [x, .336, 0];
  const animations = [];
  const mount = (id, xyz, object, ratio) => {
    const frame = new THREE.Group();
    frame.position.set(...origin);
    if (!mini) frame.rotation.y = Math.PI / 2;
    object.position.set(...xyz);
    frame.add(object);
    add(id, frame);
    if (ratio) driven.push({wheel: object, ratio});
  };
  const fixed = (id, xyz, shape, ratio) => mount(id, xyz, part(m, shape), ratio);
  function sprocket({id, x, y, r, teeth, ratio}, z, duplex) {
    const width = duplex ? .011 : .006;
    fixed(id, [x, y, z], {
      cast: [disc(.94 * r, width, [0, 0, 0], .69 * r, teeth),
        many(teeth, (a) => brick(.11 * r, .98 * Math.PI * r / teeth, width, [.95 * r, 0, 0]).rotateZ(a))],
      steel: [disc(.38 * r, .016, [0, 0, 0]),
        many(5, (a) => brick(.47 * r, .18 * r, width, [.51 * r, 0, 0]).rotateZ(a))],
    }, ratio);
    if (id === 'cam-sprocket') {
      const end = Math.sign(z) * .009;
      fixed('cam-fastener', [x, y, z], {
        bright: mini ? disc(.012, .01, [0, 0, end], 0, 6) :
          many(4, (t) => disc(.0045, .007, [...radial(r * .32, t), end], 0, 6)),
      }, ratio);
    }
  }
  function rails(loop, z, primary) {
    for (const tension of [true, false]) {
      if (primary && !tension) continue;
      const {x, y, angle} = loop.sample((tension ? 0 : loop.opposite) + loop.span * .5);
      const length = loop.span * (primary ? .55 : .76);
      const bar = (w, h, u) => brick(w, h, .014, [u, 0, 0]).rotateZ(angle);
      fixed(tension ? 'tensioning-rail' : 'chain-guide', [x, y, z], {
        bronze: bar(.005, length, .006), steel: bar(.005, length * .89, .011),
      });
      if (tension) {
        const ram = (r, length, offset, n) =>
          disc(r, length, [offset, 0, 0], 0, n, 'x').rotateZ(angle);
        fixed('chain-tensioner', [x, y, z], {cast: ram(.011, .032, .044, 12),
          bright: [ram(.006, .019, .021, 10), ram(.013, .01, .063, 6)]});
      }
    }
  }
  function loop(id, z, a, b, links, duplex) {
    const track = path(a, b, links);
    const belt = chain(m, track, links, duplex, a);
    mount(id, [0, 0, z], belt.group);
    animations.push(belt.update);
    sprocket(a, z, duplex);
    sprocket(b, z, duplex);
    if (id !== 'intercam-chain') rails(track, z, id === 'ims-chain');
  }
  const cog = (id, x, y, teeth, ratio) => ({id, x, y, teeth, ratio});
  if (mini) {
    loop('cam-chain', .191, cog('crank-sprocket', 0, 0, 23, 1),
      cog('cam-sprocket', 0, .2869, 46, .5), 112, false);
    fixed('rocker-shaft', [0, .268, 0], {cast: pair.map((s) => disc(.008, .364, [.034 * s, 0, 0]))});
    fixed('timing-cover', [0, 0, .212], {
      cast: extrude([[-.086, -.061], [.086, -.061], [.108, .231], [.083, .342], [-.08, .342], [-.101, .229]],
        .012, {axis: 'z', holes: [many(28, (a) => radial(.038, a))]}),
      steel: pair.map((s) => brick(.009, .309, .009, [s * .072, .133, .013])),
    });
    fixed('oil-pump-drive', [0, 0, .196], {steel: [disc(.031, .013, [0, 0, 0], .017),
      many(6, (a) => disc(.007, .013, [...radial(.03, a), 0], 0, 10))]}, 1);
    fixed('pump-cover', [0, 0, .176], {cast: disc(.056, .007, [0, 0, 0], .018),
      bright: many(8, (a) => disc(.005, .01, [...radial(.047, a), 0], 0, 6))});
  } else {
    // The IMS turns at 2/3 crank speed. Each bank's 21:28 stage gives
    // 1/2 crank speed at the exhaust cam. The two short chains run 1:1.
    const y = -.092;
    fixed('ims', [0, y, 0], {cast: disc(.019, .439, [0, 0, 0], .012),
      steel: brick(.003, .006, .214, [.018, 0, 0])}, 2 / 3);
    fixed('ims-bearing', [0, y, .22], {steel: [disc(.023, .014, [0, 0, 0], .019), disc(.012, .015, [0, 0, 0], .008)],
      bright: many(12, (a) => disc(.0035, .012, [...radial(.0155, a), 0], 0, 8))});
    fixed('ims-flange', [0, y, .234], {cast: [disc(.033, .011, [0, 0, 0], .007),
      many(3, (a) => brick(.021, .018, .009, [.033, 0, 0]).rotateZ(a))],
      steel: many(3, (a) => disc(.006, .014, [...radial(.036, a), .004], 0, 6))});
    fixed('oil-pump-drive', [0, y, -.219], {steel: disc(.009, .061, [0, 0, 0], 0, 6)}, 2 / 3);
    loop('ims-chain', .166, cog('crank-sprocket', 0, 0, 24, 1),
      cog('ims-drive', 0, y, 36, 2 / 3), 54, true);
    for (const s of pair) {
      const offset = s * .298;
      loop('cam-chain', .194 * s, cog('ims-sprocket', 0, y, 21, 2 / 3),
        cog('cam-sprocket', offset, -.022, 28, .5), 102, true);
      const z = -.065 * s;
      loop('intercam-chain', z, cog('intercam-sprocket', offset, -.022, 21, .5),
        cog('intercam-sprocket', offset, .022, 21, .5), 42, false);
      fixed('variocam', [offset, 0, z], {
        bronze: pair.map((v) => brick(.004, .016, .013, [v * .017, 0, 0])),
        cast: [disc(.006, .031, [0, 0, 0], 0, 10, 'x'), disc(.008, .038, [s * .033, 0, 0], 0, 10, 'x')],
        black: brick(.013, .012, .016, [s * .054, 0, 0]),
      });
    }
  }
  // The R50 reluctor mounts on the crank. The Carrera pickup reads the flywheel.
  const size = mini ? .049 : .142;
  fixed('crank-reluctor', [0, 0, mini ? -.186 : .247], {
    steel: [disc(size, .006, [0, 0, 0], size - .01, 48),
      many(60, (a, i) => i < 58 && brick(.005, .035 * size, .009, [size, 0, 0]).rotateZ(a))],
  }, 1);
  return (angle) => { for (const animate of animations) animate(angle); };
}

function sensors({put, mini}, x) {
  const pickup = (id, ax, centre, sign) => {
    const at = (d) => centre.map((n, i) => n + ('xyz'[i] === ax ? d * sign : 0));
    put(id, {
      black: [disc(.011, .036, centre, 0, 12, ax), brick(.031, .021, .022, at(.024))],
      cast: disc(.017, .005, at(.009), .01, 14, ax),
      bronze: disc(.007, .007, at(-.019), 0, 12, ax),
    });
  };
  pickup('crank-sensor', mini ? 'x' : 'y', mini ? [x + .077, .339, -.0725] : [x + .247, .505, 0], 1);
  for (const s of mini ? [1] : pair) {
    pickup('cam-sensor', mini ? 'z' : 'x', mini ? [x, .626, -.099] : [x - s * .212, .358, -s * .298], -s);
    const [a, h, b] = mini ? [x + .141, .423, .115] : [x, .485, .141 * s];
    const axis = mini ? 'x' : 'y';
    put('knock-sensor', {
      black: [disc(.021, .017, [a, h, b], .006, 16, axis), brick(.022, .016, .035, [a, h, b + .028])],
      silver: disc(.009, .024, [a, h, b], .004, 10, axis),
    });
  }
  const [a, h, b] = mini ? [x - .151, .399, -.064] : [x + .082, .496, -.339];
  put('oil-pressure', {
    bronze: [disc(.008, .024, [a, h - .02, b], 0, 10, 'y'), disc(.014, .012, [a, h, b], 0, 6, 'y')],
    black: [disc(mini ? .015 : .024, .034, [a, h + .02, b], 0, 16, 'y'),
      brick(.019, .019, .014, [a, h + .04, b])],
  });
}

function oilAndBreathing({put, mini}, x) {
  const [a, h, b] = mini ? [x + .041, .291, .302] : [x - .197, .187, .033];
  put('relief-valve', {
    silver: disc(.009, .022, [a, h + .031, b], 0, 12, 'y'),
    steel: disc(.014, .012, [a, h - .026, b], 0, 6, 'y'),
  });
  put('relief-spring', {steel: tube(Array.from({length: 65}, (_, i) =>
    [a + .006 * Math.cos(i * TAU / 8), h + .04 * (i / 64 - .5), b + .006 * Math.sin(i * TAU / 8)]),
  .0014, {seg: 80, radial: 5})});
  if (mini) {
    put('pcv-valve', {black: [disc(.017, .04, [x + .081, .681, .26], 0, 14, 'y'),
      disc(.011, .037, [x + .104, .69, .26], 0, 12, 'x')], steel: disc(.019, .005, [x + .081, .683, .26], 0, 14, 'y')});
    put('breather-hose', {rubber: [
      tube([[x + .119, .69, .26], [x + .184, .665, .26], [x + .205, .545, .227], [x + .19, .506, .229]], .009),
      tube([[x, .654, -.099], [x + .062, .698, -.169], [x + .153, .638, -.18], [x + .185, .57, -.195]], .012),
    ]});
    return;
  }
  put('oil-separator', {
    black: [disc(.045, .151, [x + .188, .504, -.245], 0, 20, 'y'),
      disc(.058, .043, [x + .188, .581, -.245], 0, 24, 'y'),
      brick(.089, .081, .062, [x + .186, .472, -.186])],
    rubber: disc(.061, .008, [x + .188, .591, -.245], 0, 24, 'y'),
  });
  put('breather-hose', {rubber: [
    tube([[x + .18, .579, -.245], [x + .134, .63, -.196], [x + .064, .643, -.039], [x + .102, .573, -.02]], .013),
    tube([[x + .19, .541, -.22], [x + .22, .543, -.107], [x + .22, .528, .15],
      [x + .173, .476, .308], [x + .16, .435, .388]], .016),
  ]});
  for (const side of pair) {
    const z = -.298 * side;
    put('oil-scavenge', {
      cast: [disc(.038, .043, [x - .211 * side, .314, z], 0, 22, 'x'),
        brick(.054, .058, .093, [x - .202 * side, .291, z])],
      steel: disc(.02, .049, [x - .211 * side, .314, z], 0, 16, 'x'),
    });
  }
  put('oil-level', {black: brick(.034, .034, .024, [x + .114, .477, .079]),
    bronze: disc(.012, .026, [x + .114, .45, .079], 0, 6, 'y'),
    steel: disc(.005, .256, [x + .114, .317, .079], 0, 10, 'y')});
  put('oil-cooler', {
    cast: brick(.147, .081, .092, [x + .135, .521, .195]),
    silver: many(10, (_, i) => brick(.156, .004, .098, [x + .135, .482 + i * .009, .195])),
    black: pair.map((s) => disc(.017, .034, [x + .135 + s * .046, .479, .195], .01, 14, 'y')),
  });
}

export function timingDetail(c) {
  const x = c.mini ? c.axle + .105 : -c.axle - .492;
  sensors(c, x);
  oilAndBreathing(c, x);
  return driveTrain(c, x);
}
