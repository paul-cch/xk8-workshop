// Illustrative cutaways, in metres. +x faces forward and +z is the right of the car.
// Only the vehicle envelope, track, wheelbase and tyres set a scale. Clearances, castings, routings,
// trims and finishes are drawn for recognition, never used as workshop dimensions or part references.
import {axlePart} from './axles.js';
import {electricalDetail} from './electrical-detail.js';
import {thermalDetail} from './thermal-detail.js';
import {fuelDetail} from './fuel-detail.js';
import {transmissionDetail} from './transmission-detail.js';
import {timingDetail} from './timing-detail.js';
import {engineDetail} from './engine-detail.js';
import {bodyDetail} from './body-detail.js';
import {cabinDetail} from './cabin-detail.js';
import {powerUnit} from './reciprocating.js';
import * as THREE from 'three';
import {box, cylinder, extrude, lathe, part, repeat, roundedBlock, tube} from '../car/kit.js';

const TAU = 2 * Math.PI;
const sides = [-1, 1];
const many = (n, fn) => Array.from({length: n}, (_, i) => fn(i, TAU * i / n));
const block = (x, y, z, w, h, d, bevel = .005) => box(w, h, d, {at: [x, y, z], bevel});
const disc = (axis, r, length, at, inner = 0, seg = 24) => cylinder(r, length, {axis, at, inner, seg});
const pipe = (points, r, seg = 14, radial = 8) => tube(points, r, {seg, radial});
const up = new THREE.Vector3(0, 1, 0);
function rod(a, b, radius, seg = 10) {
  const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const g = cylinder(radius, d.length(), {seg});
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize()));
  return g.translate(...a.map((v, i) => (v + b[i]) / 2));
}
function finishes(mini) {
  const paint = (color, metalness = .05, roughness = .65) => new THREE.MeshStandardMaterial({color, metalness, roughness});
  return {
    tyre: paint(0x202327, .02, .84), black: paint(0x12161a), rubber: paint(0x32373b),
    steel: paint(0x505861, .43, .52), cast: paint(0x949b9e, .45, .59),
    silver: paint(0xcdd2d5, .47, .38), bright: paint(0xf2f4f5, .6, .26),
    bronze: paint(0x927557, .42), red: paint(0xb4372e), amber: paint(0xe1ad31),
    leather: paint(mini ? 0x343a42 : 0xa38160), inset: paint(mini ? 0x70767c : 0xc4a586),
  };
}

// Turn the wheel profile about z. The outer lip, bead and spoke crowns are separate surfaces.
function wheel(mini, r, rear, m) {
  const rim = mini ? .1905 : .2159;
  const half = mini ? .0875 : rear ? .1275 : .1025;
  const face = half - .013, lip = rim - .008;
  const turn = (profile) => lathe(profile, {axis: 'z', seg: 64});
  const tread = [ [rim, -face], [rim + .023, -half], [r - .04, -half], [r - .015, -.92 * half], [r - .003, -.82 * half], [r, -.68 * half] ];
  for (const u of [-.48, -.16, .16, .48]) {
    const p = u * half;
    tread.push([r, p - .005], [r - .006, p - .003], [r - .006, p + .003], [r, p + .005]);
  }
  tread.push(...tread.slice(0, 6).reverse().map(([R, z]) => [R, -z]), [rim, -face]);
  const barrel = turn([[lip, -face], [rim + .005, -face], [rim + .005, -face + .007], [rim, -face + .013],
    [rim, face - .009], [rim + .006, face], [rim + .006, face + .006], [lip, face + .006], [lip - .009, face - .003], [lip - .009, -face], [lip, -face]]);
  const spokes = mini ? 8 : 5, nuts = mini ? 4 : 5;
  const outline = mini
    ? [[.046, -.021], [.10, -.024], [lip, -.017], [lip, .017], [.10, .024], [.046, .021]]
    : [[.042, -.037], [.103, -.028], [lip, .009], [lip, .035], [.103, .018], [.042, .037]];
  const spin = (g, n, phase = 0) => repeat(g, many(n, (_, a) => ({rot: [0, 0, a + phase]})));
  const spoke = extrude(outline, .032, {axis: 'z', bevel: .006}).translate(0, 0, face - .031);
  const bolt = mini ? .05 : .065;
  const bolts = (g) => spin(g, nuts, Math.PI / nuts);
  return {
    tyre: part(m, {
      tyre: [turn(tread), turn([[rim + .017, half - .001], [rim + .021, half + .001], [rim + .024, half - .001]])],
      black: sides.map((s) => spin(box(.004, .012, half * .29, {bevel: 0}).rotateX(s * .53).translate(r - .006, 0, half * .76 * s), 54)),
    }),
    wheels: part(m, {
      silver: [barrel, spin(spoke, spokes), cylinder(bolt + .016, .048, {axis: 'z', seg: 36, chamfer: .008, at: [0, 0, face - .026]})],
      bright: turn([[lip - .002, face + .006], [lip + .007, face + .006], [lip + .01, face + .004]]),
    }),
    'tyre-valve': part(m, {
      black: rod([lip - .002, 0, face - .018], [lip - .032, 0, face + .008], .005).rotateZ(Math.PI / spokes),
      bronze: disc('z', .004, .012, [lip - .032, 0, face + .01]).rotateZ(Math.PI / spokes),
    }),
    'centre-cap': part(m, {steel: disc('z', .035, .009, [0, 0, face]), bright: disc('z', .028, .004, [0, 0, face + .004])}),
    'wheel-bolt': part(m, {
      steel: bolts(disc('z', .006, .067, [bolt, 0, face - .034], 0, 10)),
      bright: bolts(disc('z', .011, .012, [bolt, 0, face], 0, 6)),
    }),
  };
}

