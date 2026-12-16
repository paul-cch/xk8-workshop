// R50 W10 and early rear-drive 996.1. All routes follow the cutaway, not installation measurements.
// Layout references: MINI EMS2 Air Supply / Tank System, 16 14 015, and Carrera 996
// workshop groups 20, 24 and 26. The 996.1 uses the external filter and return circuit.
import {Quaternion, Vector3} from 'three';
import {N} from '../i18n.js';
import {box, cylinder, tube} from '../car/kit.js';

export const fuelLabels = {
  'fresh-air-duct': N('Fresh air intake duct'),
  'airbox-mount': N('Airbox mounting bushes'),
  'airbox-fixing': N('Air filter cover fasteners'),
  'intake-clamp': N('Intake hose clamps'),
  'tmap-sensor': N('Intake pressure and temperature sensor (TMAP)'),
  'mass-airflow': N('Mass airflow meter (MAF)'),
  'throttle-shaft': N('Throttle spindle'),
  'throttle-position': N('Throttle position sensor'),
  'throttle-bolt': N('Throttle body fasteners'),
  'tank-ring': N('Fuel sender locking rings'),
  'tank-seal': N('Fuel sender seals'),
  'fuel-sender': N('Fuel level sender and float'),
  'tank-crossover': N('In-tank transfer pipes'),
  'fuel-feed': N('Fuel supply line'),
  'fuel-return': N('Fuel return line'),
  'fuel-line-clip': N('Fuel pipe retaining clips'),
  'rail-feed': N('Fuel rail supply hose'),
  'fuel-regulator': N('Fuel pressure regulator'),
  'injector-clip': N('Injector retaining clips'),
  'injector-loom': N('Injector wiring harness'),
  'vapour-pipe': N('Tank vapour pipe'),
  'carbon-canister': N('Activated charcoal canister'),
  'purge-valve': N('Canister purge valve'),
  'purge-hose': N('Vapour purge line'),
  'manifold-bolt': N('Exhaust manifold fasteners'),
  'exhaust-shield': N('Exhaust heat shields'),
  'exhaust-flange': N('Exhaust pipe flanges'),
  'exhaust-clamp': N('Exhaust sleeve clamps'),
  'silencer-mount': N('Silencer supports'),
  'lambda-lead': N('Oxygen sensor leads'),
  'catalyst-core': N('Catalyst honeycomb'),
};

export const fuelFamilies = {
  intake: ['fresh-air-duct', 'airbox-mount', 'airbox-fixing', 'intake-clamp', 'tmap-sensor',
    'mass-airflow', 'throttle-shaft', 'throttle-position', 'throttle-bolt'],
  fuel: ['tank-ring', 'tank-seal', 'fuel-sender', 'tank-crossover', 'fuel-feed',
    'fuel-return', 'fuel-line-clip', 'rail-feed', 'fuel-regulator', 'injector-clip',
    'injector-loom', 'vapour-pipe', 'carbon-canister', 'purge-valve', 'purge-hose'],
  exhaust: ['manifold-bolt', 'exhaust-shield', 'exhaust-flange', 'exhaust-clamp', 'silencer-mount',
    'lambda-lead', 'catalyst-core'],
};

export const fuelExclusive = {r50: ['tmap-sensor', 'tank-crossover'], '996': ['mass-airflow', 'fuel-return']};

const sides = [-1, 1];
const block = (at, w, h, d, bevel = .002) => box(w, h, d, {at, bevel});
const disc = (axis, at, r, h, inner = 0, seg = 14) => cylinder(r, h, {axis, at, inner, seg});
const line = (points, r, seg = 12) => tube(points, r, {seg, radial: 7});
const link = (a, b, r) => line([a, b], r, 2);
const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Align local +y to a pipe centreline, including the sloping converter bodies.
function fitting(a, b, t) {
  const axis = new Vector3(...b).sub(new Vector3(...a)).normalize();
  const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis);
  return (g) => g.applyQuaternion(turn).translate(...between(a, b, t));
}

