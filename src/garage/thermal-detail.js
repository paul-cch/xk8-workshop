// Air-conditioned cutaways in metres. Routes connect the existing service points and
// show which components belong together. Bends and clearances are illustrative.
import {box, cylinder, tube} from '../car/kit.js';
import {N} from '../i18n.js';

export const thermalLabels = {
  'coolant-sensor': N('Coolant temperature sensor'),
  'coolant-bleed': N('Coolant bleed fittings'),
  'radiator-mount': N('Radiator mounting bushes'),
  'radiator-duct': N('Radiator air guides'),
  'hose-clip': N('Radiator hose clamps'),
  'fan-bracket': N('Cooling fan motor supports'),
  'fan-resistor': N('Cooling fan speed resistor'),
  'pump-gasket': N('Water pump seal'),
  'condenser': N('Air conditioning condenser assembly'),
  'receiver-drier': N('Refrigerant receiver-drier'),
  'ac-pressure': N('Refrigerant pressure switch or sensor'),
  'high-port': N('High-pressure service port'),
  'low-port': N('Low-pressure service port'),
  'discharge-line': N('Compressor discharge line'),
  'suction-line': N('Compressor suction line'),
  'liquid-line': N('Refrigerant liquid line'),
  'ac-seal': N('Refrigerant line O-rings'),
  'heater-hose': N('Heater supply and return lines'),
  'heater-connector': N('Heater hose connectors'),
  'heater-core': N('Heater matrix'),
  'evaporator': N('Air conditioning evaporator'),
  'expansion-valve': N('Air conditioning expansion valve'),
  'evaporator-drain': N('Condensate drain'),
  'blend-flap': N('Temperature mixing flap'),
  'recirc-flap': N('Air recirculation flap'),
  'distribution-flap': N('Air distribution flap'),
  'blower-regulator': N('Heater blower speed regulator'),
  'footwell-duct': N('Footwell air ducts'),
};
export const thermalFamilies = {
  cooling: ['coolant-sensor', 'coolant-bleed', 'radiator-mount', 'radiator-duct', 'hose-clip', 'fan-bracket',
    'fan-resistor', 'pump-gasket', 'condenser', 'receiver-drier', 'ac-pressure', 'high-port', 'low-port',
    'discharge-line', 'suction-line', 'liquid-line', 'ac-seal', 'heater-hose', 'heater-connector'],
  interior: ['heater-core', 'evaporator', 'expansion-valve', 'evaporator-drain', 'blend-flap', 'recirc-flap',
    'distribution-flap', 'blower-regulator', 'footwell-duct'],
};

const sides = [-1, 1];
const row = (n, fn) => Array.from({length: n}, (_, i) => fn(i - (n - 1) / 2));
const block = (x, y, z, w, h, d, bevel = .002) => box(w, h, d, {at: [x, y, z], bevel});
const ring = (axis, at, r, length, inner = 0, seg = 14) => cylinder(r, length, {axis, at, inner, seg});
const line = (points, r) => tube(points, r, {seg: Math.max(8, points.length * 4), radial: 7});
// Keep the long section level between the tighter bends at each end of the floor.
const underfloor = (z) => [-.71, -.54, .54, .71].map((x) => [x, .162, z]);

// Flattened heat-exchanger tubes between two vertical headers, with fine ribs on the face.
function core(put, id, x, y, z, h, w, depth) {
  put(id, {
    steel: block(x, y, z, depth * .72, h, w),
    cast: sides.map((s) => ring('y', [x, y, z + s * w / 2], depth * .56, h + .014)),
    silver: [row(21, (i) => block(x, y + i * h / 21, z, depth, .003, w, 0)),
      sides.map((s) => block(x, y + s * h / 2, z, depth + .003, .006, w, 0))],
  });
}

