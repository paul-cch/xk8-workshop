// Schematic manual transaxles, metres. The clutch disc, flywheel and outer
// castings already live in running-gear. The local Z axis here runs from the
// flywheel towards the gearbox end cover. Tooth shapes and counts are symbolic.
// R65 layout: MINI W10, manual transmission, Description and Operation (2004).
// G96 layout: 996 workshop manual, General 0-19, fig 332-97, and group 30/34.
// Fill/drain positions: R65 Service Information and 996 drawing 97-088.
import {box, cylinder, extrude, lathe, repeat, tube} from '../car/kit.js';
import {N} from '../i18n.js';

export const transmissionLabels = {
  'gearbox-fill': N('Manual gearbox filler plug'),
  'gearbox-drain': N('Manual gearbox drain plug'),
  'clutch-master': N('Clutch master cylinder'),
  'clutch-line': N('Clutch hydraulic line'),
  'clutch-slave': N('Clutch slave cylinder'),
  'clutch-fork': N('Clutch release fork'),
  'release-bearing': N('Clutch release bearing'),
  'release-guide': N('Release bearing guide sleeve'),
  'starter-ring': N('Flywheel starter ring gear'),
  'clutch-hub': N('Splined clutch hub'),
  'clutch-lining': N('Clutch friction linings'),
  'pressure-plate': N('Clutch pressure plate'),
  'diaphragm-spring': N('Clutch diaphragm spring'),
  'clutch-cover': N('Clutch cover'),
  'input-seal': N('Input shaft oil seal'),
  'input-shaft': N('Gearbox input shaft'),
  'output-shaft': N('Gearbox output shaft'),
  'shaft-bearings': N('Gearbox shaft bearings'),
  'gear-first': N('First gear pair'),
  'gear-second': N('Second gear pair'),
  'gear-third': N('Third gear pair'),
  'gear-fourth': N('Fourth gear pair'),
  'gear-fifth': N('Fifth gear pair'),
  'gear-sixth': N('Sixth gear pair'),
  'synchroniser': N('Synchroniser rings'),
  'shift-sleeve': N('Synchroniser sliding sleeves'),
  'shift-fork': N('Gear selector forks'),
  'shift-rail': N('Selector rails'),
  'shift-cable': N('Gear engagement cable'),
  'selector-cable': N('Gear selection cable'),
  'shift-linkage': N('Gearbox selector levers'),
  'final-pinion': N('Final drive pinion'),
  'final-ring': N('Differential crown wheel'),
  'diff-seal': N('Differential output seals'),
};
export const transmissionFamilies = {gearbox: Object.keys(transmissionLabels)};
export const transmissionExclusive = {r50: [], '996': ['gear-sixth']};

const TAU = Math.PI * 2;
const radial = (n, fn) => Array.from({length: n}, (_, i) => fn(TAU * i / n, i));
const disc = (r, length, z, inner = 0, seg = 20) => cylinder(r, length, {at: [0, 0, z], axis: 'z', inner, seg});
const block = (x, y, z, w, h, d) => box(w, h, d, {at: [x, y, z], bevel: .001});
const pipe = (points, r) => tube(points, r, {seg: 14, radial: 8});
const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];

// The profile is centred on the pitch circle. Keep a small gap around each
// tip and hollow the centre so the shaft and its bearing remain visible.
function gear(r, width, teeth, bore, phase = 0) {
  const step = TAU / teeth, tip = Math.min(.0025, step * r * .18);
  const outline = radial(teeth, (a) => [
    polar(r - tip, phase + a - step * .32), polar(r + tip, phase + a - step * .15),
    polar(r + tip, phase + a + step * .15), polar(r - tip, phase + a + step * .32),
  ]).flat();
  const holes = [radial(18, (a) => polar(bore, a))];
  return extrude(outline, width, {axis: 'z', holes}).translate(0, 0, -width / 2);
}

