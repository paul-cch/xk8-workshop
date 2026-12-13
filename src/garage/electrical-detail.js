// Illustrative power distribution and cabin equipment for the manual RHD cutaways.
// Cable paths show which assemblies meet. Lengths, branch points, relay positions,
// pin counts and colours must not be read as a wiring diagram or an installation guide.
import * as THREE from 'three';
import {box, cylinder, extrude, part, tube} from '../car/kit.js';
import {N} from '../i18n.js';

export const electricalLabels = {
  'battery-cover': N('Battery cover and catches'),
  'battery-earth': N('Battery earth lead'),
  'engine-earth': N('Engine earth strap'),
  'starter-feed': N('Battery cable to starter'),
  'starter-terminal': N('Starter solenoid terminals'),
  'starter-bolt': N('Starter mounting bolts'),
  'starter-armature': N('Starter armature and commutator'),
  'starter-brushes': N('Starter brush holder'),
  'starter-drive': N('Starter pinion and freewheel'),
  'alternator-lead': N('Alternator charging cable'),
  'alternator-bolt': N('Alternator mounting bolts'),
  'alternator-plug': N('Alternator connections'),
  'alternator-rotor': N('Alternator rotor'),
  'alternator-stator': N('Alternator stator and windings'),
  'alternator-regulator': N('Voltage regulator and brushes'),
  'alternator-rectifier': N('Alternator rectifier bridge'),
  'fuse-feed': N('Fuse box supply cable'),
  'relay-carrier': N('Relay carrier and relays'),
  'door-loom': N('Door wiring looms'),
  'dash-loom': N('Dashboard wiring loom'),
  'front-loom': N('Front lighting harness'),
  'rear-loom': N('Rear lighting harness'),
  'mirror-switch': N('Door mirror adjustment switch'),
  'power-socket': N('12 V power socket'),
  'seat-slide': N('Seat slide release levers'),
  'seat-release': N('Backrest release for rear access'),
  'seat-recline': N('Backrest angle controls'),
  'seat-heater': N('Seat heater elements, where fitted'),
  'seat-loom': N('Underseat wiring and connectors'),
  'heater-switch': N('Heated seat switches, where fitted'),
};
export const electricalFamilies = {
  battery: [
    'battery-cover', 'battery-earth', 'engine-earth', 'starter-feed',
    'starter-terminal', 'starter-bolt', 'starter-armature', 'starter-brushes',
    'starter-drive', 'alternator-lead', 'alternator-bolt', 'alternator-plug',
    'alternator-rotor', 'alternator-stator', 'alternator-regulator', 'alternator-rectifier',
    'fuse-feed', 'relay-carrier', 'door-loom', 'dash-loom',
    'front-loom', 'rear-loom',
  ],
  interior: [
    'mirror-switch', 'power-socket', 'seat-slide', 'seat-release',
    'seat-recline', 'seat-heater', 'seat-loom', 'heater-switch',
  ],
};

const sides = [-1, 1];
const row = (n, fn) => Array.from({length: n}, (_, i) => fn(i, i * 2 * Math.PI / n));
const block = (at, w, h, d, bevel = .002) => box(w, h, d, {at, bevel});
const disc = (x, y, z, r, d, inner = 0, seg = 18) => cylinder(r, d, {at: [x, y, z], inner, seg, axis: 'z'});
const cable = (points, r = .006, seg = 16) => tube(points, r, {seg, radial: 7});
const pattern = (n, fn) => row(n, (i, a) => fn(i).rotateZ(a));
const terminal = (at, axis = 'y') => cylinder(.012, .005, {axis, at, inner: .004, seg: 12});

// The starter and alternator share the local z axis. Turn the complete mounting
// frame for the rear engine so both ends of each cable follow the terminal studs.
function unit(c, centre) {
  const turn = c.mini ? 0 : -Math.PI / 2;
  const point = (x, y, z) => [centre[0] + (c.mini ? x : -z), centre[1] + y, centre[2] + (c.mini ? z : x)];
  function fit(id, pieces, ratio) {
    let body;
    if (ratio == null) body = c.put(id, pieces);
    else {
      const rotor = part(c.m, pieces);
      body = new THREE.Group();
      body.add(rotor);
      c.add(id, body);
      c.driven.push({wheel: rotor, ratio});
    }
    body.position.set(...centre);
    body.rotation.y = turn;
  }
  return {fit, point};
}

