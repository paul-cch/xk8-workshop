// Service hardware for the two RHD cutaways. Metres from the axle midpoint, +x forward,
// +z right. Positions follow the model skins and are illustrative, not workshop dimensions.
import {N} from '../i18n.js';
import {box, cylinder, lathe, tube} from '../car/kit.js';

export const bodyLabels = {
  'roof-panel': N('Roof panel'),
  'sill-cover': N('Outer sill covers'),
  'front-bumper': N('Front bumper cover'),
  'rear-bumper': N('Rear bumper cover'),
  'front-valance': N('Front lower valance'),
  'rear-valance': N('Rear lower valance'),
  'front-carrier': N('Front bumper reinforcement'),
  'rear-carrier': N('Rear bumper reinforcement'),
  'front-bracket': N('Front bumper mounts'),
  'rear-bracket': N('Rear bumper mounts'),
  'number-plate': N('Number plate mounts'),
  'fuel-flap': N('Fuel filler flap'),
  'spare-wheel': N('Compact spare wheel (if fitted)'),
  'spare-retainer': N('Spare wheel retainer (if fitted)'),
  'mirror-base': N('Door mirror bases'),
  'mirror-glass': N('Door mirror glass'),
  'headlight-seal': N('Headlamp perimeter seals'),
  'tail-seal': N('Rear light seals'),
  'repeater-lamp': N('Side repeaters'),
  'high-stop': N('High-level brake light'),
  'fog-light': N('Front fog lights (if fitted)'),
  'windscreen': N('Windscreen'),
  'rear-window': N('Rear window'),
  'door-glass': N('Door windows'),
  'quarter-glass': N('Rear quarter windows'),
  'screen-seal': N('Windscreen surround'),
  'rear-window-seal': N('Rear window surround'),
  'waist-seal': N('Side window waist seals'),
  'rear-demister': N('Heated rear window element'),
  'sunroof-drive': N('Sunroof drive (if fitted)'),
  'sunroof-guide': N('Sunroof guides (if fitted)'),
  'door-hinge': N('Door hinges'),
  'door-check': N('Door check straps'),
  'door-latch': N('Door latches'),
  'door-striker': N('Door strikers'),
  'door-link': N('Interior door release cables'),
  'door-seal': N('Door aperture seals'),
  'door-beam': N('Door impact beams'),
  'mirror-motor': N('Mirror adjusters'),
  'window-regulator': N('Window regulators'),
  'window-motor': N('Window motors'),
  'bonnet-hinge': N('Front lid hinges'),
  'bonnet-strut': N('Front lid gas struts'),
  'bonnet-catch': N('Front lid locking mechanism'),
  'boot-hinge': N('Rear lid hinges'),
  'boot-strut': N('Rear lid gas support'),
  'boot-catch': N('Rear lid latch'),
  'luggage-seal': N('Luggage compartment seal'),
  'headlight-bulb': N('Halogen headlamp bulbs'),
  'headlight-cover': N('Headlamp rear covers'),
  'indicator-bulb': N('Front indicator bulbs'),
  'repeater-bulb': N('Side repeater bulbs'),
  'tail-carrier': N('Rear lamp bulb holders'),
  'plate-light': N('Number plate lights'),
  horn: N('Horns'),
  'washer-pump': N('Windscreen washer pump'),
  'washer-hose': N('Windscreen washer hose'),
  'washer-jet': N('Windscreen washer jets'),
  'wiper-motor': N('Front wiper motor'),
  'wiper-linkage': N('Front wiper linkage'),
  'fuel-cap': N('Fuel filler cap'),
};

