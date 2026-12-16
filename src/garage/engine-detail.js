// Service joints follow the illustrative castings and pipe ends in running-gear.js.
// A joint marks the interface even where the seal is formed in place. Shapes and
// fixings are visual cues, not a template, a torque sequence or quantities to order.
import {box, cylinder, extrude, lathe} from '../car/kit.js';

const sides = [-1, 1];
const ring = (axis, r, bore, at, h = .004) => cylinder(r, h, {axis, inner: bore, at, seg: 24});
const rect = (w, h, b) => [
  [-w, -h + b], [-w + b, -h], [w - b, -h], [w, -h + b],
  [w, h - b], [w - b, h], [-w + b, h], [-w, h - b],
];
function joint(axis, w, h, at, lip = .008) {
  const holes = [rect(w - lip, h - lip, .011)];
  return extrude(rect(w, h, .016), .004, {holes, axis}).translate(...at);
}

function oilSystem({mini, put}, x) {
  const axis = mini ? 'z' : 'x';
  for (const flywheel of [false, true]) {
    const centre = mini ? [x, .339, flywheel ? -.096 : .323] : [x + (flywheel ? .232 : -.232), .336, 0];
    const r = flywheel ? .049 : .037;
    put(flywheel ? 'rear-main-seal' : 'crank-seal', {
      rubber: ring(axis, r, .017, centre, .009),
      steel: ring(axis, r - .002, r - .005, centre, .011),
    });
  }
  put('oil-filter-seal', {rubber: ring('y', .051, .047, mini ? [x - .168, .492, -.047] : [x + .152, .177, -.209])});
  put('filler-seal', {rubber: ring('y', .036, .03, mini ? [x - .066, .678, -.033] : [x - .231, .659, .449])});
  const [y, z, w, d] = mini ? [.285, .106, .118, .18] : [.228, 0, .19, .158];
  put('sump-seal', {rubber: joint('y', w, d, [x, y, z], .011)});
  const bolts = [];
  for (const sign of sides) {
    for (const k of [-1, -.5, 0, .5, 1]) bolts.push([x + (w - .006) * sign, z + k * (d - .024)]);
    for (const k of [-.55, 0, .55]) bolts.push([x + w * k, z + (d - .006) * sign]);
  }
  put('sump-bolt', {steel: bolts.map(([a, b]) => [
    cylinder(.003, .027, {at: [a, y, b], seg: 8}),
    cylinder(.006, .006, {at: [a, y - .015, b], seg: 6}),
  ])});
  const screenY = mini ? .21 : .19;
  const centre = [x, screenY, -.074];
  const grid = [];
  for (let k = -5; k <= 5; k++) {
    const offset = k * .006;
    const span = 2 * Math.sqrt(.033 ** 2 - offset ** 2);
    grid.push(box(.002, .001, span, {at: [x + offset, screenY, -.074], bevel: 0}),
      box(span, .001, .002, {at: [x, screenY + .001, -.074 + offset], bevel: 0}));
  }
  const neck = .228 - screenY;
  put('oil-strainer', {
    cast: [ring('y', .036, .032, centre, .007), lathe([[.035, 0], [.011, neck], [.008, neck], [.032, 0], [.035, 0]])
      .translate(...centre)],
    steel: grid,
  });
}

export function engineDetail(c) {
  const {mini, axle, put} = c;
  const x = mini ? axle + .105 : -axle - .492;
  oilSystem(c, x);
  put('thermostat-seal', {rubber: ring('z', .042, .037, mini ? [x + .03, .505, -.108] : [x - .206, .268, -.195])});
  put('throttle-seal', {rubber: mini
    ? ring('z', .048, .036, [x + .182, .455, -.04])
    : ring('x', .053, .044, [x - .097, .574, 0])});
  for (const side of mini ? [1] : sides) {
    const ports = mini ? [.253, .16, .067, -.026] : [-1, 0, 1].map((k) => x + k * .122 + side * .012);
    put('cover-seal', {rubber: mini
      ? joint('y', .138, .221, [x, .598, .112])
      : joint('z', .21, .094, [x, .347, side * .383])});
    put('intake-seal', {rubber: ports.map((p) => mini
      ? ring('x', .031, .023, [x + .124, .546, p])
      : ring('y', .044, .035, [p, .454, .33 * side]))});
    put('manifold-seal', {steel: ports.map((p) => mini
      ? ring('x', .028, .018, [x - .127, .536, p])
      : ring('y', .031, .02, [p, .262, .337 * side]))});
    put('injector-seal', {rubber: ports.map((p) => mini
      ? [ring('x', .014, .01, [x + .119, .518, p]), ring('x', .014, .01, [x + .072, .531, p])]
      : [ring('y', .014, .01, [p, .47, .27 * side]), ring('y', .014, .01, [p, .442, .294 * side])])});
  }
}