function frontPack({mini, put}) {
  // Correspond to systems() in running-gear.js. Fans sit behind the radiator.
  const [x, y, h, w] = mini ? [1.666, .432, .379, .689] : [1.816, .343, .273, .35];
  const r = h * .44;
  for (const z of mini ? [0] : [-.51, .51]) {
    core(put, 'condenser', x + .047, y, z, h - .026, w - .056, .019);
    put('radiator-mount', {
      rubber: sides.map((s) => sides.map((k) =>
        ring('y', [x, y + s * (h / 2 + .009), z + k * w / 2], .019, .022, .008))),
      steel: sides.map((s) => sides.map((k) =>
        ring('y', [x, y + s * (h / 2 + .012), z + k * w / 2], .008, .034))),
    });
    const reach = mini ? .075 : .085;
    put('radiator-duct', {
      black: sides.map((s) => [
        box(reach, h, .005).rotateY(s * .14).translate(x + .06 + reach / 2, y, z + s * (w / 2 - .012)),
        box(reach, .006, w - .018).rotateZ(-s * .14).translate(x + .06 + reach / 2, y + s * (h / 2 - .009), z),
      ]),
    });
    put('fan-bracket', {
      black: [ring('x', [x - .084, y, z], .043, .012, .036),
        row(4, (i) => box(.016, r - .034, .014).translate(-.075, (r + .034) / 2, 0)
          .rotateX(i * Math.PI / 2).translate(x, y, z))],
    });
    const pz = z + (z > 0 ? -1 : 1) * (r + .012);
    put('fan-resistor', {
      rubber: block(x - .049, y, pz, .046, .093, .029),
      silver: row(7, (i) => block(x - .072, y + i * .009, pz, .018, .003, .025, 0)),
      black: block(x - .049, y + .054, pz, .023, .025, .023),
    });
  }
  for (const s of sides) {
    const clamp = mini ? [x - .039, y + .122 * s, .361 * s] : [x - .04, y - .02, .351 * s];
    put('hose-clip', {
      bright: ring('x', clamp, .022, .013, .018),
      steel: block(clamp[0], clamp[1] + .023, clamp[2], .013, .01, .016),
    });
  }
}

// The Cooper vents through the hoses. The Carrera has a wire bail on a bleeder
// valve on the rear expansion tank, separate from the pressure cap.
function waterCircuit({mini, axle, put}) {
  const x = mini ? axle + .105 : -axle - .492;
  const [sx, sy, sz] = mini ? [x + .03, .534, -.147] : [x - .222, .437, -.255];
  put('coolant-sensor', {
    bronze: [ring('y', [sx, sy, sz], .007, .035), ring('y', [sx, sy + .015, sz], .014, .009, 0, 6)],
    black: block(sx, sy + .032, sz, .022, .028, .017),
    steel: sides.map((s) => block(sx + s * .004, sy + .048, sz, .002, .012, .003, 0)),
  });
  put('pump-gasket', {rubber: mini
    ? ring('z', [x - .111, .473, .245], .042, .005, .034)
    : ring('x', [x - .137, .343, -.151], .05, .005, .042)});
  if (mini) {
    for (const [px, py, pz] of [[1.533, .533, .388], [.866, .458, .118]]) {
      put('coolant-bleed', {
        black: [ring('y', [px, py + .014, pz], .014, .025),
          ring('y', [px, py + .032, pz], .012, .011, 0, 8)],
        rubber: block(px, py + .038, pz, .021, .002, .004, 0),
      });
    }
  } else {
    const p = x - .067;
    put('coolant-bleed', {
      black: [ring('y', [p, .652, -.395], .028, .016), ring('y', [p, .663, -.395], .017, .015)],
      silver: [row(8, (i) => ring('y', [p + .023 * Math.sin(i * Math.PI / 4), .661,
        -.395 + .023 * Math.cos(i * Math.PI / 4)], .003, .004, 0, 6)),
        line([[p, .663, -.412], [p - .014, .678, -.41], [p - .015, .679, -.38], [p, .663, -.378]], .002)],
    });
  }

  // The 996 extends both heater lines under the floor. The R50 has a short
  // engine-bay loop. The pipes connect to the heater header.
  for (const s of sides) {
    const z = .098 + s * .017;
    const hose = mini
      ? [[.776, .458, z], [.866, .458, z], [.984, .418, z + .049 * s],
        s > 0 ? [x - .111, .473, .246] : [x + .001, .503, -.147]]
      : [[.776, .458, z], [.793, .294, z], ...underfloor(.27 + s * .018).reverse(),
        [-1.032, .168, .232 + s * .02],
        [x + .258, .246, .139 + s * .036], [x + .221, .322, .128 + s * .036]];
    put('heater-hose', {[mini ? 'rubber' : 'cast']: line(hose, .012)});
    put('heater-connector', {
      black: ring('x', [.777, .458, z], .016, .049, .012),
      silver: [ring('x', [.787, .458, z], .017, .006, .015),
        line([[.647, .501 + s * .024, .104], [.668, .501 + s * .024, z], [.697, .458, z], [.777, .458, z]], .01)],
    });
  }
}

