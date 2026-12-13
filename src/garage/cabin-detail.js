// Right-hand drive, manual cars. Metres in the same frame as running-gear.js.
// Trim, equipment and switch shapes are illustrative. The optional roof switch is shown.
import {box, cylinder, extrude, tube} from '../car/kit.js';
import {N} from '../i18n.js';

export const cabinLabels = {
  'pedal-box': N('Pedal bracket'),
  'brake-pedal': N('Brake pedal'),
  'brake-switch': N('Brake light switch'),
  'clutch-pedal': N('Clutch pedal'),
  'accelerator-pedal': N('Accelerator pedal'),
  'foot-rest': N('Driver footrest'),
  'obd-socket': N('16-pin OBD diagnostic socket'),
  'cabin-fuses': N('Footwell fuse cover and puller'),
  'ignition-switch': N('Ignition lock and switch'),
  'indicator-stalk': N('Indicator stalk'),
  'wiper-stalk': N('Wiper and washer stalk'),
  'radio': N('Radio and CD player'),
  'climate-controls': N('Heating and ventilation controls'),
  'vent-adjuster': N('Dashboard vent adjusters'),
  'demister-vent': N('Windscreen demister outlets'),
  'window-switch': N('Electric window switches'),
  'seat-belt': N('Front seat belts'),
  'belt-guide': N('Shoulder belt guides'),
  'belt-reel': N('Front belt retractors'),
  'belt-buckle': N('Front seat belt buckles'),
  'rear-belt': N('Rear seat belts'),
  'seat-runner': N('Front seat runners'),
  'door-speaker': N('Front door speakers'),
  'door-pocket': N('Door storage pockets'),
  'sun-visor': N('Sun visors'),
  'cabin-lamp': N('Interior light and reading lamps'),
  'roof-switch': N('Sunroof switch, where fitted'),
};
export const cabinFamilies = {
  brakes: ['brake-pedal', 'brake-switch'],
  gearbox: ['clutch-pedal'],
  steering: ['indicator-stalk', 'wiper-stalk'],
  interior: ['pedal-box', 'accelerator-pedal', 'foot-rest', 'obd-socket', 'cabin-fuses', 'ignition-switch',
    'radio', 'climate-controls', 'vent-adjuster', 'demister-vent', 'window-switch',
    'seat-belt', 'belt-guide', 'belt-reel', 'belt-buckle', 'rear-belt', 'seat-runner',
    'door-speaker', 'door-pocket', 'sun-visor', 'cabin-lamp', 'roof-switch'],
};

const sides = [-1, 1];
const row = (n, fn) => Array.from({length: n}, (_, i) => fn(i - (n - 1) / 2));
const block = (x, y, z, w, h, d, bevel = .002) => box(w, h, d, {at: [x, y, z], bevel});
const ring = (axis, x, y, z, r, length, inner = 0) => cylinder(r, length, {axis, inner, seg: 16, at: [x, y, z]});
const sweep = (points, r) => tube(points, r, {seg: 8, radial: 7});

// A common suspended brake and clutch pivot, with separate rubber treads. The accelerator
// hinges from the floor. The footrest is the stationary surface against the tunnel.
function footwell({mini, put}) {
  const x = mini ? .532 : .554, pivot = mini ? .591 : .537;
  const pad = (id, at, angle, height, width, ribs) => {
    const pose = (g) => g.rotateZ(angle).translate(...at);
    const face = pose(box(.016, height, width, {bevel: .005}));
    const tread = row(ribs, (i) => pose(block(-.009, i * height / ribs, 0, .004, .004, width - .011, .001)));
    put(id, {rubber: face, black: tread});
  };
  put('pedal-box', {
    steel: [block(.678, pivot - .016, .291, .027, .088, .166), ring('z', .629, pivot, .291, .009, .171)],
    cast: sides.map((s) => block(.644, pivot, .291 + .076 * s, .078, .038, .009)),
  });
  for (const [id, z] of [['brake-pedal', .347], ['clutch-pedal', .236]]) {
    const foot = .358;
    const arm = [[.629, pivot], [.61, pivot], [x + .009, foot], [x + .031, foot], [.643, pivot - .008]];
    put(id, {steel: [extrude(arm, .011, {axis: 'z', bevel: .002}).translate(0, 0, z - .0055),
      ring('z', .629, pivot, z, .016, .027, .009)]});
    pad(id, [x + .009, foot, z], -.29, .061, id === 'brake-pedal' ? .073 : .059, 6);
  }
  put('brake-switch', {black: [ring('x', .654, pivot - .042, .347, .011, .032), block(.674, pivot - .042, .347, .013, .022, .024)],
    silver: ring('x', .624, pivot - .042, .347, .004, .03)});
  const heel = x - .012;
  put('accelerator-pedal', {steel: ring('z', heel, .27, .446, .009, .059),
    black: [block(heel + .036, .262, .446, .103, .021, .063),
      sweep([[heel + .059, .267, .446], [heel + .09, .327, .446], [heel + .06, .365, .446]], .009)]});
  pad('accelerator-pedal', [heel + .035, .333, .446], -.49, .148, .05, 12);
  pad('foot-rest', [x + .044, .337, .15], -.53, .186, .082, 11);
  put('foot-rest', {tyre: extrude([[x + .005, .252], [.684, .252], [.684, .433], [x + .098, .417]],
    .081, {axis: 'z', bevel: .004}).translate(0, 0, .1095)});
}