function clutch({mini, put}, mount, world) {
  // Leave the original flywheel and disc seats free. The linings bridge the
  // gap to the flywheel. The pressure ring backs onto a ventilated steel cover.
  const spinning = (id, parts) => mount(id, parts, [0, 0, 0], 1, 0);
  spinning('starter-ring', {steel: gear(.147, .011, 74, .144)});
  spinning('clutch-hub', {
    steel: disc(.0249, .035, .033, .011),
    bronze: repeat(block(.011, 0, .033, .003, .002, .035), radial(12, (a) => ({rot: [0, 0, a]}))),
  });
  spinning('clutch-lining', {rubber: [disc(.113, .01, .0165, .078, 32), disc(.113, .004, .0465, .078, 32)]});
  spinning('pressure-plate', {cast: disc(.115, .011, .054, .074, 32),
    steel: radial(6, (a) => block(.115, 0, .055, .014, .023, .009).rotateZ(a))});
  spinning('clutch-cover', {
    steel: [disc(.135, .004, .014, .117, 32), disc(.122, .004, .064, .082, 32)],
    cast: radial(6, (a) => box(.005, .041, .052, {bevel: .001}).rotateY(-.19).translate(.123, 0, .039).rotateZ(a)),
    bright: radial(6, (a) => disc(.007, .01, .018, 0, 6).translate(.127, 0, 0).rotateZ(a + Math.PI / 6)),
  });
  spinning('diaphragm-spring', {
    steel: disc(.09, .003, .061, .074, 32),
    silver: radial(16, (a) => extrude([[.026, -.003], [.078, -.013], [.078, .013], [.026, .003]], .003,
      {axis: 'z'}).rotateY(.31).translate(0, 0, .084).rotateZ(a)),
  });
  mount('release-guide', {steel: [disc(.017, .051, .095, .014), disc(.032, .005, .12, .017)]});
  mount('release-bearing', {silver: disc(.033, .009, .083, .0175),
    black: [disc(.028, .016, .095, .0175), disc(.035, .004, .099, .028)]});
  mount('input-seal', {rubber: disc(.021, .008, .127, .0105), bronze: disc(.023, .008, .127, .021)});
  const angle = mini ? 1.37 : .18;
  const lever = (g) => g.rotateZ(angle);
  mount('clutch-fork', {cast: [
    lever(block(0, .087, .094, .027, .096, .013)),
    lever(block(0, .044, .094, .074, .015, .013)),
    [-1, 1].map((s) => lever(block(.032 * s, .017, .094, .011, .047, .01))),
  ], steel: lever(disc(.011, .024, .097).translate(0, .07, 0))});
  const foot = polar(.129, Math.PI / 2 + angle);
  mount('clutch-slave', {
    cast: [disc(.019, .077, .199), disc(.029, .009, .17)], steel: disc(.006, .053, .132),
    rubber: [disc(.012, .028, .147, .006), disc(.012, .012, .243)],
  }, [...foot, 0]);
  const y = mini ? .547 : .493;
  put('clutch-master', {
    black: cylinder(.019, .103, {axis: 'x', at: [.725, y, .236]}),
    cast: [block(.675, y, .236, .009, .056, .047), block(.752, y + .022, .236, .016, .021, .016)],
    silver: cylinder(.006, .07, {axis: 'x', at: [.642, y, .236]}),
  });
  const slave = world(...foot, .248);
  const route = mini
    ? [[.837, .408, .117], [.976, .381, -.186], [1.34, .475, -.452], [slave[0], slave[1] + .058, -.431]]
    : [[.803, .363, .198], [.558, .251, .102], [-.542, .247, .098], [-.908, .35, .141], [-1.02, .49, .074]];
  put('clutch-line', {
    rubber: pipe([[.752, y + .029, .236], [.797, y + .095, .223], [.927, y + .108, .302]], .005),
    steel: pipe([[.776, y, .236], ...route, slave], .004),
  });
}

const gearIds = ['gear-first', 'gear-second', 'gear-third', 'gear-fourth', 'gear-fifth', 'gear-sixth'];

// Choose a sparse visual tooth pattern close to the published ratio. Radii
// and rotation use the catalogue ratios directly, independent of this pattern.
function toothPattern(ratio) {
  let n = 12, score = Infinity;
  for (let i = 11; i <= 38 && ratio * i < 48; i++) {
    const error = Math.abs(ratio - Math.round(i * ratio) / i);
    if (error < score) { score = error; n = i; }
  }
  return [n, Math.round(n * ratio)];
}