export const bodyFamilies = {
  body: ['roof-panel', 'sill-cover', 'front-bumper', 'front-valance', 'front-carrier', 'front-bracket',
    'rear-bumper', 'rear-valance', 'rear-carrier', 'rear-bracket', 'number-plate', 'fuel-flap',
    'spare-wheel', 'spare-retainer', 'sunroof-drive', 'sunroof-guide', 'luggage-seal'],
  doors: ['mirror-base', 'mirror-glass', 'door-hinge', 'door-check', 'door-latch', 'door-striker', 'door-link', 'door-seal', 'door-beam', 'mirror-motor'],
  bonnet: ['bonnet-hinge', 'bonnet-strut', 'bonnet-catch'],
  boot: ['boot-hinge', 'boot-strut', 'boot-catch'],
  lamps: ['headlight-seal', 'tail-seal', 'repeater-lamp', 'high-stop', 'fog-light',
    'headlight-bulb', 'headlight-cover', 'indicator-bulb', 'repeater-bulb', 'tail-carrier', 'plate-light', 'horn'],
  glass: ['windscreen', 'screen-seal', 'rear-window', 'rear-window-seal', 'rear-demister',
    'door-glass', 'quarter-glass', 'waist-seal', 'window-regulator', 'window-motor', 'washer-pump', 'washer-hose', 'washer-jet', 'wiper-motor', 'wiper-linkage'],
  fuel: ['fuel-cap'],
};
// These items are normally hidden by the shell, including the lamp lenses.
export const bodyInternals = new Set([
  'front-carrier', 'rear-carrier', 'front-bracket', 'rear-bracket', 'spare-wheel', 'spare-retainer',
  'sunroof-drive', 'sunroof-guide', 'luggage-seal', 'door-hinge', 'door-check', 'door-latch', 'door-striker',
  'door-link', 'door-seal', 'door-beam', 'mirror-motor', 'window-regulator', 'window-motor',
  ...bodyFamilies.bonnet, ...bodyFamilies.boot, 'headlight-bulb', 'headlight-cover', 'indicator-bulb',
  'repeater-bulb', 'tail-carrier', 'horn', 'washer-pump', 'washer-hose', 'wiper-motor', 'wiper-linkage', 'fuel-cap',
]);

const sides = [-1, 1];
const block = (at, w, h, d, bevel = .003) => box(w, h, d, {at, bevel});
const disc = (axis, at, r, h, inner = 0, seg = 14) => cylinder(r, h, {axis, at, inner, seg});
const pipe = (points, r, seg = 12, closed = false) => tube(points, r, {seg, radial: 7, closed});
const bar = (a, b, r) => pipe([a, b], r, 2);
const along = (a, b, t) => a.map((x, i) => x + t * (b[i] - x));

function doors({mini, put}, s) {
  // The two runners pass between the inner door card and the side-impact beam.
  // Both cars have frameless glass. The upper seal stays on the aperture.
  const point = (x, y, z) => [x, y, s * z];
  const plane = mini ? .742 : .75, top = mini ? .855 : .8;
  const at = (x, y, d = 0) => point(x, y, plane + d);
  const forward = mini ? .602 : .68, aft = mini ? -.555 : -.581;
  const latch = mini ? .71 : .621;
  const hinges = mini ? [.364, .732] : [.362, .687];
  put('door-hinge', {
    cast: hinges.map((y) => [disc('y', at(forward, y), .016, .062),
      block(at(forward - .035, y + .015), .074, .032, .022),
      block(at(forward + .032, y - .015), .065, .031, .025)]),
    bright: hinges.map((y) => disc('y', at(forward, y), .008, .072)),
  });
  put('door-check', {
    black: block(at(forward - .079, .534, -.016), .041, .042, .048),
    silver: [block(at(forward - .055, .534, -.016), .181, .012, .019),
      disc('y', at(forward + .033, .534, -.016), .011, .033)],
  });
  put('door-latch', {
    black: [block(at(aft + .056, latch), .073, .111, .051, .009),
      block(at(aft + .085, latch - .048), .039, .043, .037)],
    steel: [block(at(aft + .018, latch), .009, .098, .05),
      disc('z', at(aft + .034, latch), .022, .062, .009)],
    silver: bar(at(aft + .053, latch + .046), mini ? point(-.476, .833, .779) : point(-.468, .716, .804), .0035),
  });
  put('door-striker', {
    steel: block(at(aft - .012, latch), .012, .088, .045),
    bright: [pipe([at(aft - .01, latch - .019), at(aft + .018, latch - .019),
      at(aft + .018, latch + .019), at(aft - .01, latch + .019)], .0055),
    sides.map((k) => disc('x', at(aft - .004, latch + k * .033), .007, .005))],
  });
  put('door-link', {
    black: pipe([at(aft + .072, latch, -.02), at(-.38, .634, -.029),
      at(-.072, .624, -.03), point(.175, .658, .659)], .0045),
    silver: disc('x', at(aft + .094, latch, -.021), .007, .029),
  });
  const beamA = at(aft + .136, .491, .032), beamB = at(forward - .071, .576, .032);
  put('door-beam', {steel: bar(beamA, beamB, .017), cast: [beamA, beamB].map((p) => block(p, .085, .059, .011))});
  const seal = mini
    ? [[-.534, .31, .711], [-.531, .942, .729], [-.46, 1.293, .669], [-.394, 1.317, .659],
      [.132, 1.317, .659], [.206, 1.286, .669], [.551, .925, .721], [.57, .324, .711], [.487, .261, .711], [-.462, .261, .711]]
    : [[-.544, .629, .726], [-.518, .862, .717], [-.49, 1.121, .572], [-.434, 1.161, .547],
      [-.149, 1.187, .555], [.021, 1.139, .582], [.454, .871, .714], [.607, .714, .735],
      [.625, .329, .713], [.546, .261, .71], [-.287, .261, .71], [-.391, .307, .709]];
  put('door-seal', {rubber: pipe(seal.map((p) => point(...p)), .012, 64, true)});

  const rails = [mini ? -.315 : -.223, .354];
  const foot = (x) => at(x + .018, .338);
  const head = (x) => at(x - .016, top);
  const drum = at(.112, .514, -.013);
  put('window-regulator', {
    cast: rails.map((x) => [box(.026, top - .338, .014).rotateZ(.034 / (top - .338)).translate(...at(x, (top + .338) / 2)),
      block(at(x - .014, top - .038), .076, .039, .025)]),
    black: rails.flatMap((x) => [disc('z', foot(x), .019, .017), disc('z', head(x), .019, .017)]),
    steel: [rails.map((x) => bar(foot(x), head(x), .0025)), bar(head(rails[0]), foot(rails[1]), .0035),
      bar(foot(rails[0]), drum, .0035), bar(drum, head(rails[1]), .0035)],
  });
  put('window-motor', {
    black: [disc('z', drum, .047, .039), block(at(.21, .514, -.01), .033, .043, .032)],
    cast: [disc('x', at(.177, .514, -.012), .023, .094), disc('z', drum, .031, .044)],
  });
  const mirror = mini ? [.451, 1.003, .922] : [.311, .939, .879];
  const mp = (z) => point(mirror[0], mirror[1], mirror[2] + z);
  put('mirror-motor', {
    black: disc('x', mp(0), .044, .031, .032),
    cast: sides.map((k) => disc('x', mp(.017 * k), .013, .04)),
  });
}

