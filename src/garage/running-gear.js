// Illustrative cutaways, in metres. +x faces forward and +z is the right of the car.
// Only the vehicle envelope, track, wheelbase and tyres set a scale. Clearances, castings, routings,
// trims and finishes are drawn for recognition, never used as workshop dimensions or part references.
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
  const rimGeo = {
    tyre: [turn(tread), turn([[rim + .017, half - .001], [rim + .021, half + .001], [rim + .024, half - .001]])],
    // Raised shoulder blocks on both sides of the tread.
    black: sides.map((s) => spin(box(.004, .012, half * .29, {bevel: 0}).rotateX(s * .53).translate(r - .006, 0, half * .76 * s), 54)),
    silver: [barrel, spin(spoke, spokes), cylinder(bolt + .016, .048, {axis: 'z', seg: 36, chamfer: .008, at: [0, 0, face - .026]})],
    steel: [disc('z', .035, .009, [0, 0, face]), spin(disc('z', .012, .006, [bolt, 0, face - .001], 0, 12), nuts, Math.PI / nuts)],
    bright: [turn([[lip - .002, face + .006], [lip + .007, face + .006], [lip + .01, face + .004]]),
      disc('z', .028, .004, [0, 0, face + .004]), spin(disc('z', .008, .01, [bolt, 0, face], 0, 6), nuts, Math.PI / nuts)],
  };
  return part(m, rimGeo);
}

function hub(mini, rear, m) {
  const r = mini ? (rear ? .113 : .137) : .149;
  const caliper = block(-r + .017, .02, -.008, .066, mini ? .111 : .143, .078, .014).rotateZ(-.22);
  return part(m, {
    cast: [disc('z', r, .024, [0, 0, -.014], .065, 42), disc('z', .068, .049, [0, 0, -.003])],
    steel: [disc('z', .046, .064, [0, 0, -.017]), disc('z', r - .008, .004, [0, 0, -.031], .066, 32)],
    [mini ? 'silver' : 'rubber']: [caliper],
    black: [disc('z', .03, .069, [0, 0, -.024]), !mini && repeat(disc('z', .0025, .001, [0, 0, 0], 0, 6),
      many(24, (_, a) => [.093, .115, .136].map((rad, j) => ({at: [rad * Math.cos(a + j * .075), rad * Math.sin(a + j * .075), -.0019]}))).flat())],
  });
}