function starter(c, x) {
  const {mini} = c;
  const {fit, point} = unit(c, mini ? [x - .151, .385, -.183] : [x + .288, .472, .068]);
  // The solenoid can and motor housing already belong to the starter assembly.
  const [sx, sy, end] = mini ? [-.048, .037, -.077] : [.04, .047, -.0855];
  fit('starter-terminal', {
    black: [disc(sx, sy, end - .004, .024, .009),
      disc(sx, sy + .009, end - .016, .013, .015, .011)],
    bronze: [disc(sx, sy + .009, end - .014, .004, .027), disc(sx, sy - .011, end - .014, .003, .021)],
    silver: [disc(sx, sy + .009, end - .019, .008, .007, .004, 6), disc(sx, sy - .011, end - .016, .005, .005, .003, 6)],
  });
  const ear = mini ? .43 : -.55;
  const lugs = (fn) => sides.map((s) => fn(s * .062).rotateZ(ear));
  fit('starter-bolt', {
    cast: lugs((a) => block([a * .88, 0, .066], .043, .033, .018, .006)),
    steel: lugs((a) => disc(a, 0, .079, .005, .052)),
    bright: lugs((a) => disc(a, 0, .052, .009, .009, 0, 6)),
  });
  fit('starter-armature', {
    steel: [disc(0, 0, -.004, .006, .158), disc(0, 0, -.012, .028, .078),
      pattern(12, () => block([0, .029, -.012], .008, .007, .073))],
    bronze: [pattern(12, () => block([0, .028, -.012], .006, .006, .083).rotateZ(.26)),
      pattern(16, () => block([0, .015, -.067], .0054, .006, .02, .0006))],
  });
  fit('starter-brushes', {
    cast: [disc(0, 0, -.079, .043, .004, .013), pattern(4, () => block([0, .032, -.067], .015, .018, .017))],
    black: pattern(4, () => block([0, .023, -.067], .011, .01, .011)),
    bronze: pattern(4, () => cable([[.004, .038, -.067], [.011, .033, -.068], [.014, .024, -.076]], .0016, 5)),
  });
  // Retracted drive. The starter does not keep turning once the engine is running.
  fit('starter-drive', {
    steel: [disc(0, 0, .044, .024, .031, .006), disc(0, 0, .07, .012, .02, .006)],
    silver: [disc(0, 0, .03, .026, .005, .019),
      pattern(10, () => block([0, .013, .07], .005, .005, .019, .001))],
  });
  return point(sx, sy + .009, end - .015);
}