function climateBox({put}) {
  // Stack the cores across the centre of the car, beside the existing blower.
  core(put, 'heater-core', .646, .503, -.005, .138, .213, .021);
  core(put, 'evaporator', .69, .518, -.005, .164, .215, .027);
  put('expansion-valve', {
    cast: block(.78, .566, -.105, .042, .061, .034),
    silver: [ring('y', [.78, .603, -.105], .024, .015),
      sides.map((s) => ring('x', [.73, .565 + s * .016, -.105], .008 - .002 * s, .061))],
    bronze: ring('y', [.78, .611, -.105], .009, .004),
  });
  put('evaporator-drain', {rubber: [
    block(.686, .428, -.005, .043, .013, .225),
    line([[.686, .423, -.062], [.644, .373, -.097], [.631, .195, -.115], [.607, .172, -.116]], .009),
  ]});
  put('blower-regulator', {
    black: block(.594, .533, -.267, .054, .055, .026),
    silver: row(6, (i) => block(.594 + i * .008, .533, -.248, .003, .042, .029, 0)),
    rubber: block(.594, .533, -.289, .041, .024, .022),
  });
  // Separate flap spindles, seals and operating arms. Keep the instrument-panel
  // controls and outlet bezels in the existing cabin assembly.
  function flap(id, x, y, z, h, w, angle) {
    put(id, {
      rubber: box(.007, h, w).rotateZ(angle).translate(x, y, z),
      steel: ring('z', [x, y, z], .005, w + .029),
      black: [ring('z', [x, y, z + w / 2 + .009], .013, .009),
        box(.009, .035, .008).translate(0, .017, 0).rotateZ(angle).translate(x, y, z + w / 2 + .009)],
    });
  }
  flap('recirc-flap', .641, .665, -.206, .103, .15, 1.27);
  flap('blend-flap', .668, .516, -.005, .132, .205, .05);
  flap('distribution-flap', .619, .58, -.005, .092, .204, -.29);
  for (const s of sides) {
    const z = s * .158;
    put('footwell-duct', {black: [line([[.618, .531, s * .095], [.608, .463, z], [.587, .387, z]], .028)
      .scale(1, 1, 1.15), block(.584, .381, z * 1.15, .053, .024, .092)],
      rubber: block(.584, .368, z * 1.15, .041, .004, .079, 0)});
  }
}