function hub(mini, rear, m) {
  const r = mini ? (rear ? .113 : .137) : .149;
  const h = mini ? .111 : .143;
  const blockAt = (dx, dy, z, w, l, d) => block(-r + dx, dy, z, w, l, d, .008).rotateZ(-.22);
  return {
    brakes: part(m, {
      cast: [disc('z', r, .024, [0, 0, -.014], .065, 42), disc('z', .068, .049, [0, 0, -.003], .047)],
      steel: disc('z', r - .008, .004, [0, 0, -.031], .066, 32),
      ...(!mini && {black: repeat(disc('z', .0025, .001, [0, 0, 0], 0, 6),
        many(24, (_, a) => [.093, .115, .136].map((rad, j) => ({at: [rad * Math.cos(a + j * .075), rad * Math.sin(a + j * .075), -.0019]}))).flat())}),
    }),
    hub: part(m, {steel: [disc('z', .046, .064, [0, 0, -.017]), disc('z', .03, .069, [0, 0, -.024])]}),
    caliper: part(m, {[mini ? 'silver' : 'rubber']: [
      blockAt(-.006, .02, -.012, .021, h, .084),
      sides.map((s) => blockAt(.023, .02, -.014 + .038 * s, .063, h, .017))],
    }),
    'brake-piston': part(m, {steel: mini
      ? disc('z', rear ? .017 : .024, .021, [-r + .023, .02, -.052], .013).rotateZ(-.22)
      : sides.map((s) => sides.map((q) => disc('z', .018, .016, [-r + .02, .02 + q * .025, -.014 + s * .04], .014).rotateZ(-.22)))}),
    'pad-backing': part(m, {steel: sides.map((s) => blockAt(.018, .02, -.014 + .031 * s, .038, h * .78, .005))}),
    'bleed-screw': part(m, {bright: (mini ? [-1] : sides).map((s) => {
      const stem = [-r + .016, .025 + h * .5, -.014 + .038 * s];
      return [disc('y', .004, .021, stem, .0015), disc('y', .006, .005, stem, .004, 6)].map((g) => g.rotateZ(-.22));
    })}),
    'caliper-bolt': part(m, {steel: sides.map((q) => [
      disc('z', .006, .045, [-r + .047, .02 + q * .046, -.073]),
      disc('z', .01, .009, [-r + .047, .02 + q * .046, -.095], 0, 6),
    ].map((g) => g.rotateZ(-.22)))}),
    'disc-screw': part(m, {silver: disc('z', mini ? .007 : .005, .014, [0, .054, .016], .002, 12)}),
    'bearing-seal': part(m, {rubber: sides.map((s) => disc('z', .039, .003, [0, 0, -.06 + .014 * s], .029))}),
    'speed-sensor': part(m, {black: [disc('x', .007, .041, [.043, .011, -.081]), block(.067, .011, -.081, .021, .014, .032)]}),
    'brake-pad': part(m, {bronze: sides.map((s) => blockAt(.018, .02, -.014 + .022 * s, .032, h * .73, .013))}),
    bearing: part(m, {bright: [disc('z', .04, .028, [0, 0, -.06], .031), disc('z', .029, .028, [0, 0, -.06], .022)]}),
    'brake-shield': part(m, {black: disc('z', r + .002, .003, [0, 0, -.064], .053, 36)}),
  };
}