function servicePoints({mini, put}) {
  // BMW ISTA/P V2.31, p109 places the R50 socket on the driver's A-pillar. Porsche 996
  // Diagnosis 0-D1, fig. 625-96 keeps it on the left, the passenger side of a RHD car.
  // Model the two rows of cavities, with no claim about which contacts are populated.
  const rim = [[-.022, .011], [.022, .011], [.018, -.011], [-.018, -.011]];
  const socket = put('obd-socket', {
    rubber: [extrude(rim, .018, {axis: 'x', bevel: .001, holes: [rim.map(([x, y]) => [x * .89, y * .8])]}),
      block(.024, 0, 0, .02, .025, .052)],
    steel: [extrude(rim.map(([x, y]) => [x * .89, y * .8]), .008, {axis: 'x'}).translate(.005, 0, 0),
      mini ? block(.02, 0, .036, .011, .037, .028) : block(.033, 0, 0, .006, .032, .066)],
    black: sides.map((s) => row(8, (i) => block(.005, .0041 * s, i * .0045, .002, .003, .0026, 0))),
  });
  socket.position.set(...(mini ? [.556, .465, .632] : [.523, .548, -.516]));
  socket.rotation.z = mini ? .37 : 1.19;
  const side = mini ? -1 : 1;
  // The Carrera carrier is already in running-gear. The hatch has a second one in the cabin.
  if (mini) put('cabin-fuses', {black: block(.571, .354, -.615, .212, .155, .08, .013)});
  const z = side * (mini ? .571 : .536);
  put('cabin-fuses', {
    rubber: [block(.571, .347, z, .235, .168, .013, .006), block(.571, .414, z - side * .008, .058, .013, .009)],
    silver: [block(.573, .36, z + side * .008, .146, .084, .002, 0),
      sides.map((s) => block(.566, .291 + s * .006, z + side * .009, .054, .004, .004)),
      block(.541, .291, z + side * .009, .005, .014, .004)],
  });
}

function steeringControls({mini, put}) {
  const x = mini ? .384 : .406, y = mini ? .721 : .66;
  for (const s of sides) {
    const tip = .338 + .165 * s;
    put(s < 0 ? 'indicator-stalk' : 'wiper-stalk', {
      black: [sweep([[x, y, .338 + s * .03], [x, y, .338 + s * .074], [x - .012, y + .024, tip]], .009),
        ring('z', x - .012, y + .024, tip, .015, .052)],
      rubber: row(3, (i) => ring('z', x - .012, y + .024, tip + .006 * i, .016, .003, .014)),
      bright: block(x - .027, y + .024, tip - s * .017, .002, .008, .003, 0),
    });
  }
  // Key in the column on the MINI, outboard in the fascia on the Porsche.
  const ignition = put('ignition-switch', {
    black: [ring('x', .023, 0, 0, .022, .05), block(-.006, 0, 0, .003, .016, .003, 0)],
    silver: [ring('x', -.003, 0, 0, .013, .005), ring('x', -.002, 0, 0, .019, .006, .017)],
    bronze: ring('x', .051, 0, 0, .016, .011),
  });
  ignition.position.set(...(mini ? [.401, .691, .414] : [.46, .615, .529]));
  if (mini) ignition.rotation.y = 1.22;
}