function charging(c, x) {
  const {mini} = c;
  // Mirroring accessories() in running-gear.js keeps the shaft coaxial with its
  // existing pulley. The rotor uses that pulley's ratio, the windings stay still.
  const {fit, point} = unit(c, mini ? [x + .035, .56, .298] : [x - .19, .477, -.103]);
  const claw = (s) => extrude([[-.013, -.022], [.013, -.022], [.003, .02], [-.003, .02]],
    .009, {axis: 'y', bevel: .001}).translate(0, .032, 0).rotateX(s < 0 ? Math.PI : 0);
  fit('alternator-rotor', {
    steel: [disc(0, 0, 0, .008, .132), sides.map((s) => disc(0, 0, s * .024, .041, .006, .008)),
      pattern(12, (i) => claw(i % 2 ? -1 : 1))],
    bronze: [disc(0, 0, 0, .031, .042, .009), sides.map((s) => disc(0, 0, -.05 + s * .005, .013, .007, .008))],
  }, mini ? .071 / .055 : -.075 / .041);
  fit('alternator-stator', {
    steel: [disc(0, 0, 0, .064, .046, .055), pattern(18, () => block([0, .051, 0], .009, .013, .045))],
    bronze: pattern(18, () => cable([[-.006, .051, -.024], [0, .051, -.032], [.006, .051, -.024],
      [.006, .051, .024], [0, .051, .032], [-.006, .051, .024], [-.006, .051, -.024]], .0027, 15)),
  });
  fit('alternator-regulator', {
    black: [block([0, .038, -.053], .052, .029, .026, .004), block([0, .025, -.05], .021, .024, .022)],
    silver: sides.map((s) => disc(s * .019, .038, -.067, .004, .006, 0, 6)),
    steel: sides.map((s) => block([0, .017, -.05 + s * .005], .009, .01, .006)),
  });
  // Two insulated heat sink plates with press-fit diodes.
  const arcs = sides.map((s) => s * 1.98);
  fit('alternator-rectifier', {
    cast: arcs.map((a) => block([0, .043, -.046], .058, .024, .009, .004).rotateZ(a)),
    black: arcs.map((a) => row(3, (i) => disc((i - 1) * .017, .043, -.054, .006, .01).rotateZ(a))),
    bronze: arcs.map((a) => row(3, (i) => disc((i - 1) * .017, .043, -.061, .002, .009).rotateZ(a))),
  });
  fit('alternator-plug', {
    black: [block([-.027, .032, -.074], .024, .02, .028), disc(.027, -.028, -.061, .014, .017)],
    bronze: [disc(.027, -.028, -.076, .004, .03), sides.map((s) => block([-.027 + s * .005, .032, -.089], .004, .008, .006, 0))],
    silver: disc(.027, -.028, -.08, .008, .007, .004, 6),
  });
  const lugs = (fn) => sides.map((s) => fn(s * .088).rotateZ(mini ? -.37 : .16));
  fit('alternator-bolt', {
    cast: lugs((a) => block([a * .93, 0, .027], .035, .029, .032, .006)),
    steel: lugs((a) => disc(a, 0, -.001, .004, .094)),
    silver: lugs((a) => disc(a, 0, .047, .008, .009, 0, 6)),
  });
  return point(.027, -.028, -.073);
}

function leads({mini, put}, starterPin, chargingPin) {
  const [x, z] = mini ? [.896, -.343] : [.977, 0];
  const positive = [x + .048, .708, z + .103], negative = [x + .048, .708, z - .103];
  const depth = mini ? .334 : .436;
  put('battery-cover', {
    black: [block([x, .746, z], .219, .012, depth, .006),
      sides.map((s) => block([x, .716, z + s * (depth / 2 - .005)], .213, .056, .009)),
      row(4, (i) => block([x, .752, z + (i - 1.5) * .038], .188, .005, .009))],
    rubber: sides.map((s) => mini ? block([x + .108 * s, .722, z], .014, .055, .041)
      : cylinder(.016, .017, {at: [x, .749, z + s * .175], seg: 16})),
    cast: sides.map((s) => mini ? block([x + .114 * s, .711, z], .008, .007, .034)
      : block([x, .758, z + s * .175], .023, .004, .005)),
  });
  const earth = [.75, .669, z - .129];
  put('battery-earth', {
    black: cable([negative, [x - .038, .719, z - .114], [x - .107, .695, z - .125], earth], .009),
    silver: [cylinder(.021, .011, {at: negative, inner: .015}), terminal(earth, 'x'),
      cylinder(.007, .019, {axis: 'x', at: earth, seg: 6})],
  });
  // The W10 earth comes off the mounting bracket. The flat six has a head-to-body strap.
  const braid = mini ? [[1.256, .453, .434], [1.259, .527, .47], [1.182, .607, .466], [1.177, .669, .502]]
    : [[-1.48, .454, .37], [-1.427, .505, .423], [-1.482, .534, .505], [-1.526, .553, .57]];
  put('engine-earth', {
    bronze: row(5, (i) => cable(braid.map(([a, b, d]) => [a + .003 * (i - 2), b, d]), .0019, 10)),
    silver: [terminal(braid[0]), terminal(braid.at(-1))],
  });
  const axis = mini ? 'z' : 'x';
  // The short transverse lead and long floor run meet different starter orientations.
  const path = mini ? [[1.02, .68, -.192], [1.091, .536, -.234], [1.103, .458, -.292]]
    : [[.856, .664, .148], [.758, .399, .173], [.548, .261, .109], [.08, .259, .105],
      [-.582, .263, .105], [-.844, .451, .173], [-1.103, .56, .204], [-1.229, .542, .135]];
  put('starter-feed', {
    red: cable([positive, ...path, starterPin], .009, mini ? 18 : 42),
    silver: terminal(starterPin, axis),
    ...(!mini && {black: block(path.at(-2), .073, .03, .054, .005)}),
  });
  const loop = mini ? [[1.134, .456, -.297], [1.101, .493, -.123], [1.105, .495, .21], [1.259, .509, .236]]
    : [[-1.238, .563, .081], [-1.418, .522, -.056], [-1.619, .524, -.097], [-1.711, .435, -.115]];
  put('alternator-lead', {
    rubber: cable([starterPin, ...loop, chargingPin], .007, 26),
    bronze: terminal(chargingPin, axis),
  });
  const fuse = mini ? [.963, .639, -.502] : [.665, .361, .596];
  put('fuse-feed', {
    black: cable([positive, ...(mini ? [[1.017, .715, -.254], [1.034, .671, -.434]]
      : [[.853, .669, .195], [.765, .571, .485], [.681, .501, .586]]), fuse], .007),
    red: block(fuse, .025, .028, .037),
  });
  // A representative group of plug-in relays, not a fuse or relay assignment chart.
  const relays = put('relay-carrier', {
    rubber: [block([0, 0, 0], .167, .015, .051), row(4, (i) => block([(i - 1.5) * .039, .035, 0], .032, .036, .032, .003))],
    steel: row(4, (i) => block([(i - 1.5) * .039, .013, 0], .035, .009, .035)),
    bright: row(4, (i) => block([(i - 1.5) * .039, .054, 0], .022, .002, .014, 0)),
  });
  if (mini) relays.position.set(.963, .639, -.579);
  else { relays.position.set(.59, .532, -.407); relays.rotation.x = Math.PI; }
}