function roadGear(c) {
  const {mini, axle, track, r, m, add, put, rolling, joints} = c;
  const wheelEnds = [false, true].map((rear) => ({...wheel(mini, r, rear, m), ...hub(mini, rear, m)}));
  const spins = new Set(['tyre', 'wheels', 'centre-cap', 'wheel-bolt', 'brakes', 'hub', 'tyre-valve', 'disc-screw']);
  // An illustrative Ackermann turn, using the pack's track and wheelbase. Positive is right.
  // Slider limits are chosen for visibility and do not describe either car's steering stops.
  const yaw = (steer, side) => {
    const inside = -steer * Math.PI / 6;
    const ratio = 1 + track[0] / (2 * axle) * Math.abs(Math.tan(inside));
    return steer * side >= 0 ? inside : Math.atan(Math.tan(inside) / ratio);
  };
  const shorten = (object, from, to, dy) => {
    object.scale.y = 1 - dy / (to - from);
    object.position.y = to * (1 - object.scale.y);
  };
  for (const rear of [0, 1]) {
    const x = rear ? -axle : axle;
    const put = (id, pieces) => c.put(axlePart(id, rear), pieces);
    const barX = x + (rear ? -.18 : .18);
    const barEnd = (s) => [x + (rear ? -.066 : .066), r - .032, s * (track[rear] / 2 - .172)];
    put('anti-roll-bar', {steel: pipe([barEnd(-1), [barX, r, -.437], [barX, r, .437], barEnd(1)], .012)});
    put('subframe', {steel: [
      sides.map((s) => block(x + s * .161, r - .104, 0, .069, .044, .834, .014)),
      sides.map((s) => block(x, r - .095, s * .364, .399, .064, .058, .016)),
    ]});
    for (const s of sides) {
      const z = track[rear] * s / 2;
      // Separate the clamps, rubber bushes and through bolts from the anti-roll bar.
      const clampZ = s * .357;
      put('arb-bush', {rubber: disc('z', .023, .042, [barX, r, clampZ], .012)});
      put('arb-clamp', {cast: [disc('z', .027, .035, [barX, r, clampZ], .023),
        block(barX, r - .026, clampZ, .078, .008, .035)]});
      put('subframe-bolt', {silver: sides.map((d) => [
        disc('y', .006, .092, [x + d * .161, r - .075, clampZ]),
        disc('y', .012, .011, [x + d * .161, r - .129, clampZ], 0, 6)])});
      const wheel = [];
      for (const [id, component] of Object.entries(wheelEnds[rear])) {
        const object = component.clone();
        object.position.set(x, r, z);
        object.scale.z = s;
        add(axlePart(id, rear), object);
        wheel.push(object);
        if (spins.has(id)) rolling.push(object);
      }
      const at = (dx, dy, inward) => [x + dx, r + dy, z - s * inward];
      const lower = at(0, -.083, .085);
      const upper = at(0, .078, .103);
      const upright = put('suspension', {steel: [rod(lower, upper, .035), rod(at(0, 0, .065), at(0, 0, .102), .021)]});
      const arm = put('control-arm', {cast: [sides.map((k) => rod(at(k * .175, -.082, .397), lower, .017)),
        rear && rod(at(.32, -.064, .178), lower, .02), rear && rod(at(-.111, .051, .338), at(0, .043, .107), .014)]});
      put('arm-bush', {rubber: sides.map((k) => disc('x', .032, .066, at(k * .175, -.082, .397), .009))});
      const ball = put('ball-joint', {silver: disc('y', .012, .066, lower)});
      const boot = put('ball-boot', {rubber: disc('y', .027, .033, lower, .012)});
      const hose = put('brake-hose', {rubber: pipe([at(-.114, .04, .06), at(-.172, .155, .176), at(-.099, .162, .248), at(-.053, .146, .291)], .005)});
      // A helical spring encircles the damper and its polished piston rod.
      const top = mini ? (rear ? .372 : .4) : .326;
      const p = (u) => at(-.044 * u, .039 + (top - .039) * u, .143 + u * .068);
      const damper = put('damper', {steel: rod(p(0), p(.65), .025)});
      const pistonRod = put('damper-rod', {silver: rod(p(.62), p(.95), .011)});
      const seat = put('spring-seat', {steel: rod(p(.32), p(.365), .069)});
      const bumpStop = put('bump-stop', {bronze: rod(p(.78), p(.92), .024)});
      const gaiter = put('damper-boot', {rubber: pipe([p(.525), p(.8)], (u) => .031 + .003 * Math.cos(7 * TAU * u), 28, 10)});
      put('strut-nut', {silver: disc('y', .015, .014, p(1.05), .007, 6)});
      const spring = put('spring', {black: pipe(many(61, (i) => {
        const a = i / 60 * TAU * 5;
        const [px, py, pz] = p(.36 + .57 * i / 60);
        return [px + .053 * Math.cos(a), py, pz + .053 * Math.sin(a)];
      }), .0075, 92, 6)});
      put('strut-top', {rubber: disc('y', .062, .022, p(1)), steel: rod(p(.93), p(1), .061)});
      const link = put('drop-link', {steel: rod(barEnd(s), p(.27), .007), rubber: [barEnd(s), p(.27)].map((pt) => disc('x', .013, .028, pt))});
      const pivot = new THREE.Vector3(...at(0, -.082, .397));
      joints.push((steer, dy) => {
        for (const piece of wheel) {
          piece.rotation.y = rear ? 0 : yaw(steer, s);
          piece.position.y = r + dy;
        }
        upright.position.y = ball.position.y = boot.position.y = dy;
        arm.rotation.x = -s * Math.atan2(dy, .397 - .085);
        arm.position.copy(pivot).applyQuaternion(arm.quaternion).negate().add(pivot);
        shorten(hose, r + .04, r + .146, dy);
        for (const item of [damper, spring, pistonRod, seat, bumpStop, gaiter]) shorten(item, p(0)[1], p(.93)[1], dy);
        const fraction = (.93 - .27) / .93;
        shorten(link, p(.27)[1], barEnd(s)[1], dy * fraction);
      });
    }
  }

  const drive = mini ? axle : -axle;
  const rack = axle - .134;
  const centre = [mini ? .303 : .33, mini ? .77 : .68, .338];
  put('steering', {
    cast: disc('z', .036, .856, [rack, r, 0]),
  });
  put('rack-boot', {
    rubber: sides.map((s) => pipe([[rack, r, .355 * s], [rack, r, .515 * s]], (u) => .023 + .006 * Math.cos(u * TAU * 8), 38)),
  });
  put('column', {cast: rod([rack, r, .34], [.54, .626, .338], .019), black: rod([.54, .626, .338], centre, .043)});
  const steeringWheel = put('handwheel', {cast: [disc('x', .065, .048, [0, 0, 0]), box(.026, .034, .31), block(0, -.103, 0, .028, .115, .045)],
    black: [new THREE.TorusGeometry(.158, .016, 8, 40).rotateY(Math.PI / 2), disc('x', .057, .026, [-.02, 0, 0])]});
  steeringWheel.position.set(...centre);
  joints.push((steer) => steeringWheel.rotation.set(steer * Math.PI, 0, -.3, 'ZXY'));
  for (const s of sides) {
    const tie = put('tie-rod', {steel: cylinder(.012, 1, {seg: 10})});
    const joint = put('tie-end', {black: disc('y', .021, .03, [0, 0, 0]), silver: disc('y', .008, .054, [0, 0, 0])});
    const start = new THREE.Vector3(), delta = new THREE.Vector3(), end = new THREE.Vector3();
    joints.push((steer, dy) => {
      start.set(rack, r, .416 * s - .08 * Math.sin(steer * Math.PI / 6));
      delta.set(-.08, -.031, -.076 * s).applyAxisAngle(up, yaw(steer, s));
      delta.add(end.set(axle, r + dy, track[0] * s / 2)).sub(start);
      joint.position.copy(start).add(delta);
      tie.position.copy(start).addScaledVector(delta, .5);
      tie.scale.y = delta.length();
      tie.quaternion.setFromUnitVectors(up, delta.normalize());
    });
    const inner = mini ? -.252 + s * .082 : s * .178;
    const outer = track[mini ? 0 : 1] * s / 2;
    const point = (end, direction, d) => [0, 0, end + direction * d];
    const ends = [[inner, s], [outer - .042 * s, -s]];
    const addRotating = (id, body) => {
      const group = part(m, body);
      group.position.set(drive, r, 0);
      add(id, group);
      rolling.push(group);
    };
    addRotating('shaft', {steel: [rod([0, 0, inner], [0, 0, outer], .018), block(.016, 0, (inner + outer) / 2, .006, .008, .021)]});
    addRotating('cv-joint', {cast: ends.map(([end, dir]) => disc('z', .055, .048, point(end, dir, .022)))});
    addRotating('cv-clamp', {bright: ends.map(([end, dir]) => [
      disc('z', .056, .007, point(end, dir, .043), .052),
      disc('z', .034, .007, point(end, dir, .148), .03)])});
    addRotating('cv-boot', {rubber: ends.map(([end, dir]) =>
      pipe([point(end, dir, .043), point(end, dir, .148)], (u) => .048 - .022 * u + .006 * Math.cos(u * TAU * 5), 24, 12))});
  }
}