function dashboard({mini, put}) {
  const dash = mini ? .772 : .695, radio = dash - .112;
  // A DIN slot under the central dial on the hatch. Twin knobs and a row of preset
  // keys identify the layout of the optional CDR-220 in the coupé.
  put('radio', {
    black: [block(.443, radio, 0, .032, .053, .184, .004),
      block(.424, radio + .016, 0, .003, .005, .126, 0)],
    rubber: [block(.428, radio + .016, 0, .006, .009, .133, .001),
      row(mini ? 6 : 10, (i) => block(.424, radio - .017, i * (mini ? .018 : .011), .007, .009, mini ? .016 : .009, .001))],
    amber: block(.426, radio, 0, .004, .015, mini ? .063 : .096, .001),
    silver: (mini ? [-1] : sides).map((s) => ring('x', .422, radio, s * .075, .012, .014, .009)),
    steel: sides.map((s) => ring('x', .422, radio, s * .075, .009, .016)),
  });
  // The existing trim supplies the three round control bodies and the vent bezels.
  const y = dash - .187;
  if (mini) {
    put('climate-controls', {
      silver: row(3, (i) => ring('x', .428, y, i * .069, .023, .006, .019)),
      black: row(3, (i) => ring('x', .425, y, i * .069, .019, .008)),
      bright: row(3, (i) => block(.42, y + .013, i * .069, .003, .009, .003, 0)),
      red: block(.425, y + .025, -.077, .004, .004, .006, 0),
    });
    put('window-switch', {
      black: block(.443, y - .056, 0, .027, .036, .173, .005),
      silver: sides.map((s) => [sweep([[.435, y - .056, s * .065], [.411, y - .048, s * .065]], .005),
        ring('x', .429, y - .056, s * .065, .012, .005, .009)]),
      rubber: sides.map((s) => block(.409, y - .048, s * .065, .011, .012, .014)),
    });
  } else {
    put('climate-controls', {
      black: block(.421, y, 0, .018, .061, .181, .005),
      amber: sides.map((s) => block(.411, y + .009, s * .026, .004, .024, .046)),
      rubber: [row(6, (i) => block(.409, y - .018, i * .023, .008, .012, .02)),
        sides.map((s) => row(2, (i) => block(.408, y + .009 + i * .016, .069 * s, .009, .014, .021)))],
    });
    for (const s of sides) put('window-switch', {
      black: block(.097, .459, s * .056, .057, .009, .032),
      rubber: box(.045, .013, .025).rotateZ(-.12).translate(.097, .465, s * .056),
      bright: block(.088, .473, s * .056, .005, .001, .011, 0),
    });
  }
  for (const z of mini ? [-.555, -.181, .181, .555] : [-.546, -.159, .159, .56]) {
    const x = mini ? .444 : .454;
    put('vent-adjuster', {
      rubber: mini ? ring('x', x, dash, z, .046, .006, .042)
        : row(5, (i) => block(x, dash + i * .011, z, .009, .004, .073, .001)),
      silver: block(x - .005, dash, z, .011, .009, .022),
    });
  }
  for (const s of sides) put('demister-vent', {
    black: block(.648, dash + .113, .307 * s, .041, .007, .417),
    rubber: row(19, (i) => block(.648, dash + .117, .307 * s + i * .021, .034, .004, .004, 0)),
  });
}