function roadGear(c) {
  const {mini, axle, track, r, m, add, put} = c;
  const wheels = [wheel(mini, r, false, m), wheel(mini, r, true, m)];
  const hubs = [hub(mini, false, m), hub(mini, true, m)];
  for (const s of sides) {
    const rolling = new THREE.Group(), brakes = new THREE.Group();
    const links = {steel: [], cast: [], rubber: [], black: [], silver: []};
    for (const rear of [0, 1]) {
      const x = rear ? -axle : axle, z = track[rear] * s / 2;
      const locate = (parent, src) => {
        const o = src.clone();
        o.position.set(x, r, z);
        o.scale.z = s;
        parent.add(o);
      };
      locate(rolling, wheels[rear]);
      locate(brakes, hubs[rear]);
      const at = (dx, dy, inward) => [x + dx, r + dy, z - s * inward];
      const lower = at(0, -.083, .085);
      for (const k of sides) {
        links.cast.push(rod(at(k * .175, -.082, .397), lower, .017));
        links.rubber.push(disc('x', .032, .066, at(k * .175, -.082, .397)));
      }
      links.steel.push(rod(lower, at(0, .078, .103), .035), rod(at(0, 0, 0), at(0, 0, .102), .032));
      if (rear) links.cast.push(rod(at(.32, -.064, .178), lower, .02), rod(at(-.111, .051, .338), at(0, .043, .107), .014));
      // A helical spring encircles the damper and its polished piston rod.
      const top = mini ? (rear ? .372 : .4) : .326;
      const p = (u) => at(-.044 * u, .039 + (top - .039) * u, .143 + u * .068);
      links.steel.push(rod(p(0), p(.65), .025), rod(p(.32), p(.365), .069), rod(p(.93), p(1), .061));
      links.silver.push(rod(p(.62), p(.95), .011));
      links.black.push(pipe(many(61, (i) => {
        const a = i / 60 * TAU * 5;
        const [px, py, pz] = p(.36 + .57 * i / 60);
        return [px + .053 * Math.cos(a), py, pz + .053 * Math.sin(a)];
      }), .0075, 92, 6));
      links.rubber.push(disc('y', .062, .022, p(1)));
    }
    add('wheels', rolling);
    add('brakes', brakes);
    add('suspension', part(m, links));
  }

  const drive = mini ? axle : -axle;
  const rack = axle - .134;
  const centre = [mini ? .303 : .33, mini ? .77 : .68, .338];
  const handwheel = (g) => g.rotateZ(-.3).translate(...centre);
  put('steering', {
    cast: [disc('z', .036, .856, [rack, r, 0]), rod([rack, r, .34], [.54, .626, .338], .019),
      handwheel(disc('x', .065, .048, [0, 0, 0])), handwheel(box(.026, .034, .31)), handwheel(block(0, -.103, 0, .028, .115, .045))],
    black: [rod([.54, .626, .338], centre, .043), handwheel(new THREE.TorusGeometry(.158, .016, 8, 40).rotateY(Math.PI / 2)),
      handwheel(disc('x', .057, .026, [-.02, 0, 0]))],
    rubber: sides.map((s) => pipe([[rack, r, .355 * s], [rack, r, .515 * s]], (u) => .023 + .006 * Math.cos(u * TAU * 8), 38)),
    steel: sides.map((s) => rod([rack, r, .416 * s], [axle - .08, r - .031, (track[0] / 2 - .076) * s], .012)),
  });
  // Each shaft starts at its own differential output. The MINI transmission sits off centre.
  const shafts = {steel: [], rubber: [], cast: []};
  for (const s of sides) {
    const inner = mini ? -.252 + s * .082 : s * .178;
    const outer = track[mini ? 0 : 1] * s / 2;
    shafts.steel.push(rod([drive, r, inner], [drive, r, outer], .018));
    for (const [end, direction] of [[inner, s], [outer - .042 * s, -s]]) {
      const point = (d) => [drive, r, end + direction * d];
      shafts.cast.push(disc('z', .055, .048, point(.022)));
      shafts.rubber.push(pipe([point(.043), point(.148)], (u) => .048 - .022 * u + .006 * Math.cos(u * TAU * 5), 24, 12));
    }
  }
  put('shaft', shafts);
}