// Draw the outer tangent between adjacent pulleys in the belt plane, then turn that plane
// towards the wing on the transverse engine or towards the bumper on the flat six.
function accessories(c, centres, origin, turn) {
  const {m, add} = c;
  const drive = {black: []};
  const main = c.mini ? 0 : 1;
  const items = c.mini ? ['pulley', 'compressor', 'alternator', 'water-pump']
    : ['water-pump', 'pulley', 'compressor', 'steering-pump', 'alternator'];
  const edge = centres.map(([x, y, r], i) => {
    const [a, b, R] = centres[(i + 1) % centres.length];
    return Math.atan2(b - y, a - x) - Math.acos((r - R) / Math.hypot(a - x, b - y));
  });
  centres.forEach(([x, y, r], i) => {
    const a = edge[i], start = edge[(i + edge.length - 1) % edge.length];
    const [u, v, R] = centres[(i + 1) % centres.length];
    const dx = u - x + (R - r) * Math.cos(a), dy = v - y + (R - r) * Math.sin(a);
    drive.black.push(box(Math.hypot(dx, dy), .006, .026).rotateZ(Math.atan2(dy, dx)).translate(x + r * Math.cos(a) + dx / 2, y + r * Math.sin(a) + dy / 2, 0));
    const wheel = part(m, {
      rubber: disc('z', r, .028, [0, 0, 0], r - .009, 32),
      steel: disc('z', r - .008, .022, [0, 0, 0]),
      silver: [disc('z', .012, .042, [0, 0, 0], 0, 6), block(r * .59, 0, .012, r * .39, .006, .004)],
    });
    const mount = new THREE.Group();
    mount.position.set(...origin);
    mount.rotation.y = turn;
    wheel.position.set(x, y, 0);
    mount.add(wheel);
    add(i === main ? 'pulley' : 'idler', mount);
    c.driven.push({wheel, ratio: (c.mini ? 1 : -1) * centres[main][2] / r});
    if (i !== main) {
      const radius = items[i] === 'alternator' ? .074 : r;
      const housing = part(m, {
        cast: [disc('z', radius, .103, [x, y, -.07]), disc('z', radius + .006, .009, [x, y, -.029], radius - .012)],
        steel: many(12, (_, angle) => box(.008, .019, .084).translate(0, radius - .007, -.07).rotateZ(angle).translate(x, y, 0)),
        bronze: disc('z', .02, .04, [x, y, -.121]),
      });
      housing.position.set(...origin);
      housing.rotation.y = turn;
      add(items[i], housing);
    }
    const arc = (a - start + TAU) % TAU;
    drive.black.push(lathe([[r - .003, -.013], [r + .003, -.013], [r + .003, .013], [r - .003, .013]], {axis: 'z', seg: 16, arc}).rotateZ(a).translate(x, y, 0));
  });
  const belt = part(m, drive);
  belt.position.set(...origin);
  belt.rotation.y = turn;
  add('belt', belt);
}

function transverse(c) {
  const {put, axle: a, r} = c;
  const x = a + .105;
  const ports = [+.253, +.16, +.067, -.026];
  put('engine', {
    cast: [block(x, .395, .112, .255, .289, .415, .029), ports.map((z) => disc('y', .054, .183, [x + .091, .39, z]))],
    steel: block(x, .283, .112, .258, .017, .411),
  });
  put('head', {cast: block(x, .55, .112, .299, .124, .446, .021)});
  put('sump', {cast: block(x, .243, .106, .227, .094, .356, .018), steel: block(x, .205, .096, .219, .052, .315, .016)});
  put('oil-cap', {black: disc('y', .037, .022, [x - .066, .689, -.033]), rubber: block(x - .066, .701, -.033, .057, .01, .016)});
  put('valve-cover', {
    cast: block(x, .638, .112, .246, .079, .441, .024),
    steel: block(x, .603, .112, .276, .016, .441),
    rubber: block(x, .676, .119, .154, .027, .373),
    silver: [many(5, (i) => block(x + .036, .689, .118 + (i - 2) * .022, .039, .006, .008, .001)),
      sides.map((s) => ports.map((z) => disc('y', .008, .012, [x + s * .094, .677, z], 0, 6)))],
  });
  put('coil', {black: block(x - .123, .623, .033, .11, .092, .12),
    rubber: sides.map((a) => sides.map((b) => disc('y', .013, .036, [x - .123 + .022 * a, .676, .033 + .023 * b])))});
  put('ignition-wiring', {black: ports.map((z, i) => pipe([[x, .683, z], [x - .062, .716, z],
    [x - .143, .707, .033 + z * .285], [x - .123 + (i % 2 ? .022 : -.022), .685, .033 + (i < 2 ? .023 : -.023)]], .007))});
  put('dipstick', {amber: disc('x', .022, .007, [x + .164, .603, .282], .014),
    steel: pipe([[x + .164, .588, .282], [x + .162, .463, .286], [x + .092, .221, .223]], .004)});
  put('intake', {black: [block(x + .185, .455, .121, .108, .123, .338, .026),
    ports.map((z) => pipe([[x + .103, .546, z], [x + .19, .573, z], [x + .231, .526, z], [x + .204, .442, z]], .026))]});
  put('air-box', {black: block(a + .192, .521, -.347, .255, .146, .205, .017)});
  put('air-lid', {rubber: [block(a + .192, .637, -.347, .264, .052, .219, .014),
    many(8, (i) => block(a + .188, .667, -.424 + i * .022, .205, .011, .009, .002))]});
  put('intake-hose', {rubber: pipe([[a + .205, .588, -.265], [a + .297, .574, -.197], [a + .282, .479, -.107]],
    (u) => .042 + .003 * Math.cos(TAU * u * 10), 53, 12)});
  put('throttle', {cast: disc('z', .049, .08, [x + .182, .455, -.079], .035), bronze: disc('z', .034, .005, [x + .182, .455, -.08])});
  put('fuel-rail', {cast: disc('z', .014, .397, [x + .126, .516, .11])});
  put('injector', {silver: ports.map((z) => rod([x + .126, .516, z], [x + .065, .532, z], .012)),
    black: ports.map((z) => block(x + .12, .53, z, .024, .023, .019))});
  put('spark-plug', {bright: ports.map((z) => disc('y', .006, .074, [x, .603, z])),
    steel: ports.map((z) => disc('y', .01, .022, [x, .573, z], 0, 6))});
  put('differential', {cast: disc('z', .099, .167, [a, r, -.252])});
  put('gearbox', {
    cast: [lathe([[.01, -.48], [.076, -.48], [.097, -.429], [.124, -.359], [.124, -.253], [.163, -.177], [.163, -.103], [.01, -.103]], {axis: 'z'}).translate(x, .36, 0),
      many(5, (i) => block(x, .432, -.388 + .031 * i, .171, .118, .009))],
    steel: disc('z', .087, .022, [x, .36, -.472]),
    silver: many(8, (_, t) => disc('z', .01, .03, [x + .144 * Math.cos(t), .36 + .144 * Math.sin(t), -.132], 0, 6)),
  });
  accessories(c, [[0, 0, .071], [.113, .118, .041], [.035, .221, .055], [-.111, .134, .038]], [x, .339, .368], 0);
  const tail = .51;
  put('manifold', {bronze: ports.map((z) => pipe([[x - .129, .536, z], [x - .225, .496, z], [a - .173, .391, z * .66], [a - .229, .301, .115]], .019))});
  put('catalyst', {bronze: rod([a - .227, .307, .115], [a - .31, .186, .102], .071)});
  put('exhaust', {steel: [pipe([[a - .302, .206, .103], [.693, .166, .022], [.014, .164, .022], [-.716, .167, .07], [-1.013, .217, .375], [-1.344, .224, tail]], .026, 34)]});
  put('silencer', {cast: [disc('x', .059, .483, [.145, .165, .023]), disc('x', .096, .364, [-1.452, .224, tail]), sides.map((s) => disc('x', .098, .012, [-1.452 + s * .136, .224, tail]))]});
  put('tailpipe', {bright: disc('x', .035, .184, [-1.678, .205, tail], .03),
    black: disc('x', .03, .005, [-1.728, .205, tail]),
  });
}