function air({mini, axle, put}, x) {
  const [bx, y, bz, w, d] = mini ? [axle + .192, .663, -.347, .118, .098] : [x - .244, .624, .163, .082, .165];
  const corners = sides.flatMap((s) => sides.map((t) => [bx + s * w, y, bz + t * d]));
  put('airbox-fixing', {
    steel: corners.map(([a, h, b]) => disc('y', [a, h - .029, b], .004, .063)),
    silver: corners.map((p) => disc('y', p, .008, .009, .003, 8)),
  });
  const mounts = sides.map((s) => [bx, mini ? .449 : .483, bz + s * d * .7]);
  put('airbox-mount', {
    rubber: mounts.map((p) => disc('y', p, .021, .029, .008)),
    steel: mounts.map((p) => disc('y', p, .008, .047)),
  });
  // The hatch takes air from the nose. The Carrera picks it up under the rear lid.
  put('fresh-air-duct', mini ? {
    black: [line([[bx + .089, .538, bz], [1.6, .603, -.367], [1.61, .646, -.301], [1.656, .657, -.257]], .043),
      block([1.657, .657, -.257], .072, .052, .146, .012)],
    rubber: block([1.694, .657, -.257], .006, .042, .127),
  } : {
    black: [line([[bx - .072, .547, .215], [bx - .135, .61, .207], [bx - .134, .686, .171]], .049),
      block([bx - .134, .69, .171], .112, .046, .186, .016)],
    rubber: block([bx - .134, .713, .171], .094, .009, .167),
  });
  const joints = mini ? [
    [[axle + .205, .588, -.265], [axle + .297, .574, -.197]],
    [[axle + .282, .479, -.107], [axle + .297, .574, -.197]],
  ] : [
    [[x - .121, .574, 0], [x - .194, .62, -.073]],
    [[x - .262, .568, .064], [x - .285, .611, -.019]],
  ];
  put('intake-clamp', {silver: joints.map(([a, b]) => {
    const mount = fitting(a, b, .32);
    return [mount(cylinder(.048, .011, {inner: .044})), mount(block([.048, 0, 0], .011, .017, .021))];
  })});
  if (mini) {
    // Single combined pressure and temperature probe in the W10 inlet manifold.
    const p = x + .239;
    put('tmap-sensor', {
      black: [block([p + .009, .458, .117], .022, .039, .044), block([p + .021, .456, .143], .029, .026, .042)],
      steel: [disc('x', [p - .008, .458, .115], .01, .032), disc('x', [p + .009, .458, .089], .007, .024, 0, 6)],
    });
  } else {
    const m = fitting(...joints[1], .6);
    put('mass-airflow', {
      black: [m(cylinder(.052, .039, {inner: .045})), m(block([.054, 0, 0], .024, .036, .049)),
        m(block([.072, 0, .021], .015, .029, .049))],
      silver: [m(block([.027, 0, 0], .046, .01, .014)), sides.map((s) => m(disc('x', [.067, 0, s * .018], .0045, .004)))],
    });
  }
  const tx = mini ? x + .182 : x - .127, ty = mini ? .455 : .574, tz = mini ? -.08 : 0;
  const side = mini ? -1 : 1;
  put('throttle-shaft', {bronze: disc('y', [tx, ty, tz], .005, .122)});
  put('throttle-position', {
    black: [disc('y', [tx, ty + side * .061, tz], .026, .025), block([tx + .023, ty + side * .062, tz], .042, .021, .026)],
    steel: sides.map((s) => disc('y', [tx, ty + side * .074, tz + .019 * s], .004, .006, .002)),
  });
  put('throttle-bolt', {steel: sides.flatMap((s) => sides.map((k) => {
    const at = (v) => mini ? [tx + .034 * s, ty + .035 * k, -.054 + v] : [x - .107 + v, ty + .039 * k, .038 * s];
    const axis = mini ? 'z' : 'x';
    return [disc(axis, at(0), .004, .049), disc(axis, at(-.026), .008, .009, 0, 6)];
  }))});
}