// Draw the outer tangent between adjacent pulleys in the belt plane, then turn that plane
// towards the wing on the transverse engine or towards the bumper on the flat six.
function accessories(c, centres, origin, turn) {
  const {m, add} = c;
  const drive = {rubber: [], cast: [], steel: [], silver: [], black: []};
  const edge = centres.map(([x, y, r], i) => {
    const [a, b, R] = centres[(i + 1) % centres.length];
    return Math.atan2(b - y, a - x) - Math.acos((r - R) / Math.hypot(a - x, b - y));
  });
  centres.forEach(([x, y, r], i) => {
    const a = edge[i], start = edge[(i + edge.length - 1) % edge.length];
    const [u, v, R] = centres[(i + 1) % centres.length];
    const dx = u - x + (R - r) * Math.cos(a), dy = v - y + (R - r) * Math.sin(a);
    drive.black.push(box(Math.hypot(dx, dy), .006, .026).rotateZ(Math.atan2(dy, dx)).translate(x + r * Math.cos(a) + dx / 2, y + r * Math.sin(a) + dy / 2, 0));
    drive.rubber.push(disc('z', r, .028, [x, y, 0], r - .009, 32));
    drive.steel.push(disc('z', r - .008, .022, [x, y, 0]));
    drive.silver.push(disc('z', .012, .042, [x, y, 0], 0, 6));
    drive.cast.push(disc('z', r, .089, [x, y, -.062]));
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
    cast: [block(x, .395, .112, .255, .289, .415, .029), block(x, .55, .112, .299, .124, .446, .021),
      block(x, .638, .112, .246, .079, .441, .024), block(x, .243, .106, .227, .094, .356, .018),
      ports.map((z) => disc('y', .054, .183, [x + .091, .39, z]))],
    steel: [block(x, .603, .112, .276, .016, .441), block(x, .283, .112, .258, .017, .411), block(x, .205, .096, .219, .052, .315, .016)],
    rubber: [block(x, .676, .119, .154, .027, .373), disc('y', .037, .022, [x - .066, .684, -.033])],
    black: [block(x - .123, .623, .033, .11, .092, .12), ports.map((z) => pipe([[x, .683, z], [x - .062, .716, z], [x - .143, .687, .033 + z * .285], [x - .134, .65, .038]], .007))],
    silver: [many(5, (i) => block(x + .036, .689, .118 + (i - 2) * .022, .039, .006, .008, .001)),
      sides.map((s) => ports.map((z) => disc('y', .008, .012, [x + s * .094, .677, z], 0, 6)))],
    amber: [disc('x', .022, .007, [x + .164, .603, .282], .014)],
  });
  put('intake', {
    black: [block(x + .185, .455, .121, .108, .123, .338, .026),
      ports.map((z) => pipe([[x + .103, .546, z], [x + .19, .573, z], [x + .231, .526, z], [x + .204, .442, z]], .026)),
      block(a + .192, .535, -.347, .255, .175, .205, .017)],
    rubber: [block(a + .192, .637, -.347, .264, .052, .219, .014),
      many(8, (i) => block(a + .188, .667, -.424 + i * .022, .205, .011, .009, .002)),
      pipe([[a + .205, .588, -.265], [a + .297, .574, -.197], [a + .282, .479, -.107]], (u) => .042 + .003 * Math.cos(TAU * u * 10), 53, 12)],
    cast: [disc('z', .049, .08, [x + .182, .455, -.079]), disc('z', .014, .397, [x + .126, .516, .11])],
  });
  put('gearbox', {
    cast: [lathe([[.01, -.48], [.076, -.48], [.097, -.429], [.124, -.359], [.124, -.253], [.163, -.177], [.163, -.103], [.01, -.103]], {axis: 'z'}).translate(x, .36, 0),
      disc('z', .099, .167, [a, r, -.252]), many(5, (i) => block(x, .432, -.388 + .031 * i, .171, .118, .009))],
    steel: [disc('z', .166, .016, [x, .36, -.121]), disc('z', .087, .022, [x, .36, -.472])],
    silver: many(8, (_, t) => disc('z', .01, .03, [x + .144 * Math.cos(t), .36 + .144 * Math.sin(t), -.132], 0, 6)),
  });
  accessories(c, [[0, 0, .071], [.113, .118, .041], [.035, .221, .055], [-.111, .134, .038]], [x, .339, .368], 0);
  const tail = .51;
  put('exhaust', {
    bronze: [ports.map((z) => pipe([[x - .129, .536, z], [x - .225, .496, z], [a - .173, .391, z * .66], [a - .229, .301, .115]], .019)),
      rod([a - .227, .307, .115], [a - .31, .186, .102], .071)],
    steel: [pipe([[a - .302, .206, .103], [.693, .166, .022], [.014, .164, .022], [-.716, .167, .07], [-1.013, .217, .375], [-1.344, .224, tail]], .026, 34)],
    cast: [disc('x', .059, .483, [.145, .165, .023]), disc('x', .096, .364, [-1.452, .224, tail]), sides.map((s) => disc('x', .098, .012, [-1.452 + s * .136, .224, tail]))],
    bright: disc('x', .035, .184, [-1.678, .205, tail], .03),
    black: disc('x', .03, .005, [-1.728, .205, tail]),
  });
}