function boxer(c) {
  const {put, axle, r} = c;
  const x = -axle - .492;
  const ports = (s, f) => many(3, (i) => f(x + (i - 1) * .122 + s * .012, i));
  put('engine', {
    cast: [block(x, .342, 0, .474, .321, .289, .027), sides.map((s) => ports(s, (p) => disc('z', .084, .225, [p, .336, s * .19])))],
  });
  put('sump', {
    cast: block(x, .195, 0, .364, .084, .306, .018),
    silver: sides.map((s) => many(7, (i) => block(x + (i - 3) * .046, .155, s * .068, .008, .019, .124, .002))),
    steel: block(x, .227, 0, .378, .024, .314),
  });
  for (const s of sides) {
    put('head', {cast: block(x, .347, s * .328, .442, .238, .133, .025)});
    put('valve-cover', {cast: block(x, .347, s * .405, .418, .189, .056, .014),
      steel: block(x, .35, s * .424, .407, .081, .029)});
    put('coil', {silver: ports(s, (p) => disc('z', .045, .047, [p, .366, .431 * s])),
      black: ports(s, (p) => block(p, .351, .449 * s, .073, .05, .03))});
    put('ignition-wiring', {black: ports(s, (p) => pipe([[p, .357, s * .457], [p, .403, s * .463], [x - .164, .429, s * .429]], .006))});
    put('fuel-rail', {silver: disc('x', .014, .398, [x, .476, .265 * s])});
    put('injector', {silver: ports(s, (p) => rod([p, .476, .265 * s], [p, .436, .299 * s], .012)),
      black: ports(s, (p) => block(p, .481, .248 * s, .029, .026, .025))});
    put('spark-plug', {bright: ports(s, (p) => disc('z', .006, .074, [p, .336, .258 * s])),
      steel: ports(s, (p) => disc('z', .01, .023, [p, .336, .248 * s], 0, 6))});
  }
  put('dipstick', {amber: disc('x', .024, .009, [x - .249, .627, .373], .016),
    steel: pipe([[x - .249, .608, .373], [x - .177, .447, .241], [x - .105, .172, .04]], .004)});
  put('oil-cap', {amber: [disc('y', .038, .021, [x - .231, .67, .449]), block(x - .231, .685, .449, .057, .01, .017)],
    rubber: pipe([[x - .231, .65, .449], [x - .135, .564, .413], [x - .087, .457, .197]], .022)});
  put('intake', {
    rubber: sides.map((s) => [block(x, .561, s * .185, .398, .096, .111, .027),
      ports(s, (p) => pipe([[p, .543, s * .158], [p, .589, s * .233], [p, .556, s * .31], [p, .446, s * .33]], .039, 18, 12))]),
    black: sides.map((s) => disc('z', .046, .339, [x + .104 * s, .569, 0])),
  });
  put('air-box', {rubber: block(x - .244, .529, .163, .191, .088, .362, .023)});
  put('air-lid', {black: [block(x - .244, .609, .163, .19, .029, .36, .012),
    many(8, (i) => block(x - .247, .626, .032 + .036 * i, .135, .013, .015))]});
  put('intake-hose', {black: pipe([[x - .121, .574, 0], [x - .194, .62, -.073], [x - .285, .611, -.019],
    [x - .262, .568, .064]], (u) => .042 + .004 * Math.cos(u * TAU * 12), 61, 12)});
  put('throttle', {silver: disc('x', .053, .065, [x - .127, .574, 0], .044), bronze: disc('x', .043, .005, [x - .127, .574, 0])});
  put('differential', {cast: disc('z', .109, .355, [-axle, r, 0]), steel: sides.map((s) => disc('z', .072, .046, [-axle, r, .178 * s]))});
  put('gearbox', {
    cast: [lathe([[.01, -.257], [.168, -.257], [.168, -.204], [.122, -.098], [.122, .193], [.092, .399], [.058, .52], [.01, .52]], {axis: 'x'}).translate(-axle, r, 0),
      many(8, (i) => disc('x', .13 - Math.max(i - 3, 0) * .008, .011, [-axle + .09 + i * .041, r, 0]))],
  });
  accessories(c, [[-.151, .023, .046], [0, .016, .075], [.19, .046, .051], [.147, .153, .048], [-.103, .157, .041]], [x - .26, .32, 0], -Math.PI / 2);
  put('manifold', {bronze: sides.map((s) => ports(s, (p, i) => pipe([[p, .267, .337 * s], [p, .177, (.291 + .045 * i) * s], [x + .14, .154, (.291 + .045 * i) * s], [x + .192, .182, s * .403]], .021)))});
  put('catalyst', {bronze: sides.map((s) => rod([x + .187, .179, s * .403], [x - .078, .184, s * .516], .056))});
  put('silencer', {cast: sides.map((s) => [block(x - .21, .333, .591 * s, .426, .222, .189, .041), sides.map((k) => block(x - .213 + k * .117, .333, .591 * s, .017, .227, .195))])});
  put('exhaust', {steel: sides.map((s) => pipe([[x - .073, .184, s * .514], [x - .184, .19, s * .591], [x - .268, .248, s * .591]], .03))});
  put('tailpipe', {bright: sides.map((s) => disc('x', .052, .242, [0, 0, 0], .047, 32).scale(1, .69, 1).translate(-2.108, .222, .505 * s)),
    black: sides.map((s) => disc('x', .047, .006, [0, 0, 0]).scale(1, .69, 1).translate(-2.185, .222, .505 * s)),
  });
}