function loom({mini, put}) {
  const y = mini ? .77 : .686;
  put('dash-loom', {
    black: [cable([-.63, -.36, -.11, .11, .36, .63].map((z) => [.626, y - .075 * Math.abs(z), z]), .012),
      cable([[.626, y, 0], [.588, y - .074, .026], [.463, y - .112, 0]], .006),
      cable([[.626, y, .338], [.531, y + .027, .338], [.452, y + .061, .338]], .005)],
    rubber: [block([.463, y - .112, 0], .025, .033, .059), block([.452, y + .061, .338], .027, .025, .041)],
  });
  for (const s of sides) {
    const pt = (x, y, z) => [x, y, z * s];
    const x = mini ? .602 : .68, flex = pt(x + .022, .602, .713);
    const end = pt(x - .074, .567, .741);
    put('door-loom', {
      black: [cable([pt(.626, y - .047, .63), pt(x + .042, .638, .676), flex], .008),
        cable([end, pt(.367, .483, .721), pt(.261, .454, .73), pt(.21, .514, .73)], .008),
        cable([pt(.367, .483, .721), pt(-.099, .412, .718), pt(-.329, .462, .718),
          mini ? pt(-.488, .703, .742) : pt(-.516, .616, .75)], .005)],
      rubber: [cable([flex, pt(x, .572, .723), end], (t) => .014 + .002 * Math.cos(16 * Math.PI * t), 40),
        block(flex, .033, .056, .037, .007)],
    });
    const head = mini ? pt(1.514, .714, .59) : pt(1.666, .612, .578);
    const turn = mini ? pt(1.668, .465, .611) : pt(1.875, .531, .476);
    const front = [pt(.626, y - .047, .63), pt(.85, .651, .583), pt(1.155, .681, .509),
      pt(1.404, .64, .506), head];
    put('front-loom', {
      black: [cable(front, .007, 23), cable([front[3], pt(1.528, .583, .471), turn], .004)],
      rubber: [block(head, .032, .042, .051), block(turn, .021, .021, .026)],
    });
    const tail = mini ? pt(-1.576, .741, .665) : pt(-2.035, .591, .605);
    put('rear-loom', {
      black: cable([pt(.626, y - .047, .63), pt(.653, .436, .643), pt(.471, .291, .642),
        pt(.1, .271, .64), pt(-.427, .287, .635), pt(-.776, .463, .621), pt(-1.047, .669, .568),
        pt(-1.326, .682, .555), tail], .007, 35),
      rubber: block(tail, .03, .038, .042),
    });
  }
}