function boxer(c) {
  const {put, axle, r} = c;
  const x = -axle - .492;
  const ports = (s, f) => many(3, (i) => f(x + (i - 1) * .122 + s * .012, i));
  put('engine', {
    cast: [block(x, .342, 0, .474, .321, .289, .027), block(x, .195, 0, .364, .084, .306, .018),
      sides.map((s) => [ports(s, (p) => disc('z', .084, .225, [p, .336, s * .19])), block(x, .347, s * .328, .442, .238, .133, .025),
        block(x, .347, s * .405, .418, .189, .056, .014)])],
    silver: sides.map((s) => [ports(s, (p) => disc('z', .045, .047, [p, .366, .431 * s])),
      many(7, (i) => block(x + (i - 3) * .046, .155, s * .068, .008, .019, .124, .002))]),
    steel: [block(x, .227, 0, .378, .024, .314), sides.map((s) => block(x, .35, s * .424, .407, .081, .029))],
    black: sides.map((s) => ports(s, (p) => [block(p, .351, .449 * s, .073, .05, .03), pipe([[p, .357, s * .457], [p, .403, s * .463], [x - .164, .429, s * .429]], .006)])),
  });
  put('intake', {
    rubber: [sides.map((s) => [block(x, .561, s * .185, .398, .096, .111, .027),
      ports(s, (p) => pipe([[p, .543, s * .158], [p, .589, s * .233], [p, .556, s * .31], [p, .446, s * .33]], .039, 18, 12))]),
      block(x - .244, .552, .163, .191, .134, .362, .023)],
    black: [sides.map((s) => disc('z', .046, .339, [x + .104 * s, .569, 0])),
      pipe([[x - .121, .574, 0], [x - .194, .62, -.073], [x - .285, .611, -.019], [x - .262, .568, .064]], (u) => .042 + .004 * Math.cos(u * TAU * 12), 61, 12),
      many(8, (i) => block(x - .247, .621, .032 + .036 * i, .135, .013, .015))],
    silver: [disc('x', .053, .065, [x - .127, .574, 0]), sides.map((s) => disc('x', .014, .398, [x, .476, .265 * s]))],
  });
  put('gearbox', {
    cast: [lathe([[.01, -.257], [.168, -.257], [.168, -.204], [.122, -.098], [.122, .193], [.092, .399], [.058, .52], [.01, .52]], {axis: 'x'}).translate(-axle, r, 0),
      disc('z', .109, .355, [-axle, r, 0]), many(8, (i) => disc('x', .13 - Math.max(i - 3, 0) * .008, .011, [-axle + .09 + i * .041, r, 0]))],
    steel: [disc('x', .177, .022, [-axle - .236, r, 0]), sides.map((s) => disc('z', .072, .046, [-axle, r, .178 * s]))],
  });
  accessories(c, [[-.151, .023, .046], [0, -.031, .075], [.19, .046, .051], [.147, .153, .048], [-.103, .157, .041]], [x - .26, .32, 0], -Math.PI / 2);
  put('exhaust', {
    bronze: sides.map((s) => [ports(s, (p, i) => pipe([[p, .267, .337 * s], [p, .177, (.291 + .045 * i) * s], [x + .14, .154, (.291 + .045 * i) * s], [x + .192, .182, s * .403]], .021)),
      rod([x + .187, .179, s * .403], [x - .078, .184, s * .516], .056)]),
    cast: sides.map((s) => [block(x - .21, .333, .591 * s, .426, .222, .189, .041), sides.map((k) => block(x - .213 + k * .117, .333, .591 * s, .017, .227, .195))]),
    steel: sides.map((s) => pipe([[x - .073, .184, s * .514], [x - .184, .19, s * .591], [x - .268, .248, s * .591]], .03)),
    bright: sides.map((s) => disc('x', .052, .242, [0, 0, 0], .047, 32).scale(1, .69, 1).translate(-2.108, .222, .505 * s)),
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
  put('cooling', {
    steel: fans.map((z) => block(x, y, z, .042, h, w, .012)),
    cast: fans.map((z) => many(19, (i) => block(x + .021, y + (i - 9) * h / 20, z, .004, .005, w - .045, 0))),
    black: fans.map((z) => [disc('x', fr, .05, [x - .044, y, z], fr - .008, 36),
      sides.map((s) => block(x, y, z + s * w / 2, .062, h, .045))]),
    rubber: [fans.map((z) => [disc('x', .038, .065, [x - .054, y, z]),
      many(9, (_, a) => box(.011, fr - .032, .041).rotateY(.4).translate(-.048, fr * .5, 0).rotateX(a).translate(x, y, z))]),
      sides.map((s) => mini
        ? pipe([[x, y + .126 * s, w * .5 * s], [1.533, y + .101 * s, .388 * s], [1.397, y + .05 * s, .237 * s]], .019)
        : pipe([[x, y, s * .358], [1.515, .208, s * .323], [.98, .164, s * .409], [-.94, .164, s * .409], [-1.449, .303, s * .283]], .018, 28))],
  });

  // R50 Cooper battery under the bonnet. The 996 carries its battery near the front bulkhead.
  const bx = mini ? .896 : .977, bz = mini ? -.343 : 0;
  put('battery', {
    black: [block(bx, .591, bz, .175, .177, .289, .009), block(bx, .686, bz, .185, .03, .298)],
    rubber: [many(5, (i) => block(bx, .588, bz + (i - 2) * .045, .18, .128, .01)), block(bx, .703, bz, .101, .011, .093)],
    cast: sides.map((s) => disc('y', .016, .021, [bx + .048, .708, bz + .103 * s])),
    red: block(bx + .05, .719, bz + .104, .06, .028, .051),
  });
  const fx = mini ? -.726 : 1.046, fy = mini ? .317 : .346;
  const fw = mini ? .397 : .442, fh = mini ? .163 : .291, fd = mini ? .938 : .715;
  put('fuel', {
    rubber: [roundedBlock(fw, fh, fd, {at: [fx, fy, 0], radius: .076, bevel: .026}),
      roundedBlock(fw + .018, .014, fd + .023, {at: [fx, fy, 0], radius: .085})],
    black: sides.map((s) => block(fx, fy, s * .244, fw + .006, fh + .011, .058, .027)),
    steel: (mini ? [-.17, .17] : [0]).map((z) => disc('y', .078, .021, [fx, fy + fh * .5, z])),
  });

  const arch = [[r + .022, -.112], [r + .032, -.112], [r + .032, .112], [r + .022, .112], [r + .022, -.112]];
  put('floor', {
    black: [block(0, .225, 0, 1.664, .053, 1.382, .022), block(0, .271, 0, 1.556, .134, .188, .043),
      sides.map((s) => sides.map((end) => lathe(arch, {axis: 'z', arc: Math.PI}).rotateZ(Math.PI).translate(end * axle, r, .662 * s)))],
    steel: [sides.map((s) => [block(0, .237, .679 * s, 1.664, .089, .076, .019),
      block(s * .469, .202, 0, .084, .048, 1.366, .011)]),
      block(.729, .474, 0, .077, .509, 1.276, .031), block(-.852, .483, 0, .097, .418, 1.052, .029)],
    tyre: mini ? block(-1.215, .466, 0, .763, .052, 1.05) : block(1.467, .238, 0, .379, .058, .83),
  });
}

export function buildGear(spec, add) {
  const mini = spec.id === 'r50';
  const m = finishes(mini);
  const c = {
    mini, m, add, put: (id, pieces) => add(id, part(m, pieces)),
    axle: spec.wheelbase / 2, track: [spec.track, spec.rearTrack ?? spec.track], r: spec.radius,
  };
  roadGear(c);
  if (mini) transverse(c);
  else boxer(c);
  systems(c);
  cabin(c);
}

// Both cutaways have right-hand drive. Round vents and a central silver dial distinguish the
// hatch. Five instruments under a low binnacle face the driver in the coupé.
function cabin({mini, put}) {
  const floor = mini ? .421 : .368;
  const dash = mini ? .772 : .695;
  const trim = {black: [], leather: [], inset: [], rubber: [], silver: [], bright: [], red: []};
  const {black, leather, inset, rubber, silver, bright, red} = trim;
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
    // Rear cushions nest between the rear arches, higher and deeper in the hatch.
    const back = mini ? -.951 : -.852;
    const rearY = mini ? .477 : .439;
    const rearZ = mini ? z : .268 * s;
    leather.push(block(back + .171, rearY, rearZ, .424, .126, mini ? .619 : .42, .044),
      box(.106, mini ? .524 : .411, mini ? .62 : .437, {bevel: .041}).rotateZ(.22).translate(back, rearY + .217, rearZ),
      block(back - .064, rearY + (mini ? .53 : .436), rearZ, .105, .127, .213, .037));
    inset.push(block(back + .197, rearY + .063, rearZ, .303, .039, .281, .018));
    rubber.push(block(.031, .566, s * .686, 1.137, mini ? .575 : .449, .047, .022));
    leather.push(block(.021, .562, s * .639, .612, .069, .081, .028));
    silver.push(block(.224, .658, s * .644, .149, .036, .048, .015));
  }
  // Dashboard, gear lever and handbrake.
  black.push(block(.292, .376, 0, .477, .163, .189, .029), block(.014, .335, 0, .691, .112, .174, .023),
    disc('y', .048, .032, [.187, .462, 0]), disc('y', .032, .047, [.187, .553, 0]),
    rod([-.194, .414, .047], [.014, .46, .047], .019),
    block(.601, dash + .059, 0, .242, .105, 1.31, .047), block(.537, dash - .157, 0, .187, .245, .228, .023));
  silver.push(disc('y', .014, .099, [.187, .51, 0]), disc('y', .023, .004, [.187, .578, 0]),
    sides.map((s) => rod([.403, .428, s * .103], [.478, dash - .052, s * .103], mini ? .018 : .009)));
  rubber.push(block(.601, dash - .053, 0, .212, .147, 1.291, .034),
    many(3, (i) => disc('x', .023, .024, [.441, dash - .187, (i - 1) * .069])));
  (mini ? silver : leather).push(block(.513, dash, 0, .076, .137, 1.263, .031));
  const gauge = (x, y, z, r, light) => {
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
  put('interior', trim);
}