function systems(c) {
  const {put, axle, r, mini} = c;
  const x = mini ? 1.666 : 1.816;
  const y = mini ? .432 : .343;
  const h = mini ? .379 : .273, w = mini ? .689 : .35;
  const fans = mini ? [0] : [-.51, .51];
  const fr = h * .44;
  for (const z of fans) {
    put('radiator', {
      steel: block(x, y, z, .042, h, w, .012),
      cast: many(19, (i) => block(x + .021, y + (i - 9) * h / 20, z, .004, .005, w - .045, 0)),
      black: sides.map((s) => block(x, y, z + s * w / 2, .062, h, .045)),
    });
    put('cooling', {black: disc('x', fr, .05, [x - .044, y, z], fr - .008, 36)});
    put('fan', {rubber: [disc('x', .038, .065, [x - .054, y, z]),
      many(9, (_, a) => box(.011, fr - .032, .041).rotateY(.4).translate(-.048, fr * .5, 0).rotateX(a).translate(x, y, z))]});
  }
  put('hoses', {rubber: sides.map((s) => mini
    ? pipe([[x, y + .126 * s, w * .5 * s], [1.533, y + .101 * s, .388 * s], [1.397, y + .05 * s, .237 * s]], .019)
    : pipe([[x, y, s * .358], [1.515, .208, s * .323], [.98, .164, s * .409], [-.94, .164, s * .409], [-1.449, .303, s * .283]], .018, 28))});

  // R50 Cooper battery under the bonnet. The 996 carries its battery near the front bulkhead.
  const bx = mini ? .896 : .977, bz = mini ? -.343 : 0;
  put('battery', {
    black: [block(bx, .591, bz, .175, .177, .289, .009), block(bx, .686, bz, .185, .03, .298)],
    rubber: [many(5, (i) => block(bx, .588, bz + (i - 2) * .045, .18, .128, .01)), block(bx, .703, bz, .101, .011, .093)],
  });
  put('battery-clamp', {steel: [block(bx, .518, bz, .208, .014, .318), block(bx + .094, .536, bz, .021, .022, .138)]});
  put('terminals', {
    cast: sides.map((s) => disc('y', .016, .021, [bx + .048, .708, bz + .103 * s])),
    red: block(bx + .05, .719, bz + .104, .06, .028, .051),
  });
  const fx = mini ? -.726 : 1.046, fy = mini ? .317 : .346;
  const fw = mini ? .397 : .442, fh = mini ? .163 : .291, fd = mini ? .938 : .715;
  put('fuel', {
    rubber: [roundedBlock(fw, fh, fd, {at: [fx, fy, 0], radius: .076, bevel: .026}),
      roundedBlock(fw + .018, .014, fd + .023, {at: [fx, fy, 0], radius: .085})],
    black: sides.map((s) => block(fx, fy, s * .244, fw + .006, fh + .011, .058, .027)),
  });
  const pumpZ = mini ? .17 : 0;
  put('fuel-pump', {steel: [disc('y', .078, .021, [fx, fy + fh * .5, pumpZ]), disc('y', .038, fh * .92, [fx, fy, pumpZ])]});
  put('fuel-filter', {silver: mini ? [disc('y', .078, .021, [fx, fy + fh * .5, -.17]), disc('y', .062, .122, [fx, fy, -.17])]
    : [disc('x', .042, .145, [-.245, .22, -.055]), disc('x', .011, .179, [-.245, .22, -.055])]});
  put('filler-neck', {rubber: mini ? pipe([[fx, fy, -.362], [-.918, .514, -.506], [-1.106, .822, -.757]], .031)
    : pipe([[fx, fy, .282], [.897, .487, .503], [1.004, .784, .818]], .031),
  });

  const arch = [[r + .022, -.112], [r + .032, -.112], [r + .032, .112], [r + .022, .112], [r + .022, -.112]];
  put('floor', {black: [block(0, .225, 0, 1.664, .053, 1.382, .022), block(0, .271, 0, 1.556, .134, .188, .043)],
    steel: sides.map((s) => block(s * .469, .202, 0, .084, .048, 1.366, .011))});
  for (const s of sides) {
    put('sill', {steel: block(0, .237, .679 * s, 1.664, .089, .076, .019)});
    for (const end of sides) put('wheel-arch', {black: lathe(arch, {axis: 'z', arc: Math.PI}).rotateZ(Math.PI).translate(end * axle, r, .662 * s)});
  }
  put('firewall', {steel: [block(.729, .474, 0, .077, .509, 1.276, .031), block(-.852, .483, 0, .097, .418, 1.052, .029)]});
  put('luggage-floor', {tyre: mini ? block(-1.215, .466, 0, .763, .052, 1.05) : block(1.467, .091, 0, .379, .058, .83)});
}