function lids({mini, put}) {
  function strut(id, a, b) {
    put(id, {
      black: [bar(a, along(a, b, .71), .011), [a, b].map((p) => disc('z', p, .012, .022, .004))],
      bright: bar(along(a, b, .7), b, .005),
    });
  }
  function hinge(id, x, y, z, dir) {
    put(id, {
      steel: [block([x, y, z], .076, .022, .042),
        pipe([[x, y, z], [x + .052 * dir, y - .023, z], [x + .11 * dir, y + .02, z]], .012)],
      cast: [disc('z', [x, y, z], .016, .052), block([x + .111 * dir, y + .02, z], .068, .012, .036)],
    });
  }
  function lock(id, x, y, z) {
    put(id, {
      steel: [block([x, y, z], .045, .05, .089), block([x, y - .021, z], .05, .011, .124)],
      black: [block([x, y + .021, z], .034, .019, .056), disc('x', [x, y, z], .016, .055, .009)],
      bright: [pipe([[x, y + .058, z - .015], [x, y + .011, z - .015],
        [x, y + .011, z + .015], [x, y + .058, z + .015]], .004),
      block([x, y + .058, z], .035, .008, .071)],
    });
  }
  for (const s of sides) {
    if (mini) {
      hinge('bonnet-hinge', .693, .862, .645 * s, 1);
      strut('bonnet-strut', [.78, .786, .657 * s], [1.179, .885, .624 * s]);
      lock('bonnet-catch', 1.644, .656, .407 * s);
      hinge('boot-hinge', -1.329, 1.294, .388 * s, -1);
      strut('boot-strut', [-1.602, .923, .57 * s], [-1.492, 1.211, .539 * s]);
    } else {
      hinge('bonnet-hinge', .813, .789, .493 * s, 1);
      strut('bonnet-strut', [.898, .768, .551 * s], [1.309, .751, .452 * s]);
      hinge('boot-hinge', -1.548, .862, .42 * s, -1);
    }
  }
  // The Carrera has a single right-hand rear spring (996 PET 803-05).
  if (!mini) {
    strut('boot-strut', [-1.612, .814, .477], [-1.952, .761, .449]);
    lock('bonnet-catch', 1.901, .459, 0);
  }
  if (mini) lock('boot-catch', -1.695, .538, 0);
  else lock('boot-catch', -2.047, .682, 0);
  // Trace the luggage aperture vertically on the hatch and horizontally on the 911.
  const lip = (s) => (mini
    ? [[-1.692, .562, .368], [-1.667, .596, .515], [-1.63, .943, .546],
      [-1.506, 1.221, .511], [-1.447, 1.292, .398]]
    : [[1.865, .512, .255], [1.756, .585, .327], [1.468, .695, .396],
      [1.116, .774, .464], [.854, .793, .424], [.814, .808, .293]]).map(([x, y, z]) => [x, y, s * z]);
  put('luggage-seal', {rubber: pipe([...lip(1), ...lip(-1).reverse()], .012, 64, true)});
}