function gearset({mini, transmission}, mount, output) {
  const [x, y] = output;
  const dist = Math.hypot(x, y), a = Math.atan2(y, x);
  // On the R65 fifth is outboard, under the pressed end cap. From the
  // G96 bellhousing the forward pairs occur in order 4,3,6,5,2,1.
  const rows = mini ? [[1, .159], [2, .198], [3, .227], [4, .266], [5, .298]]
    : [[4, .361], [3, .409], [6, .442], [5, .49], [2, .523], [1, .571]];
  const width = mini ? .013 : .019;
  const end = mini ? .346 : .601;
  const start = mini ? .11 : .278;
  const journal = .0095;
  mount('input-shaft', {steel: disc(journal, end - .003, (end + .003) / 2, .004),
    silver: disc(.011, .012, end, .004, 8)}, [0, 0, 0], 1);
  mount('output-shaft', {steel: disc(journal, end - start, (start + end) / 2, .004),
    silver: disc(.011, .012, end, .004, 8)}, [x, y, 0], 0, 1);

  // In the R65 the loose wheels all turn on the output shaft. On G96
  // gears 3 through 6 the fixed wheels instead ride on the output shaft.
  for (const [n, z] of rows) {
    const ratio = transmission.ratios[n - 1], r = dist / (1 + ratio);
    const [ni, no] = toothPattern(ratio);
    const freeInput = !mini && n >= 3;
    const speed = freeInput ? [0, -ratio] : [1, 0];
    const id = gearIds[n - 1];
    mount(id, {steel: gear(r, width, ni, journal, a),
      silver: disc(.0118, width + .002, 0, journal)}, [0, 0, z], ...speed);
    mount(id, {cast: gear(dist - r, width, no, journal, a + Math.PI + Math.PI / no),
      steel: disc(.0125, width + .002, 0, journal)}, [x, y, z], -speed[0] / ratio, -speed[1] / ratio);
  }

  const near = mini ? .143 : .336;
  for (const centre of [[0, 0], output]) {
    for (const z of [near, end - .012]) {
      mount('shaft-bearings', {
        steel: [disc(.021, .011, 0, .018), disc(.013, .011, 0, journal)],
        bright: radial(10, (t) => disc(.0025, .009, 0, 0, 8).translate(...polar(.0155, t), 0)),
      }, [...centre, z]);
    }
  }

  // The collars are shown centred. The educational cutaway leaves out the
  // reverse idler and the detent system, and does not simulate a gear change.
  const selectors = mini ? [.1785, .2465, .319] : [.385, .466, .547];
  selectors.forEach((z, i) => {
    const onInput = !mini && i < 2;
    const [u, v] = onInput ? [0, 0] : output;
    const speed = onInput ? [1, 0] : [0, 1];
    const angle = (i - 1) * .86 + (onInput ? 0 : Math.PI - .31);
    mount('synchroniser', {bronze: (mini && i === 2 ? [-1] : [-1, 1]).map((s) =>
      disc(.024, .004, s * .01, .014))}, [u, v, z], ...speed);
    mount('shift-sleeve', {steel: disc(.025, .016, 0, journal),
      silver: [-1, 1].map((s) => disc(.029, .003, s * .0065, .025))}, [u, v, z], ...speed);
    const arc = lathe([[.0255, -.003], [.032, -.003], [.032, .003], [.0255, .003], [.0255, -.003]],
      {axis: 'z', seg: 16, arc: Math.PI}).rotateZ(angle + Math.PI);
    const [dx, dy] = polar(.061, angle + Math.PI / 2);
    mount('shift-fork', {cast: [arc, block(0, .045, 0, .01, .032, .006).rotateZ(angle),
      disc(.01, .013, 0, .005).translate(dx, dy, 0)]}, [u, v, z]);
    mount('shift-rail', {silver: disc(.005, end - near, (near + end) / 2)}, [u + dx, v + dy, 0]);
  });
}

function finalDrive({mini, axle, r, put, transmission}, mount, output) {
  const [x, y] = output;
  const diffZ = mini ? -.252 : 0;
  const [np, nc] = toothPattern(transmission.finalDrive);
  const d = Math.hypot(.105 - x, r - .339 - y);
  const radius = mini ? d / (1 + transmission.finalDrive) : .019;
  const ring = radius * transmission.finalDrive;
  const a = Math.atan2(r - .339 - y, .105 - x);
  if (mini) {
    mount('final-pinion', {steel: gear(radius, .016, np, .0095, a)}, [x, y, .124], 0, 1);
  } else {
    // The longitudinal pinion meets a transverse crown wheel at the axle.
    mount('final-pinion', {
      steel: lathe([[.01, -.014], [.014, -.014], [.021, .009], [.021, .014], [.01, .014]],
        {axis: 'z', seg: 24}),
      silver: radial(np, (t) => box(.003, .003, .024).rotateY(.27).translate(.018, 0, 0).rotateZ(t)),
    }, [x, y, .292], 0, 1);
  }
  const crown = put('final-ring', {
    cast: gear(ring, .015, nc, ring - .012, mini ? -a - Math.PI / nc : 0),
    steel: disc(ring - .012, .009, 0, .024),
    silver: radial(8, (t) => disc(.004, .013, 0, 0, 6).translate(ring - .019, 0, 0).rotateZ(t)),
  });
  crown.position.set(mini ? axle : -axle, r, mini ? -.245 : .018);
  put('diff-seal', {rubber: [-1, 1].map((s) => disc(.047, .009, 0, .026)
    .translate(mini ? axle : -axle, r, diffZ + s * (mini ? .082 : .157)))});
  return crown;
}