// The filters and fill points are individually pickable in the workshop. The 996's engine
// service points sit behind the rear axle, while its battery and pollen filter are up front.
function serviceParts(c) {
  const {mini, put, axle, m, add} = c;
  const x = mini ? axle + .105 : -axle - .492;
  const [ox, oy, oz] = mini ? [x - .168, .454, -.047] : [x + .152, .215, -.209];
  put('oil-housing', {black: [disc('y', .05, .106, [ox, oy, oz], .044),
    disc('y', .05, .012, [ox, oy + (mini ? .052 : -.052), oz]),
    disc('y', .026, .023, [ox, oy + (mini ? .062 : -.062), oz], 0, mini ? 6 : 14)],
    cast: disc('y', .058, .022, [ox, oy + (mini ? -.052 : .052), oz], .025)});
  put('oil-filter', {amber: many(28, (_, t) => box(.021, .085, .003, {bevel: 0}).translate(.029, 0, 0).rotateY(t).translate(ox, oy, oz)),
    rubber: sides.map((s) => disc('y', .041, .005, [ox, oy + s * .044, oz], .015))});
  const plugY = mini ? .177 : .146;
  put('oil-plug', {steel: [disc('y', .012, .01, [x, plugY, .005], mini ? 0 : .005, mini ? 6 : 18),
    disc('y', .009, .016, [x, plugY + .013, .005])], bronze: disc('y', .014, .002, [x, plugY + .005, .005], .009)});
  put('oil-pump', {cast: disc(mini ? 'z' : 'x', .056, .038, mini ? [x, .326, .31] : [x - .191, .244, 0]),
    steel: pipe([[x, .228, -.074], [x, .235, .014], mini ? [x, .326, .31] : [x - .191, .244, 0]], .009)});
  for (const s of sides) {
    const mount = mini ? [x - .083, .423, s * .433] : [x - .233, .418, s * .408];
    put('engine-mount', {rubber: disc('y', .048, .065, mount), steel: disc('y', .011, .112, mount)});
  }
  const [fx, fy, fz, length, width] = mini ? [axle + .192, .602, -.347, .236, .191] : [x - .244, .584, .163, .166, .337];
  put('air-filter', {
    amber: many(31, (i) => block(fx, fy, fz + (i - 15) * (width - .015) / 30, length, .017, .003, .001)),
    rubber: sides.map((s) => [block(fx + length * s / 2, fy, fz, .009, .022, width),
      block(fx, fy, fz + width * s / 2, length, .022, .009)]),
  });

  const [tx, ty, tz] = mini ? [.982, .602, .129] : [x - .129, .579, -.395];
  put('coolant-tank', {silver: [roundedBlock(.194, .14, .153, {radius: .039, at: [tx, ty, tz]}),
    block(tx, ty, tz, .202, .007, .157), disc('y', .032, .026, [tx, ty + .078, tz])],
    rubber: pipe([[tx, ty, tz], [tx + .116, ty - .031, tz], [x, .432, tz * .5]], .009)});
  put('coolant-cap', {black: disc('y', .037, .025, [tx, ty + .1, tz], 0, 12), amber: disc('y', .012, .004, [tx, ty + .114, tz])});
  const therm = mini ? [x + .03, .505, -.136] : [x - .206, .268, -.221];
  put('thermostat', {cast: disc('z', .041, .065, therm), rubber: disc('x', .026, .084, therm)});
  const [px, py, pz] = mini ? [.922, .49, -.09] : [x - .075, .557, .028];
  put('steering-fluid', {black: [disc('y', .055, .12, [px, py, pz]), disc('y', .036, .034, [px, py + .068, pz], 0, 12)]});
  if (mini) put('steering-pump', {cast: disc('y', .061, .141, [axle - .257, .312, -.136]),
    black: disc('y', .071, .048, [axle - .257, .246, -.136])});
  const [cx, cy, cz] = mini ? [.562, .424, -.341] : [.881, .707, -.397];
  put('cabin-filter', {silver: many(33, (i) => block(cx + (i - 16) * .006, cy, cz, .003, .038, .286)),
    rubber: sides.map((s) => [block(cx + .103 * s, cy, cz, .009, .043, .296), block(cx, cy, cz + s * .146, .212, .043, .008)])});
  put('blower', {black: disc('y', .071, .114, [.643, .553, -.203]), rubber: disc('y', .081, .034, [.643, .611, -.203])});
  const wx = mini ? 1.563 : 1.353;
  put('washer', {silver: [block(wx, .485, -.547, .108, .216, .145, .024),
    pipe([[wx, .513, -.527], [wx - .055, .612, -.497], mini ? [wx - .116, .689, -.472] : [.99, .699, -.533]], .018)],
    black: disc('y', .035, .013, mini ? [wx - .116, .689, -.472] : [.99, .699, -.533])});
  const mx = mini ? .832 : .825, my = mini ? .592 : .539;
  put('servo', {black: disc('x', .114, .086, [mx, my, .347])});
  put('master-cylinder', {cast: [disc('x', .031, .167, [mx + .11, my, .347]), disc('x', .063, .024, [mx + .051, my, .347])]});
  put('brake-fluid', {silver: block(mx + .126, my + .075, .347, .12, .084, .094, .017)});
  put('brake-cap', {black: disc('y', .031, .024, [mx + .143, my + .126, .347])});
  // Schematic two-circuit supply and four hard lines to the flexible hoses.
  const ax = mini ? 1.081 : 1.069, ay = mini ? .517 : .498, az = mini ? .481 : -.442;
  put('abs-block', {cast: block(ax, ay, az, .099, .078, .123, .008),
    steel: disc('x', .035, .092, [ax + .085, ay, az])});
  put('abs-module', {black: block(ax - .072, ay, az, .048, .092, .135, .009),
    rubber: block(ax - .11, ay, az, .035, .056, .096)});
  put('brake-line', {bronze: [
    sides.map((s) => pipe([[mx + .115 + s * .028, my, .316], [mx + .106 + s * .025, my - .029, .273],
      [ax + s * .024, ay + .092, az * .8], [ax + s * .024, ay + .039, az - .045]], .003)),
    sides.map((s) => [0, 1].map((rear) => {
      const dx = rear ? .022 : -.022;
      return pipe([[ax + dx, ay + .039, az + s * .019], [ax + dx, ay + .065, az + s * .021],
        [.786, .37, .388 * s], [.647, .219, s * (.452 + dx)], [rear ? -.88 : .857, .219, s * (.452 + dx)],
        [(rear ? -axle : axle) - .053, c.r + .146, s * (c.track[rear] / 2 - .291)]], .003, 28);
    })),
  ]});
  const [bx, by, bz] = mini ? [.963, .593, -.537] : [.571, .342, .596];
  put('fuse-box', {black: block(bx, by, bz, .234, .097, .112, .015),
    red: many(5, (i) => block(bx + (i - 2) * .033, by + .043, bz, .019, .016, .045))});
  put('starter', {cast: mini ? disc('z', .049, .171, [x - .151, .385, -.183]) : disc('x', .054, .173, [x + .288, .472, .068]),
    steel: mini ? disc('z', .024, .126, [x - .199, .422, -.197]) : disc('x', .025, .135, [x + .306, .519, .108])});
  for (const [id, d, radius] of [['flywheel', 0, .144], ['clutch', .033, .114]]) {
    const spin = part(m, {steel: disc('z', radius, .023, [0, 0, 0], .025),
      silver: many(8, (_, a) => disc('z', .009, .032, [.83 * radius * Math.cos(a), .83 * radius * Math.sin(a), 0], 0, 6))});
    const mount = new THREE.Group();
    mount.position.set(...(mini ? [x, .339, -.121 - d] : [x + .256 + d, .336, 0]));
    if (!mini) mount.rotation.y = Math.PI / 2;
    mount.add(spin);
    add(id, mount);
    c.driven.push({wheel: spin, ratio: 1});
  }
  const sensors = mini ? [[axle - .228, .326, .161], [axle - .341, .203, .101]]
    : sides.flatMap((s) => [[x + .183, .184, s * .43], [x - .087, .218, s * .522]]);
  put('oxygen-sensor', {bronze: sensors.map((p) => disc('y', .012, .038, p, 0, 6)),
    silver: sensors.map((p) => disc('y', .008, .074, p))});
}