// MINI training diagram R50 0148 Z and Porsche 996 workshop diagram 287_97.
// A single condenser with an attached drier on the MINI. The Porsche has a
// crossover between condensers and a separate receiver in the front compartment.
function refrigerantCircuit({mini, axle, put}) {
  const x = mini ? axle + .218 : -axle - .492 - .19;
  const [dx, dy, dz] = mini ? [1.713, .432, -.346] : [.963, .581, -.215];
  const radius = mini ? .019 : .037, length = mini ? .287 : .174;
  const top = dy + length / 2;
  put('receiver-drier', {
    cast: ring('y', [dx, dy, dz], radius, length),
    steel: [sides.map((s) => ring('y', [dx, dy + s * length * .32, dz], radius + .003, .014, radius)),
      ring('y', [dx, top, dz], radius + .002, .012)],
    silver: ring('y', [dx, top + .008, dz], radius * .6, .011, 0, 8),
  });

  // Both ports, the pressure transducer and the unions sit on the same paths
  // as their pipes. Short flexible ends isolate the engine from the rigid lines.
  const high = mini ? [1.191, .632, -.371] : [1.096, .678, .422];
  const low = mini ? [1.214, .639, .441] : [1.096, .677, .468];
  const pressure = mini ? [1.34, .607, -.398] : [.848, .673, -.166];
  const outlet = mini ? [x, .484, .256] : [x, .416, .173];
  const inlet = mini ? [x, .43, .256] : [x, .416, .211];
  const discharge = mini ? [x + .123, .445, .312] : [-1.31, .462, .417];
  const suction = mini ? [x - .054, .513, .429] : [-1.31, .466, .456];
  const hotEnd = [1.863, .438, .363];
  const coldEnd = [1.863, .438, -.363];
  put('discharge-line', {
    rubber: line([outlet, mini ? [x + .099, .503, .264] : [x + .129, .533, .314], discharge], .009),
    silver: mini ? line([discharge, [1.674, .53, .317], [1.713, .563, .317]], .007)
      : [line([discharge, [-.944, .249, .471], ...underfloor(.488),
        [.931, .298, .443], high, [1.309, .528, .42], [1.643, .447, .325], hotEnd], .007),
        line([[1.863, .245, .363], [1.838, .208, .291], [1.838, .208, -.291], [1.863, .245, -.363]], .007)],
  });
  put('liquid-line', {
    silver: mini ? [
      line([[1.713, .327, -.317], [dx, .327, dz]], .006),
      line([[dx, top, dz], [1.578, .594, -.364], pressure, high, [1.055, .597, -.169],
        [.836, .574, -.142], [.801, .581, -.105]], .005),
    ] : [
      line([coldEnd, [1.638, .45, -.324], [1.282, .562, -.387], [1.146, .656, -.282], [dx + .014, top, dz]], .005),
      line([[dx - .014, top, dz], pressure, [.82, .621, -.12], [.801, .581, -.105]], .005),
    ],
  });
  put('suction-line', {
    rubber: line([inlet, mini ? [x + .019, .398, .417] : [x + .12, .532, .358], suction], .013),
    cast: mini ? line([suction, low, [1.04, .681, .215], [.842, .588, .069], [.801, .549, -.105]], .01)
      : line([suction, [-.932, .243, .507], ...underfloor(.527),
        [.944, .314, .506], low, [.92, .726, .233], [.818, .634, .037], [.801, .549, -.105]], .01),
  });

  for (const [id, [px, py, pz], size] of [['high-port', high, .01], ['low-port', low, .008]]) {
    put(id, {
      silver: [ring('y', [px, py + .014, pz], size, .028, .004),
        ring('y', [px, py + .013, pz], size + .003, .007, .004, 6)],
      black: ring('y', [px, py + .034, pz], size + .002, .017, 0, 10),
    });
  }
  const [px, py, pz] = pressure;
  put('ac-pressure', {
    cast: [ring('y', [px, py + .011, pz], .009, .022),
      ring('y', [px, py + .021, pz], .014, .012, 0, 6)],
    black: block(px, py + .036, pz, .024, .024, .017),
  });
  put('ac-seal', {
    rubber: sides.map((s) => ring('x', [.804, .565 + s * .016, -.105], s > 0 ? .008 : .012,
      .004, s > 0 ? .005 : .009)),
  });
}

export function thermalDetail(c) {
  frontPack(c);
  waterCircuit(c);
  climateBox(c);
  refrigerantCircuit(c);
}