function tank({put, mini}) {
  const x = mini ? -.726 : 1.046, top = mini ? .3985 : .4915;
  for (const s of mini ? sides : [1]) {
    const z = mini ? s * .17 : 0;
    put('tank-ring', {
      steel: [disc('y', [x, top + .006, z], .088, .019, .072, 24),
        Array.from({length: 12}, (_, i) => box(.014, .017, .011).translate(.087, 0, 0)
          .rotateY(i * Math.PI / 6).translate(x, top + .01, z))],
    });
    put('tank-seal', {rubber: disc('y', [x, top - .009, z], .082, .009, .068, 24)});
    const hinge = [x - .052, top - .07, z + .037 * s];
    const float = [x - .088, top - (mini ? .108 : .17), z + .176 * s];
    put('fuel-sender', {
      black: [block(hinge, .035, .055, .041), block(float, .071, .03, .037, .011)],
      silver: [disc('x', hinge, .011, .044), line([hinge, [x - .081, hinge[1], hinge[2]], float], .003)],
    });
  }
  if (mini) {
    put('tank-crossover', {rubber: sides.map((s) => line([[x, .321, .17], [x + .067, .324, .116],
      [x + .076, .36 + .017 * s, 0], [x + .065, .342, -.107], [x, .323 + s * .019, -.17]], .007))});
  }
}

function fuelLines({mini, put}, x) {
  // On the early Carrera 2 the inline filter sits in the centre tunnel.
  const join = mini ? [.761, .272, -.229] : [-.902, .245, -.055];
  const outlet = mini ? [x + .126, .516, -.088] : [x + .195, .476, -.265];
  const baseZ = mini ? -.229 : -.055;
  const feed = mini ? [[-.726, .407, -.17], [-.594, .412, -.182], [-.515, .251, baseZ],
    [-.442, .185, baseZ]] : [[1.046, .504, -.032], [.845, .441, baseZ], [.746, .22, baseZ]];
  // Keep long hard lines straight between clips, with separate bends at either end.
  const end = mini ? [.64, .185, baseZ] : [-.155, .22, baseZ];
  put('fuel-feed', {
    steel: [line(feed, .006, 15), link(feed.at(-1), end, .006),
      mini ? line([end, [.706, .197, baseZ], join], .006) : link([-.335, .22, baseZ], join, .006)],
    bright: [disc('x', join, .01, .039), !mini && sides.map((s) => disc('x', [-.245 + s * .095, .22, baseZ], .01, .018))],
  });
  const engineFeed = mini ? [join, [.91, .374, -.173], [1.071, .549, -.137], [x + .068, .577, -.134], outlet]
    : [join, [-1.046, .355, -.236], [-1.267, .484, -.262], outlet];
  put('rail-feed', {rubber: [line(engineFeed, .008, 26), !mini && line([outlet,
    [x + .247, .502, -.202], [x + .254, .51, .197], [x + .195, .476, .265]], .007, 22)],
    bright: disc(mini ? 'z' : 'x', outlet, .015, .032)});
  put('fuel-line-clip', {
    black: [-.381, .078, .568].map((a) => block([a, mini ? .187 : .22, mini ? baseZ : -.043], .019, .023, mini ? .029 : .053)),
  });
  const [rx, ry, rz] = mini ? [-.698, .351, -.17] : [x - .178, .507, .265];
  put('fuel-regulator', {
    cast: [disc('y', [rx, ry, rz], .022, .041), disc('y', [rx, ry + .007, rz], .025, .007)],
    bronze: disc('y', [rx, ry + .024, rz], .007, .017),
    ...(!mini && {rubber: line([[rx, ry + .031, rz], [rx + .076, ry + .091, .254], [x - .111, .57, .115]], .004)}),
  });
  if (!mini) put('fuel-return', {
    steel: [line([[x - .176, .497, .265], [x + .183, .486, .274], [-1.115, .371, .186],
      [-.901, .225, -.03], [-.672, .22, -.03]], .005, 28),
      link([-.672, .22, -.03], [.723, .22, -.03], .005),
      line([[.723, .22, -.03], [.841, .405, -.021], [1.046, .502, .021]], .005, 14)],
  });
}