function lighting({mini, put}, s) {
  // Place serviceable bulbs and retainers inside the lenses in the body builders.
  const [x, y, z] = mini ? [1.601, .714, .59 * s] : [1.752, .612, .578 * s];
  put('headlight-cover', {
    rubber: mini ? disc('x', [x - .065, y, z], .065, .019) : block([x - .065, y, z], .026, .119, .169, .012),
    black: mini ? disc('x', [x - .077, y, z], .059, .01, .053)
      : sides.map((k) => block([x - .078, y, z + k * .068], .011, .111, .01)),
  });
  put('headlight-bulb', {
    cast: [disc('x', [x, y, z], .019, .005), disc('x', [x - .009, y, z], .012, .019)],
    bright: disc('x', [x + .021, y, z], .007, .039),
    black: block([x - .031, y, z], .024, .021, .032),
    steel: pipe([[x, y - .021, z - .014], [x - .01, y + .012, z - .014],
      [x - .01, y + .012, z + .014], [x, y - .021, z + .014]], .0015),
  });
  const [ix, iy, iz] = mini ? [1.708, .465, .611 * s] : [1.918, .531, .476 * s];
  put('indicator-bulb', {
    amber: disc('x', [ix + .019, iy, iz], .012, .027),
    steel: disc('x', [ix, iy, iz], .009, .019),
    black: [disc('x', [ix - .017, iy, iz], .017, .022), block([ix - .035, iy, iz], .018, .019, .022)],
  });
  const [rx, ry, rz] = mini ? [.666, .742, .79] : [1.624, .569, .809];
  put('repeater-bulb', {
    amber: disc('z', [rx, ry, rz * s], .006, .016),
    rubber: [disc('z', [rx, ry, (rz - .017) * s], .012, .019), block([rx, ry, (rz - .034) * s], .019, .021, .023)],
  });
  // A vertical carrier behind each MINI lamp. The 996 has individual twist holders.
  const holders = mini ? [[-1.619, .649, .675], [-1.618, .741, .669], [-1.608, .83, .663]]
    : [[-2.112, .586, .497], [-2.065, .59, .604], [-2.002, .616, .704]];
  const lamps = (dist, r, h) => holders.map(([x, y, z]) => disc('x', [x + dist, y, z * s], r, h));
  put('tail-carrier', {
    black: [mini && block([-1.596, .741, .665 * s], .019, .251, .081), lamps(.017, .022, .033)],
    steel: lamps(0, .011, .026), bright: lamps(-.022, .013, .025),
  });
  // The MINI already has the two visible lens strips in its tailgate trim.
  const [px, py, pz] = mini ? [-1.754, .811, .134 * s] : [-2.222, .51, .152 * s];
  put('plate-light', {
    black: [block([px, py, pz], .034, .023, .073), block([px + .018, py, pz], .031, .017, .029)],
    bright: [disc('z', [px, py - .007, pz], .005, .039), !mini && block([px - .007, py - .012, pz], .021, .006, .059)],
  });
  // Both 996 horns share the right front corner. The MINI mounts one per side.
  const [hx, hy, hz] = mini ? [1.691, .393, .457 * s] : [1.891, .382 + s * .054, .636];
  put('horn', {
    black: [disc('x', [hx, hy, hz], .046, .041),
      lathe([[.015, 0], [.027, -.022], [.031, -.045], [.027, -.045], [.012, 0]], {seg: 14}).translate(hx, hy - .021, hz + .021)],
    steel: [disc('x', [hx, hy, hz], .036, .045), block([hx - .032, hy + .019, hz], .012, .08, .021)],
    silver: disc('x', [hx - .039, hy + .045, hz], .009, .009, 0, 6),
  });
}