// Flat webbing hangs outboard of the seat bolster and runs through the upper guide
// to a separate reel behind the pillar trim. A parked tongue sits on each front strap.
function seating({mini, put}, s) {
  const floor = mini ? .421 : .368;
  const x = mini ? -.571 : -.541, top = mini ? 1.161 : 1.057;
  const z = (mini ? .683 : .611) * s;
  const strip = (a, b) => {
    const [dx, dy, dz] = b.map((v, i) => v - a[i]);
    return box(.045, Math.hypot(dx, dy, dz), .003, {bevel: 0})
      .rotateX(Math.atan2(dz, dy)).rotateZ(-Math.atan2(dx, Math.hypot(dy, dz)))
      .translate(...a.map((v, i) => (v + b[i]) / 2));
  };
  const upper = [x, top, z];
  const bottom = [x + .08, .297, s * .61];
  const reel = [x, .418, .713 * s];
  const tongue = upper.map((v, i) => v * .59 + bottom[i] * .41);
  put('seat-belt', {
    tyre: [strip(bottom, upper), strip(reel, upper)],
    silver: [ring('z', ...bottom, .017, .039), block(...tongue, .053, .021, .009),
      block(tongue[0] + .033, tongue[1], tongue[2], .023, .016, .004)],
  });
  put('belt-guide', {
    black: [block(...upper, .073, .028, .024, .009), ring('z', x, top + .023, z + .017 * s, .021, .039)],
    steel: [ring('z', x, top + .023, z, .009, .019), block(x, top, z - s * .012, .052, .006, .004)],
  });
  put('belt-reel', {
    steel: [ring('x', ...reel, .032, .061), sides.map((k) => block(x + .033 * k, reel[1], reel[2], .006, .089, .076))],
    black: [ring('x', ...reel, .038, .049, .03), ring('x', x + .042, reel[1], reel[2], .031, .018)],
  });
  // Match the existing red release tabs moulded into the seat assembly.
  put('belt-buckle', {
    black: [block(.023, floor + .044, .097 * s, .067, .061, .036, .008),
      block(.023, floor + .081, .077 * s, .052, .019, .009)],
    steel: sweep([[-.074, floor - .047, .112 * s], [-.021, floor + .027, .095 * s], [.02, floor + .046, .095 * s]], .009),
  });
  const rear = mini ? [-.705, .548, .594 * s] : [-.657, .502, .461 * s];
  const shoulder = mini ? [-1.064, .973, .639 * s] : [-.974, .809, .512 * s];
  put('rear-belt', {tyre: strip(rear, shoulder), rubber: block(...shoulder, .073, .023, .058),
    steel: ring('z', ...rear, .014, .017)});
  for (const k of sides) {
    const trackZ = s * .338 + k * .139;
    put('seat-runner', {steel: [block(.022, .26, trackZ, .541, .018, .056),
      sides.map((end) => ring('y', .022 + end * .247, .271, trackZ, .009, .008))],
      silver: sides.map((edge) => block(.025, .277, trackZ + edge * .026, .454, .024, .005))});
  }
}

function trim({mini, put}, s) {
  const x = mini ? .364 : .324, radius = mini ? .082 : .091;
  put('door-speaker', {
    black: [ring('z', x, .421, .673 * s, radius, .051), ring('z', x, .421, .709 * s, radius * .52, .046)],
    steel: ring('z', x, .421, .643 * s, radius, .012, radius - .008),
    rubber: row(15, (i) => block(x, .421 + i * radius * .118, .642 * s,
      2 * radius * Math.sqrt(.86 - (i * .118) ** 2), .004, .008, 0)),
  });
  put('door-pocket', {leather: [block(-.048, .381, .61 * s, .457, .132, .021, .01),
    block(-.048, .32, .635 * s, .457, .017, .064),
    sides.map((k) => block(-.048 + k * .221, .381, .635 * s, .015, .133, .064))]});
  const vx = mini ? .201 : -.061, vy = mini ? 1.326 : 1.18, vz = (mini ? .355 : .303) * s;
  put('sun-visor', {inset: [block(vx, vy, vz, .147, .026, .363, .012), block(vx, vy - .016, vz, .098, .008, .18)],
    steel: ring('z', vx + .052, vy, vz, .006, .382),
    rubber: sides.map((k) => block(vx + .052, vy + .016, vz + .174 * k, .034, .042, .023))});
}

export function cabinDetail(c) {
  footwell(c);
  servicePoints(c);
  steeringControls(c);
  dashboard(c);
  for (const s of sides) { seating(c, s); trim(c, s); }
  const x = c.mini ? .242 : -.043, y = c.mini ? 1.345 : 1.244;
  c.put('cabin-lamp', {
    rubber: block(x, y, 0, .139, .024, .206, .011),
    bright: [block(x - .032, y - .014, 0, .048, .007, .171),
      sides.map((s) => ring('y', x + .026, y - .013, .064 * s, .022, .009))],
    silver: sides.map((s) => ring('y', x + .026, y - .013, .064 * s, .026, .01, .022)),
  });
  c.put('roof-switch', {
    black: block(x + .026, y - .015, 0, .053, .009, .041),
    steel: box(.042, .01, .033).rotateZ(.12).translate(x + .026, y - .021, 0),
    bright: block(x + .028, y - .026, 0, .003, .002, .014, 0),
  });
}