function linkage({mini, put, axle, r}) {
  // Two Bowden cables from the console. The MINI cables head through the
  // front bulkhead, while the Carrera pair continues rearward in the tunnel.
  const sign = mini ? 1 : -1;
  const endX = mini ? axle - .033 : -axle + .349;
  for (const s of [-1, 1]) {
    const start = [.189, .347, .032 * s];
    const y = mini ? .425 + .029 * s : r + .027 * s;
    const z = mini ? -.326 + .031 * s : .124;
    const end = [endX + .027 * s, y, z];
    const socket = end[0] - sign * .091;
    const route = mini
      ? [start, [.417, .29, .033 * s], [.724, .288, -.084 + .036 * s], [.936, .357, z], [socket, y, z]]
      : [start, [.016, .291, .031 * s], [-.305, .243, .032 * s], [-.493, y, z], [socket, y, z]];
    put(s < 0 ? 'shift-cable' : 'selector-cable', {
      rubber: pipe(route, .007),
      black: [cylinder(.011, .034, {axis: 'x', at: [socket, y, z]}), disc(.013, .013, 0, .006).translate(...end)],
      silver: cylinder(.004, .091, {axis: 'x', at: [(socket + end[0]) / 2, y, z]}),
    });
    put('shift-linkage', {
      cast: [block(start[0], .395, start[2], .016, .1, .013),
        block(end[0], y - .025, z - .012, .016, .061, .011)],
      steel: [disc(.006, .033, 0).translate(...end), disc(.009, .055, z - .033).translate(end[0], y - .05, 0)],
    });
  }
  put('shift-linkage', {steel: disc(.012, .093, 0).translate(.188, .427, 0)});
}

function plugs({mini, put, axle, r}) {
  // R65: two external hex heads on the differential face, drawing 44-03-110.
  // G96: a recessed socket on the case flank and one beneath the final drive.
  if (mini) {
    for (const [id, x, y] of [['gearbox-fill', -.061, .045], ['gearbox-drain', .035, -.078]]) {
      put(id, {
        silver: disc(.011, .009, -.347, 0, 6).translate(axle + x, r + y, 0),
        steel: disc(.014, .008, -.339).translate(axle + x, r + y, 0),
      });
    }
  } else {
    for (const [id, x, y, z] of [['gearbox-fill', .282, -.029, -.112], ['gearbox-drain', .028, -.123, .044]]) {
      const seat = put(id, {silver: disc(.017, .008, 0, .009),
        steel: disc(.011, .011, -.001, .007, 6), black: disc(.009, .001, -.006)});
      seat.position.set(-axle + x, r + y, z);
      seat.rotation.x = id === 'gearbox-fill' ? Math.PI : Math.PI / 2;
    }
  }
}

export function transmissionDetail(c) {
  const {mini, axle, put, transmission} = c;
  const turn = mini ? Math.PI : Math.PI / 2;
  const world = (x, y, z) => mini
    ? [axle + .105 - x, .339 + y, -.121 - z]
    : [-axle - .236 + z, .336 + y, -x];
  const moving = [];
  const mount = (id, parts, centre = [0, 0, 0], input = 0, output = 0) => {
    const object = put(id, parts);
    object.position.set(...world(...centre));
    object.rotation.y = turn;
    if (input || output) moving.push({object, input, output});
  };
  const axis = mini ? [.039, -.057] : [0, -.062];
  clutch(c, mount, world);
  gearset(c, mount, axis);
  const crown = finalDrive(c, mount, axis);
  linkage(c);
  plugs(c);
  return (crank, wheels) => {
    const inputAngle = mini ? -crank : crank;
    const outputAngle = (mini ? wheels : -wheels) * transmission.finalDrive;
    for (const {object, input, output} of moving) object.rotation.z = inputAngle * input + outputAngle * output;
    crown.rotation.z = -wheels;
  };
}