function vapours({mini, put}, x) {
  // Both canisters are inside the right wing, at opposite ends of the cars.
  const [a, b, z] = mini ? [-.893, .494, .554] : [.879, .509, .541];
  const tankPort = [a + .034, b + .094, z];
  const purgePort = [a - .034, b + .094, z];
  put('carbon-canister', {
    rubber: [block([a, b, z], .143, .167, .08, .019), [tankPort, purgePort].map((p) => disc('y', p, .012, .029))],
    steel: [block([a, b, z], .147, .023, .085), block([a, b, z - .045], .179, .02, .009)],
  });
  put('vapour-pipe', {black: line([mini ? [-.727, .39, .371] : [1.051, .485, .279],
    [a + .096, b + .014, .441], [a + .066, b + .108, .511], tankPort], .007)});
  const [u, v, w] = mini ? [x + .123, .585, .318] : [x + .116, .557, .108];
  put('purge-valve', {
    black: [disc('z', [u, v, w], .021, .054), block([u + .016, v + .012, w], .032, .022, .026)],
    steel: disc('z', [u, v, w], .022, .012, .018),
  });
  const route = mini
    ? [[-.699, .501, .432], [-.475, .187, .318], [.634, .187, .318], [1.038, .371, .311], [x, .568, .351]]
    : [[.835, .396, .374], [.663, .195, .124], [-.785, .195, .124], [-1.147, .392, .226], [x + .207, .56, .134]];
  put('purge-hose', {rubber: [
    line([purgePort, [a - .037, b + .132, z - .06], route[0], route[1]], .006, 18),
    link(route[1], route[2], .006),
    line([route[2], route[3], route[4], [u, v, w + .026]], .006, 22),
    line([[u, v, w - .026], mini ? [x + .176, .579, .285] : [x + .159, .538, .066],
      mini ? [x + .185, .459, .286] : [x + .11, .565, .041]], .006),
  ]});
}

function portHardware({mini, put}, x, side) {
  const ports = mini ? [.253, .16, .067, -.026] : [-1, 0, 1].map((k) => x + k * .122 + side * .012);
  const clip = (p, offset) => mini ? [x + .11, .521 + offset, p] : [p, .462, (.275 + offset) * side];
  put('injector-clip', {bright: ports.map((p) => [
    disc(mini ? 'x' : 'y', clip(p, 0), .016, .006, .012),
    block(clip(p, .013), .02, .008, .014),
  ])});
  const main = (p) => mini ? [x + .109, .579, p] : [p, .505, .224 * side];
  put('injector-loom', {
    black: [link(main(ports[0]), main(ports.at(-1)), .009),
      ports.map((p) => link(main(p), mini ? [x + .121, .532, p] : [p, .48, .248 * side], .005))],
    rubber: ports.map((p) => block(main(p), .021, .019, .02)),
  });
  // The port rows and bank stagger match the two exhaust castings.
  put('manifold-bolt', {steel: ports.map((p) => sides.map((d) => {
    const at = (l) => mini ? [x - .143 - l, .535 + d * .028, p] : [p + .028 * d, .251 - l, .336 * side];
    const axis = mini ? 'x' : 'y';
    return [disc(axis, at(0), .004, .036), disc(axis, at(.018), .008, .009, 0, 6)];
  }))});
}