function screen({mini, put}) {
  // Use the tank positions from serviceParts. Follow the left inner wing to the cowl.
  const x = (mini ? 1.563 : 1.353) - .067;
  const outlet = [x - .014, .414, -.53];
  const [jx, jy, jz] = mini ? [.848, .929, .304] : [.805, .866, .327];
  put('washer-pump', {
    black: [disc('y', [x, .44, -.53], .016, .068), block([x, .478, -.53], .018, .021, .021)],
    rubber: disc('x', [x + .015, .41, -.53], .013, .023, .006),
    cast: [disc('y', [x, .442, -.53], .0165, .039), disc('x', outlet, .006, .02)],
  });
  put('washer-hose', {rubber: pipe([outlet, [x - .058, .47, -.508], [x - .09, .665, -.487],
    [1.046, .742, -.47], [jx, jy - .044, -.426], [jx, jy - .019, -jz], [jx, jy - .019, jz]], .004, 32)});
  for (const s of sides) {
    put('washer-jet', {
      black: [block([jx, jy, jz * s], .031, .017, .027, .006), disc('y', [jx, jy - .014, jz * s], .006, .021)],
      cast: sides.map((k) => disc('x', [jx - .015, jy + .002, jz * s + .005 * k], .002, .003)),
    });
  }

  // Match the pivots under the parked blade arms in mini.js and porsche.js.
  const pivots = mini ? [[.704, .934, -.174], [.648, .924, .559]]
    : [[.75, .864, -.61], [.75, .867, .107]];
  const levers = pivots.map(([px, py, pz]) => [px + .073, py - .065, pz + .013]);
  const [mx, my, mz] = mini ? [.78, .809, .222] : [.79, .767, -.214];
  put('wiper-motor', {
    cast: [disc('z', [mx, my, mz + .076], .03, .097), disc('y', [mx, my, mz], .04, .033)],
    black: [disc('z', [mx, my, mz + .075], .032, .062), block([mx - .028, my, mz + .054], .026, .037, .038)],
  });
  const crank = [mx + .032, my + .037, mz];
  put('wiper-linkage', {
    steel: [bar(...levers, .0065), bar([mx, my + .009, mz], crank, .008), bar(crank, levers[0], .006),
      pivots.map(([px, py, pz], i) => bar([px, py - .065, pz], levers[i], .008))],
    cast: [pivots.map(([px, py, pz]) => disc('y', [px, py - .04, pz], .013, .057)),
      levers.map((p) => disc('y', p, .013, .023))],
    black: pivots.map(([px, py, pz]) => disc('y', [px, py - .005, pz], .013, .018)),
  });
}

function roof({mini, put}) {
  // The optional cassette sits under the closed roof. The 996 tracks follow its fastback.
  const [x, y] = mini ? [.208, 1.369] : [-.085, 1.268];
  put('sunroof-drive', {
    cast: [disc('y', [x, y, 0], .034, .024), disc('z', [x, y + .002, -.071], .014, .098)],
    black: [disc('z', [x, y + .002, -.071], .015, .065), disc('y', [x, y, 0], .012, .025, .005, 6)],
  });
  const rail = mini ? [[.197, 1.359, .453], [-.363, 1.37, .453], [-1.146, 1.347, .453]]
    : [[-.082, 1.244, .421], [-.28, 1.253, .421], [-.488, 1.221, .421], [-.727, 1.157, .421]];
  for (const s of sides) {
    const guide = rail.map(([x, y, z]) => [x, y, z * s]);
    put('sunroof-guide', {
      cast: pipe(guide, .009),
      rubber: [pipe(guide.map(([x, y, z]) => [x, y, z + s * .014]), .006),
        pipe([[x, y, 0], [x + .019, y, s * .322], guide[0]], .005)],
    });
  }
}