// The R50 carries the mirror control and 12 V outlet on its front console. In the
// Carrera the mirror control moves to the driver's door and the outlet to the fascia.
function comforts({mini, put}) {
  const mirror = put('mirror-switch', {
    rubber: [disc(0, 0, 0, .023, .008), block([0, -.026, 0], .037, .013, .009)],
    black: [disc(0, 0, .006, .018, .007), block([.005, -.026, .006], .013, .009, .006)],
    silver: pattern(4, () => block([0, .013, .01], .004, .0025, .001, 0)),
  });
  if (mini) { mirror.rotation.x = -Math.PI / 2; mirror.position.set(.091, .459, 0); }
  else { mirror.rotation.x = Math.PI; mirror.position.set(.311, .731, .662); }
  const socket = put('power-socket', {
    black: [disc(0, 0, -.016, .016, .035, .012), disc(0, 0, -.034, .016, .005)],
    silver: [disc(0, 0, -.014, .012, .034, .01), disc(0, 0, .002, .017, .004, .012)],
    bronze: disc(0, 0, -.03, .006, .005),
  });
  if (mini) { socket.position.set(.341, .458, .056); socket.rotation.x = -Math.PI / 2; }
  else { socket.position.set(.423, .586, .128); socket.rotation.y = -Math.PI / 2; }
  for (const s of sides) {
    const x = mini ? -.227 : .349, y = mini ? .393 : .459, z = .049 * s;
    put('heater-switch', {
      black: block([x, y, z], .052, .01, .029),
      rubber: block([x, y + .007, z], .041, .009, .024),
      amber: row(2, (i) => block([x + .012, y + .012, z + (i - .5) * .007], .004, .002, .004, 0)),
    });
  }
}

function seats({mini, put}, s) {
  const z = s * .338, y = mini ? .421 : .368;
  // Manual fore/aft slide and a separate shoulder release for rear passenger access.
  put('seat-slide', {
    steel: cable([[.184, .286, z - .139], [.277, .294, z - .12], [.284, .304, z],
      [.277, .294, z + .12], [.184, .286, z + .139]], .005),
    rubber: block([.284, .305, z], .022, .019, .114, .008),
  });
  const shoulder = z + s * .213;
  put('seat-release', {
    black: box(.076, .063, .022, {bevel: .009}).rotateZ(.192).translate(-.217, y + .492, shoulder),
    steel: box(.058, .018, .021, {bevel: .006}).rotateZ(.28).translate(-.218, y + .499, shoulder + .01 * s),
  });
  if (mini) {
    put('seat-recline', {
      steel: box(.128, .018, .012).rotateZ(-.29).translate(-.106, y, s * .586),
      black: box(.074, .03, .028, {bevel: .01}).rotateZ(-.29).translate(-.049, y - .017, s * .586),
    });
  } else {
    put('seat-recline', {
      black: block([-.058, y, s * .571], .075, .077, .034, .013),
      rubber: box(.023, .055, .018, {bevel: .008}).rotateZ(.29).translate(-.058, y, s * .592),
    });
  }
  // Optional heating mats follow the existing cushion and the same seatback rake.
  const back = (g) => g.rotateZ(.192).translate(-.124, y + .292, z);
  const traces = row(8, (i) => sides.map((side) => [i * .04 - .14, (i % 2 ? -side : side) * .105])).flat();
  put('seat-heater', {
    rubber: [block([.047, y + .055, z], .344, .003, .259, .001), back(box(.003, .378, .25, {bevel: .001}))],
    bronze: [cable(traces.map(([u, v]) => [.047 + u, y + .058, z + v]), .0017, 72),
      back(cable(traces.map(([u, v]) => [.003, u, v]), .0017, 72))],
  });
  const plug = [.159, .283, z + .033 * s];
  put('seat-loom', {
    rubber: [block(plug, .036, .026, .068, .004),
      cable([plug, [.028, .273, z], [-.147, .287, z - .052 * s], [-.119, y, z - .053 * s]], .006)],
    amber: block([.182, .283, plug[2]], .014, .022, .043),
    black: cable([plug, [.207, .268, z + .042 * s], [.174, .259, z + .087 * s], [.068, .256, z + .19 * s]], .004),
  });
}

export function electricalDetail(c) {
  const x = c.mini ? c.axle + .105 : -c.axle - .492;
  leads(c, starter(c, x), charging(c, x));
  loom(c);
  comforts(c);
  for (const s of sides) seats(c, s);
}