function converter({mini, axle, put}, x, s) {
  const a = mini ? [axle - .227, .307, .115] : [x + .187, .179, s * .403];
  const b = mini ? [axle - .31, .186, .102] : [x - .078, .184, s * .516];
  const place = fitting(a, b, .5);
  const rad = mini ? .061 : .047, length = mini ? .102 : .207;
  // A coarse substrate section. Offset columns by half a cell so the six sides meet.
  const cells = [], cell = rad / 4.5;
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) {
      if (Math.abs(i + j) > 2) continue;
      const centre = [1.5 * cell * i, 0, Math.sqrt(3) * cell * (j + i / 2)];
      cells.push(place(disc('y', centre, cell, length, cell - .0008, 6)));
    }
  }
  put('catalyst-core', {bronze: cells, steel: place(cylinder(rad + .002, length, {inner: rad}))});
  // The MINI catalyst is part of the header. The joint is downstream of it.
  const flange = mini ? fitting([axle - .302, .206, .103], [.693, .166, .022], .27) : fitting(a, b, -.034);
  put('exhaust-flange', {
    steel: sides.map((d) => flange(disc('y', [0, d * .005, 0], .049, .009, .026, 22))),
    bright: sides.map((d) => [flange(disc('y', [d * .039, 0, 0], .005, .037)),
      flange(disc('y', [d * .039, .013, 0], .008, .007, 0, 6))]),
  });
  const sensor = mini ? [[axle - .228, .363, .161], [axle - .341, .24, .101]]
    : [[x + .183, .221, s * .43], [x - .087, .255, s * .522]];
  const end = (i) => mini ? [axle - .288, .506, .223 + i * .038] : [x + .096 - i * .093, .434, s * .476];
  put('lambda-lead', {
    black: sensor.map(([u, v, w], i) => line([[u, v, w], [u - .019, v + .034, w + .026 * s],
      [u - .066, v + .102, mini ? .246 : s * .48], end(i)], .004, 18)),
    rubber: sensor.map((_, i) => block(end(i), .024, .046, .022)),
  });
}

function exhaust({mini, put}, x, s) {
  const [u, v, w] = mini ? [-1.452, .224, .51] : [x - .21, .333, .591 * s];
  // Rolled edges and stiffening ribs distinguish the pressed heat shields from the floor.
  const h = v + (mini ? .125 : .138);
  put('exhaust-shield', {silver: [
    block([u, h, w], .415, .004, .251),
    sides.map((d) => block([u, h - .018, w + d * .123], .414, .038, .004)),
    [-2, -1, 0, 1, 2].map((k) => block([u, h + .003, w + k * .046], .353, .005, .009)),
    mini && [block([.131, .235, .023], .612, .004, .171),
      sides.map((d) => block([.131, .215, .023 + d * .083], .611, .042, .004))],
  ]});
  const clamp = mini ? fitting([.693, .166, .022], [.386, .165, .023], .52)
    : fitting([x - .073, .184, s * .514], [x - .184, .19, s * .591], .55);
  const r = mini ? .026 : .03;
  put('exhaust-clamp', {
    cast: [clamp(cylinder(r + .004, .066, {inner: r})),
      sides.map((d) => clamp(block([r + .006, 0, d * .006], .015, .046, .005)))],
    silver: sides.map((d) => clamp(disc('z', [r + .007, d * .013, 0], .004, .033))),
  });
  // The R50 silencer hangs on rubber isolators. Carrera brackets support each side box.
  if (mini) {
    const pins = sides.map((d) => [u + d * .124, v + .071, w - .135]);
    put('silencer-mount', {
      steel: pins.map(([a, b, z]) => [disc('z', [a, b, z + .041], .007, .117),
        line([[a, b + .042, z], [a, b + .042, z - .04], [a, .443, z - .041]], .007)]),
      rubber: pins.map(([a, b, z]) => block([a, b + .021, z], .047, .08, .022, .009)),
    });
  } else {
    put('silencer-mount', {
      steel: [block([u + .126, v, w - .101 * s], .103, .132, .019),
        sides.map((d) => line([[u + .127, v + d * .044, w - .1 * s], [u + .223, v + d * .041, w - .117 * s],
          [u + .311, v + .048, .385 * s]], .014))],
      silver: sides.map((d) => disc('z', [u + .124, v + d * .048, w - .115 * s], .011, .019, 0, 6)),
    });
  }
}

export function fuelDetail(c) {
  const x = c.mini ? c.axle + .105 : -c.axle - .492;
  air(c, x);
  tank(c);
  fuelLines(c, x);
  vapours(c, x);
  for (const s of c.mini ? [1] : sides) {
    portHardware(c, x, s);
    converter(c, x, s);
    exhaust(c, x, s);
  }
}