export function bodyDetail(c) {
  for (const s of sides) {
    doors(c, s);
    lighting(c, s);
  }
  lids(c);
  screen(c);
  roof(c);
  bumpers(c);
  spare(c);
  const [x, y, z] = c.mini ? [-1.106, .822, -.756] : [1.004, .784, .763];
  c.put('fuel-cap', {
    black: [disc('z', [x, y, z], .038, .017), block([x, y, z * 1.016], .061, .013, .014)],
    rubber: disc('z', [x, y, z * .987], .037, .006, .03),
  });
}

// Crossmembers arc back at the ends. Each bracket bridges to a separate body rail.
function bumpers({mini, put}) {
  for (const front of [true, false]) {
    const sign = front ? 1 : -1;
    const x = mini ? (front ? 1.772 : -1.662) : (front ? 2.04 : -2.116);
    const y = mini ? (front ? .382 : .407) : (front ? .416 : .476);
    const span = mini ? .543 : .574;
    const sweep = mini ? .041 : .065;
    const cx = (z) => x - sign * sweep * (z / span) ** 2;
    const rib = (dy, depth, height) => Array.from({length: 8}, (_, i) => {
      const a = (i - 4) * span / 4, b = a + span / 4;
      const dx = cx(b) - cx(a);
      return box(depth, height, Math.hypot(dx, b - a) + .002)
        .rotateY(Math.atan2(dx, b - a)).translate((cx(a) + cx(b)) / 2, y + dy, (a + b) / 2);
    });
    put(front ? 'front-carrier' : 'rear-carrier', {
      cast: rib(0, .043, .084), steel: sides.map((s) => rib(.034 * s, .051, .008)),
    });
    for (const s of sides) {
      const z = s * (mini ? .399 : .321);
      const width = mini ? .093 : .148;
      const anchor = cx(z) - sign * (.022 + width);
      const middle = anchor + sign * width / 2;
      put(front ? 'front-bracket' : 'rear-bracket', {
        steel: [block([anchor, y, z], .012, .103, .093),
          mini ? block([middle, y, z], width, .071, .053) : disc('x', [middle, y, z], .037, width)],
        bright: sides.map((k) => disc('x', [anchor, y + .039 * k, z], .007, .023, 0, 6)),
      });
    }
  }
}

// The optional MINI carrier lowers beneath the rear floor. The Carrera's narrow
// spare stands against the rear wall of the front luggage well (PET 001-00).
function spare({mini, put}) {
  const axis = mini ? 'y' : 'x';
  const origin = mini ? [-1.302, .387, -.021] : [1.481, .403, 0];
  const p = (along, h = 0, z = 0) => [origin[0] + (mini ? h : along), origin[1] + (mini ? along : h), origin[2] + z];
  const turn = (path) => lathe(path, {axis, seg: 44}).translate(...origin);
  const rim = mini ? .181 : .216, r = .279, half = mini ? .049 : .054;
  const studs = mini ? 4 : 5;
  const ring = (n, distance, rad) => Array.from({length: n}, (_, i) => {
    const a = i * 2 * Math.PI / n;
    return disc(axis, p(.011, distance * Math.cos(a), distance * Math.sin(a)), rad, .003, 0, 10);
  });
  put('spare-wheel', {
    tyre: turn([[rim, -.048], [r - .041, -half], [r - .009, -.046], [r, -.03], [r, .03],
      [r - .009, .046], [r - .041, half], [rim, .048], [rim, -.048]]),
    steel: [turn([[rim, -.049], [rim + .004, -.049], [rim + .004, .049], [rim - .007, .049],
      [rim - .012, .019], [rim - .012, -.049], [rim, -.049]]), disc(axis, origin, rim - .009, .021, .029)],
    black: [ring(studs, mini ? .05 : .065, .009), ring(studs * 2, .7 * rim, .017)],
  });
  if (mini) {
    put('spare-retainer', {
      black: turn([[.014, -.054], [r + .011, -.054], [r + .011, -.008], [r + .005, -.008],
        [r + .005, -.051], [.014, -.051], [.014, -.054]]),
      cast: [disc('y', p(.029), .009, .168), disc('y', p(.112), .021, .029, 0, 6)],
      steel: sides.map((s) => bar(p(-.053, 0, .28 * s), p(-.053), .003)),
    });
  } else {
    put('spare-retainer', {
      steel: [block(p(-.063), .021, .032, .71), disc('x', origin, .009, .149)],
      black: [disc('x', p(.025), .044, .027), block(p(.051), .034, .017, .084)],
    });
  }
}