export function buildGear(spec, add) {
  const mini = spec.id === 'r50';
  const m = finishes(mini);
  const c = {
    mini, m, add, transmission: spec.transmission, rolling: [], driven: [], joints: [],
    put(id, pieces) {
      const object = part(m, pieces);
      add(id, object);
      return object;
    },
    axle: spec.wheelbase / 2, track: [spec.track, spec.rearTrack ?? spec.track], r: spec.radius,
  };
  roadGear(c);
  if (mini) transverse(c);
  else boxer(c);
  systems(c);
  cabin(c);
  serviceParts(c);
  engineDetail(c);
  cabinDetail(c);
  bodyDetail(c);
  electricalDetail(c);
  thermalDetail(c);
  fuelDetail(c);
  const transmission = transmissionDetail(c);
  const chains = timingDetail(c);
  const cycle = powerUnit(c, spec.engineMotion);
  function pose(crank, wheels, steer, travel = 0) {
    cycle(crank);
    chains(crank);
    transmission(crank, wheels);
    for (const {wheel, ratio} of c.driven) wheel.rotation.z = crank * ratio;
    for (const o of c.rolling) o.rotation.z = -wheels;
    if (steer !== undefined) for (const update of c.joints) update(steer, travel);
  }
  pose(0, 0, 0, 0);
  return pose;
}

// Both cutaways have right-hand drive. Round vents and a central silver dial distinguish the
// hatch. Five instruments under a low binnacle face the driver in the coupé.
function cabin({mini, put}) {
  const floor = mini ? .421 : .368;
  const dash = mini ? .772 : .695;
  const trim = {black: [], leather: [], rubber: [], silver: []};
  const {black, leather, rubber, silver} = trim;
  // Hide the luggage well and the rear engine bay below the base of the backlight.
  if (mini) rubber.push(block(-1.316, .873, 0, .565, .029, 1.312, .012));
  else {
    rubber.push(box(.743, .049, 1.38, {bevel: .019}).rotateZ(-.124).translate(-1.224, .738, 0),
      block(-.909, .555, 0, .067, .317, 1.342, .018));
  }
  for (const s of sides) {
    const z = s * .338;
    const seatBack = (x, y, depth, h, w, offset = 0) =>
      box(depth, h, w, {bevel: .035}).rotateZ(.192).translate(x, y + floor, z + offset);
    const seat = {black: [], leather: [], inset: [], silver: [], red: []};
    const {black, leather, inset, silver, red} = seat;
    leather.push(block(.026, floor, z, .489, .112, .472, .043), seatBack(-.186, .292, .117, .599, .427));
    inset.push(block(.047, floor + .046, z, .383, .041, .285, .019), seatBack(-.143, .292, .065, .447, .272));
    for (const t of sides) {
      const edge = t * .188;
      leather.push(block(.034, floor + .039, z + edge, .417, .114, .094, .039), seatBack(-.132, .256, .149, .477, .092, edge));
      black.push(block(.025, (floor + .205) / 2, z + edge * .74, .441, floor - .233, .049),
        disc('z', .037, .018, [-.164, floor + .018, z + t * .24]));
      silver.push(disc('y', .008, .104, [-.241, floor + .601, z + t * .074], 0, 10));
    }
    leather.push(seatBack(-.239, .679, mini ? .12 : .134, mini ? .168 : .205, .257));
    red.push(block(.023, floor + .074, s * .097, .053, .034, .031));
    put('seats', seat);
    // Rear cushions nest between the rear arches, higher and deeper in the hatch.
    const back = mini ? -.951 : -.852;
    const rearY = mini ? .477 : .439;
    const rearZ = mini ? z : .268 * s;
    put('rear-seats', {leather: [block(back + .171, rearY, rearZ, .424, .126, mini ? .619 : .42, .044),
      box(.106, mini ? .524 : .411, mini ? .62 : .437, {bevel: .041}).rotateZ(.22).translate(back, rearY + .217, rearZ),
      block(back - .064, rearY + (mini ? .53 : .436), rearZ, .105, .127, .213, .037)],
      inset: block(back + .197, rearY + .063, rearZ, .303, .039, .281, .018)});
    rubber.push(block(.031, .566, s * .686, 1.137, mini ? .575 : .449, .047, .022));
    trim.leather.push(block(.021, .562, s * .639, .612, .069, .081, .028));
    trim.silver.push(block(.224, .658, s * .644, .149, .036, .048, .015));
  }
  // Dashboard, gear lever and handbrake.
  black.push(block(.292, .376, 0, .477, .163, .189, .029), block(.014, .335, 0, .691, .112, .174, .023),
    block(.601, dash + .059, 0, .242, .105, 1.31, .047), block(.537, dash - .157, 0, .187, .245, .228, .023));
  put('gear-lever', {black: [disc('y', .048, .032, [.187, .462, 0]), disc('y', .032, .047, [.187, .553, 0])],
    silver: [disc('y', .014, .099, [.187, .51, 0]), disc('y', .023, .004, [.187, .578, 0])]});
  put('handbrake', {black: rod([-.194, .414, .047], [.014, .46, .047], .019)});
  silver.push(
    sides.map((s) => rod([.403, .428, s * .103], [.478, dash - .052, s * .103], mini ? .018 : .009)));
  rubber.push(block(.601, dash - .053, 0, .212, .147, 1.291, .034),
    many(3, (i) => disc('x', .023, .024, [.441, dash - .187, (i - 1) * .069])));
  (mini ? silver : leather).push(block(.513, dash, 0, .076, .137, 1.263, .031));
  const instruments = {silver: [], bright: [], black: [], red: []};
  const gauge = (x, y, z, r, light) => {
    const {silver, bright, black, red} = instruments;
    silver.push(disc('x', r, .043, [x, y, z], r - .008, 32));
    (light ? bright : black).push(disc('x', r - .007, .034, [x, y, z], 0, 32));
    (light ? black : bright).push(many(13, (i) =>
      box(.002, r * .12, .003, {bevel: 0}).translate(-.018, r * .696, 0).rotateX((i - 6) * .393).translate(x, y, z)));
    red.push(rod([x - .021, y, z], [x - .021, y + r * .31, z - r * .576], .0025, 6));
  };
  if (mini) {
    gauge(.456, dash + .026, 0, .103, true);
    gauge(.439, dash + .077, .338, .063, true);
    for (const z of [-.555, -.181, .181, .555]) {
      silver.push(disc('x', .057, .037, [.465, dash, z], .048));
      black.push(disc('x', .049, .032, [.465, dash, z]));
      rubber.push(many(4, (i) => block(.448, dash + (i - 1.5) * .019, z, .005, .005, .065, 0)));
    }
  } else {
    black.push(block(.543, dash + .061, .338, .184, .187, .492, .069));
    for (let i = -2; i <= 2; i++) gauge(.423 + .007 * Math.abs(i), dash + .068 - .014 * Math.abs(i), .338 + .092 * i, .069 - .014 * Math.abs(i), false);
    for (const z of [-.546, -.159, .159, .56]) black.push(block(.467, dash, z, .019, .066, .081));
  }
  put('instrument', instruments);
  put('interior', trim);
}
