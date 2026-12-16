// MINI Cooper R50, three-door hatch. The bonnet wraps the front wings.
// Coordinates are metres from the axle midpoint, x forward, y up.
import * as THREE from 'three';
import {box, merge, seg, tube} from '../car/kit.js';

const {cos, sin, PI, sqrt, abs} = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const samples = (n, fn) => Array.from({length: n + 1}, (_, i) => fn(i / n));

// Two-parameter surface. Neighbouring panels use the same boundary functions.
function patch(nx, ny, point) {
  const pos = [], indices = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    pos.push(...point(i / nx, j / ny));
    if (i && j) {
      const d = j * (nx + 1) + i, a = d - nx - 2;
      indices.push(a, a + 1, d, a, d, d - 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const oval = (centre, radii) => new THREE.SphereGeometry(1, seg(24), seg(12)).scale(...radii).translate(...centre);
const finish = (color, roughness, metalness = 0, other = {}) =>
  new THREE.MeshStandardMaterial({color, roughness, metalness, side: THREE.DoubleSide, ...other});

export function buildBody(spec, add) {
  const paint = new THREE.MeshPhysicalMaterial({
    color: spec.color, metalness: .23, roughness: .26, clearcoat: .92, clearcoatRoughness: .14, side: THREE.DoubleSide,
  });
  const white = finish(0xfbf9f2, .27, .18);
  const chrome = finish(0xe0e6eb, .17, .67);
  const black = finish(0x101418, .22, .21);
  const plastic = finish(0x24262a, .57);
  const gap = finish(0x0c0c0e, .67);
  const lens = finish(0xcae1ee, .14, .33);
  const amber = finish(0xff9423, .22, .24);
  const red = finish(0xbe0412, .2, .24);
  const glass = finish(0x405961, .12, .13, {transparent: true, opacity: .49, depthWrite: false});
  const batches = new Map();
  const separate = new Set(['doors', 'lamps', 'mirror', 'door-handle', 'wiper', 'headlight', 'tail-light',
    'plate-light', 'mirror-glass', 'mirror-base', 'sill-cover', 'quarter-glass', 'door-glass',
    'waist-seal', 'fog-light', 'repeater-lamp', 'headlight-seal', 'tail-seal', 'number-plate']);
  // A door and a lamp cluster each need their own pivot for explode and focus.
  function put(id, mat, ...pieces) {
    for (const piece of pieces) {
      let key = id;
      if (separate.has(id)) {
        piece.computeBoundingBox();
        const c = piece.boundingBox.getCenter(new THREE.Vector3());
        key += abs(c.z) < .08 ? '-centre' : c.z > 0 ? '-right' : '-left';
        if (id === 'lamps' || id === 'wiper' || id === 'number-plate') key += c.x > 0 ? '-front' : '-rear';
      }
      if (!batches.has(key)) batches.set(key, {id, materials: new Map()});
      const {materials} = batches.get(key);
      if (!materials.has(mat)) materials.set(mat, []);
      materials.get(mat).push(piece);
    }
  }
  const line = (id, mat, radius, points, closed = false) =>
    put(id, mat, tube(points, radius, {radial: 6, seg: Math.max(6, points.length * 2), closed}));

  const axle = spec.wheelbase / 2, r = spec.radius, arch = r + .049;
  const half = spec.width / 2, nose = spec.length / 2 + .047, tail = nose - spec.length;
  const front = 1.613, back = -1.608, hinge = .602, door = -.555, sill = .176;
  const width = y => half - .034 - .046 * ((y - .56) / .43) ** 2;
  const belt = x => .908 - .029 * (x - hinge);
  const side = (s, x, y, offset = 0) => [x, y, s * (width(y) + offset)];

  // t runs from the screen to the leading edge. The shoulders swell over
  // each lamp while the centre rolls down to the top of the grille.
  const corner = u => .47 * u ** 2 + .32 * u ** 6 + .21 * u ** 18;
  const cowl = u => hinge + .113 * (1 - u * u);
  function hood(u, t, offset = 0) {
    const x = lerp(cowl(u), nose - .027 - (nose - .027 - front) * corner(u), t);
    const shoulder = Math.exp(-((abs(u) - .755) ** 2) / .032);
    const y = .908 + (.022 * (1 - u ** 4) + .054 * shoulder * sin(PI * t ** 2)) * (1 - t ** 4)
      - .107 * t ** 2 - .251 * t ** 6;
    return [x + offset * t, y + offset * (1 - .65 * t), u * width(y)];
  }
  put('bonnet', paint, patch(seg(48), seg(36), (a, t) => hood(2 * a - 1, t)));
  line('bonnet', gap, .0045, samples(32, a => hood(a * 2 - 1, 0)));
  line('bonnet', gap, .005, samples(32, a => hood(a * 2 - 1, 1)));

  // Actual cutouts, with the arc sampled in angle to keep the vertical ends
  // smooth. The mouldings turn in at the inner lip and down to the sills.
  for (const s of [-1, 1]) {
    const panel = (id, xs, floor, top) => {
      put(id, paint, patch(xs.length - 1, 12, (u, v) => {
        const x = xs[Math.round((xs.length - 1) * u)];
        return side(s, x, lerp(floor(x), top(x), v));
      }));
    };
    const interval = (a, b, n = 8) => samples(n, t => lerp(a, b, t));
    const arc = x => r + sqrt(Math.max(0, arch ** 2 - (abs(x) - axle) ** 2));
    const wing = x => hood(1, (x - hinge) / (front - hinge))[1];
    for (const k of [-1, 1]) {
      const centre = k * axle;
      panel(k > 0 ? 'bonnet' : 'body', samples(seg(44), t => centre - arch * cos(t * PI)), arc, k > 0 ? wing : belt);
      const flared = (angle, d, w) => [centre + d * cos(angle), r + d * sin(angle), s * w];
      const section = [[arch - .023, half - .099], [arch - .023, half - .071], [arch - .003, half - .05], [arch - .003, half - .01], [arch + .005, half],
        [arch + .031, half - .002], [arch + .06, half - .023], [arch + .066, half - .047]];
      put('body', plastic, patch(seg(48), section.length - 1, (t, v) =>
        flared(t * PI, ...section[Math.round(v * (section.length - 1))])));
      for (const end of [-1, 1]) {
        put('body', plastic, patch(4, section.length - 1, (u, v) => {
          const [d, w] = section[Math.round(v * (section.length - 1))];
          const y = lerp(r, k < 0 && end < 0 ? .226 : .157, u);
          return [centre + end * d, y, s * (w - .024 * u)];
        }));
      }
    }
    const lip = x => x < -axle ? .231 : sill;
    panel('body', interval(back, -axle - arch), lip, belt);
    panel('body', interval(-axle + arch, door), lip, belt);
    panel('doors', interval(door, hinge, 16), lip, belt);
    panel('body', interval(hinge, axle - arch), lip, () => .55);
    panel('bonnet', interval(hinge, axle - arch), () => .55, wing);
    panel('body', interval(axle + arch, front), lip, () => .55);
    panel('bonnet', interval(axle + arch, front), () => .55, wing);
    put('sill-cover', plastic, box(2 * (axle - arch), .089, .073, {at: [0, .196, s * .768], bevel: .013}));
    for (const x of [door, hinge]) line('doors', gap, .004, samples(14, t => side(s, x, lerp(.23, belt(x), t))));
    line('doors', gap, .0035, samples(14, t => side(s, lerp(door, hinge, t), .243)));
    line('bonnet', gap, .004, samples(12, t => side(s, lerp(hinge, axle - .245, t), .55)));
    line('bonnet', gap, .004, samples(8, t => side(s, lerp(axle + .245, front, t), .55)));

    // Recessed pulls, wing repeater and side scuttle.
    put('door-handle', black, oval(side(s, -.403, .834), [.076, .026, .009]));
    line('door-handle', chrome, .012, [[-.493, .837, s * .785], [-.464, .837, s * .812],
      [-.34, .837, s * .813], [-.322, .837, s * .784]]);
    put('door-handle', chrome, oval(side(s, -.486, .836, .01), [.023, .019, .014]));
    put('bonnet', black, oval(side(s, .738, .742), [.114, .032, .014]));
    for (const dy of [-.01, .006]) line('bonnet', plastic, .004, [side(s, .70, .742 + dy, .014), side(s, .832, .742 + dy, .011)]);
    put('repeater-lamp', chrome, oval(side(s, .666, .742, .01), [.035, .03, .015]));
    put('repeater-lamp', amber, oval(side(s, .666, .742, .022), [.022, .019, .009]));
  }

  // The front and rear valances share the shoulder profiles. Inset the
  // bottom and corners to follow the tyre clearance behind the plastic trim.
  function face(k, u, y, extra = 0) {
    const lead = k === 1;
    const inset = lead ? .027 * ((y - .40) / .15) ** 2 : .033 * ((y - .51) / .36) ** 2;
    const centre = lead ? nose - inset : tail + inset;
    const x = lerp(centre, lead ? front : back, corner(u));
    return [x + k * extra, y, u * width(y)];
  }
  for (const k of [-1, 1]) {
    const bottom = k > 0 ? sill : .231;
    const end = k > 0 ? .55 : .56;
    const apron = (low, high) => patch(seg(48), 8, (a, v) => face(k, 2 * a - 1, lerp(low, high, v)));
    const bumper = k > 0 ? 'front-bumper' : 'rear-bumper';
    put(k > 0 ? 'front-valance' : 'rear-valance', plastic, apron(bottom, bottom + .058));
    put(bumper, paint, apron(bottom + .058, end));
    put(bumper, gap, apron(end - .004, end).translate(k * .002, 0, 0));
    // Rounded chrome bumper blades.
    for (const s of [-1, 1]) {
      const from = k > 0 ? .348 : 0;
      const bar = patch(22, 8, (u, v) => face(k, s * lerp(from, .936, u),
        .382 + .028 * cos(v * PI), .004 + .018 * sin(v * PI)));
      put(bumper, chrome, bar, oval(face(k, s * .936, .382, .003), [.022, .028, .016]));
      if (from) put(bumper, chrome, oval(face(k, s * from, .382, .003), [.018, .027, .019]));
    }
  }

  // Grille slats sit on the curved skin, as do both halves of the surround.
  function grille(u, v, d = .01) {
    return hood(u * (.566 - .084 * v - .107 * v ** 5), 1 - .068 * v, d);
  }
  put('grille', gap, patch(30, 10, (u, v) => grille(2 * u - 1, v)));
  for (const v of [.18, .39, .6, .81, 1]) {
    line('grille', chrome, v === 1 ? .011 : .006, samples(20, t => grille(2 * t - 1, v, .021)));
  }
  for (const s of [-1, 1]) line('grille', chrome, .012, samples(10, v => grille(s, v, .02)));
  const lower = (u, v, d) => face(1, u * (.49 + .067 * sqrt(v)), .452 + .062 * v, d);
  put('grille', black, patch(30, 8, (u, v) => lower(2 * u - 1, v, .008)));
  for (const v of [0, .39, .74]) line('grille', chrome, v ? .005 : .01, samples(20, a => lower(2 * a - 1, v, .017)));
  for (const s of [-1, 1]) line('grille', chrome, .011, samples(8, v => lower(s, v, .017)));
  put('grille', gap, patch(30, 8, (u, v) => face(1, (u * 2 - 1) * (.44 - .074 * v ** 3), .197 + .104 * v, .014)));
  for (let i = -10; i <= 10; i++) line('grille', plastic, .004, samples(4, v => face(1, i * .035, .207 + .083 * v, .018)));
  put('number-plate', black, box(.023, .111, .513, {at: [nose + .001, .36, 0], bevel: .01}));

  // Lens, bezel and reflector rings follow the double curvature of the clamshell.
  for (const s of [-1, 1]) {
    function lamp(turn, radius, d) {
      const a = turn * 2 * PI;
      return hood(s * (.753 + .155 * radius * cos(a)), .853 + .121 * radius * sin(a), d);
    }
    put('headlight-seal', gap, patch(seg(48), 2, (a, t) => lamp(a, 1.02, lerp(-.003, .019, t))));
    put('headlight', lens, patch(seg(48), 10, (a, v) => lamp(a, v, .018 + .019 * (1 - v * v))));
    for (const [material, size, radius, depth] of [[gap, .011, 1.03, .011], [chrome, .013, 1, .024],
      [white, .005, .89, .029]]) {
      line(material === gap ? 'headlight-seal' : 'headlight', material, size, samples(31, a => lamp(a * 31 / 32, radius, depth)), true);
    }
    // Main reflector and pilot bulbs are clustered low behind each lens.
    const reflector = (u, v, d) => hood(s * (.753 + .136 * u), .892 + .089 * v, d);
    for (const [u, v, size] of [[0, .13, .46], [-.556, -.11, .17], [.556, -.11, .17]]) {
      const rim = (a, radius) => reflector(u + radius * cos(a), v + radius * sin(a), .044);
      line('headlight', chrome, .005, samples(23, a => rim(a * 2 * PI * 23 / 24, size)), true);
      put('headlight', white, oval(reflector(u, v, .044), [.042 * size, .046 * size, .068 * size]));
    }
    for (const [u, y, material] of [[.757, .465, amber], [.782, .299, white]]) {
      const lampId = material === amber ? 'lamps' : 'fog-light';
      put(lampId, chrome, oval(face(1, s * u, y, .004), [.03, .041, .04]));
      put(lampId, material, oval(face(1, s * u, y, .021), [.024, .032, .031]));
    }
    const vent = (u, v) => hood(s * (.22 + u * .45), .05 + .063 * v, .005);
    put('bonnet', black, patch(16, 4, vent));
    for (let i = 1; i < 15; i++) line('bonnet', plastic, .003, [vent(i / 15, 0), vent(i / 15, 1)]);
  }

  // Flush filler door in the left rear quarter.
  const flap = (u, r) => side(-1, -1.106 + .076 * r * cos(u * 2 * PI),
    .822 + .076 * r * sin(u * 2 * PI), .0018);
  put('fuel-flap', paint, patch(32, 6, flap));
  line('fuel-flap', gap, .0025, samples(31, t => flap(t * 31 / 32, 1)), true);

  // Hatch and lamp clusters. The tailgate falls away below the screen.
  const rearTop = belt(back);
  put('boot', paint, patch(seg(48), 16, (a, v) => face(-1, 2 * a - 1, lerp(.56, rearTop, v))));
  put('number-plate', black, box(.025, .132, .534, {at: [tail - .002, .731, 0], bevel: .012}));
  line('boot', chrome, .018, samples(18, t => face(-1, .77 * (t - .5), .82 - .065 * (t - .5) ** 2, .036)));
  put('lamps', chrome, oval(face(-1, 0, .313, .004), [.013, .023, .066]));
  put('lamps', lens, oval(face(-1, 0, .313, .012), [.011, .018, .056]));
  for (const s of [-1, 1]) {
    put('plate-light', white, box(.026, .009, .061, {at: [tail - .011, .799, s * .134], bevel: .004}));
    line('boot', gap, .004, samples(16, t => face(-1, s * (.764 - .076 * (1 - t) ** 8), lerp(.56, rearTop, t), .002)));
    const rearLamp = (a, v, depth) => face(-1, s * (.844 + (.094 - v * .032) * a),
      .596 + .291 * v + .019 * a ** 4 * (1 - 2 * v), depth);
    for (const [material, v0, v1] of [[red, 0, .4], [lens, .4, .6], [red, .6, 1]]) {
      put('tail-light', material, patch(10, 8, (u, v) => rearLamp(2 * u - 1, lerp(v0, v1, v), .017 + .025 * sin(PI * u))));
    }
    for (const edge of [0, 1]) {
      put('tail-light', red,
        patch(10, 2, (u, t) => rearLamp(2 * u - 1, edge, lerp(-.003, .017 + .025 * sin(PI * u), t))),
        patch(8, 2, (v, t) => rearLamp(2 * edge - 1, v, lerp(-.003, .017, t))));
    }
    const outline = [];
    for (const sign of [-1, 1]) {
      outline.push(...samples(10, t => rearLamp(sign, sign === 1 ? t : 1 - t, .015)));
      for (let i = 1; i < 6; i++) outline.push(rearLamp(sign * (1 - i / 3), sign === 1 ? 1 : 0, .015));
    }
    line('tail-light', chrome, .006, outline, true);
    line('tail-seal', gap, .007, outline.map(([x, y, z]) => [x + .012, y, z]), true);
  }

  // The floating roof and continuous band of glass are a separate assembly.
  // Cross sections contract towards the gutters. All four pillars sit on the
  // same contour, so the glazing meets them even at their raked corners.
  const roofY = spec.height - .075;
  const wind = (k, u, h) => {
    const lead = k > 0;
    const low = lead ? hood(u, 0) : face(-1, u, rearTop);
    const high = [lead ? .383 - .143 * (u ** 2 + .25 * u ** 8) : -1.518 + .118 * (u ** 2 + .25 * u ** 8), roofY, .681 * u];
    const p = low.map((v, i) => lerp(v, high[i], h));
    p[0] += k * .024 * sin(h * PI);
    p[2] += .013 * u * sin(h * PI);
    return p;
  };
  const windowSide = (s, t, h) => {
    const p = wind(-1, s, h), q = wind(1, s, h);
    t += .044 * h * sin(PI * t);
    return p.map((v, i) => lerp(v, q[i], t));
  };
  for (const s of [-1, 1]) {
    for (const [m, a, b] of [[black, 0, .11], [glass, .11, .45], [black, .45, .495], [glass, .495, .963], [black, .963, 1]]) {
      const id = m === black ? 'glass' : a < .45 ? 'quarter-glass' : 'door-glass';
      put(id, m, patch(10, 14, (t, h) => windowSide(s, lerp(a, b, t), h)));
    }
    line('waist-seal', chrome, .01, samples(20, t => windowSide(s, t, 0)));
    line('glass', black, .014, samples(20, t => windowSide(s, t, 1)));
    for (const [m, a, b] of [[black, -1, -.91], [glass, -.91, .91], [black, .91, 1]]) {
      const id = m === black ? 'glass' : s > 0 ? 'windscreen' : 'rear-window';
      put(id, m, patch(m === glass ? 32 : 6, 14, (t, h) => wind(s, lerp(a, b, t), h)));
    }
    const surround = s > 0 ? 'screen-seal' : 'rear-window-seal';
    for (const edge of [-.91, .91]) line(surround, black, .006, samples(14, h => wind(s, edge, h)));
    line(surround, black, .017, samples(32, t => wind(s, t * 2 - 1, 1)));
    line(surround, s < 0 ? chrome : black, .012, samples(32, t => wind(s, t * 2 - 1, 0)));
    line('wiper', black, .008, samples(15, t => wind(1, (.49 * s - .38) + t * .764, .048 + .041 * t)));
    line('wiper', plastic, .006, samples(11, t => wind(1, .49 * s + .265 - .34 * t, .008 + .061 * t)));
    // White mirror caps on short black stems.
    line('mirror-base', black, .029, [[.466, .872, .776 * s], [.475, .912, .837 * s], [.483, .978, .881 * s]]);
    put('mirror', white, oval([.479, 1.003, .922 * s], [.08, .071, .113]));
    put('mirror', black, oval([.441, 1.003, .922 * s], [.051, .065, .105]));
    put('mirror-glass', lens, oval([.414, 1.003, .922 * s], [.033, .055, .096]));
  }
  line('wiper', black, .009, samples(12, t => wind(-1, .69 * t, .065 + t * .13)));
  put('wiper', black, oval(wind(-1, 0, .065), [.019, .024, .024]));
  line('high-stop', red, .012, samples(12, t => wind(-1, .43 * (t - .5), .936)));
  const trace = (u, h) => {
    const p = wind(-1, u, h);
    p[0] += .002;
    return p;
  };
  for (let i = 0; i < 10; i++) {
    line('rear-demister', plastic, .00065, samples(20, t => trace((2 * t - 1) * .836, .167 + i * .077)));
  }
  for (const s of [-1, 1]) line('rear-demister', plastic, .002, samples(10, t => trace(s * .836, .143 + t * .74)));

  // Screen-mounted interior mirror, kept with the glass in exploded views.
  line('rear-view', black, .012, [wind(1, 0, .91), [.379, 1.28, 0], [.363, 1.235, 0]]);
  put('rear-view', black, box(.042, .071, .237, {at: [.362, 1.235, 0], bevel: .015}));
  put('rear-view', lens, box(.006, .053, .212, {at: [.34, 1.235, 0], bevel: .003}));

  // Crown the centre of the roof, easing the last few centimetres into
  // a thin white roll over the black gutter.
  const lid = (u, t, f) => {
    const x = lerp(wind(-1, u, 1)[0], wind(1, u, 1)[0], t);
    return [x + f * (2 * t - 1) * (.029 - .028 * u ** 18), roofY + .026 * f + .049 * f * (1 - u ** 4) * (1 - (2 * t - 1) ** 4), u * (.681 + .024 * f)];
  };
  put('roof-panel', white, patch(seg(44), seg(28), (u, t) => lid(2 * u - 1, t, 1)));
  for (const s of [-1, 1]) {
    put('roof-panel', white, patch(24, 2, (t, f) => lid(s, t, f)),
      patch(44, 2, (u, f) => lid(2 * u - 1, (s + 1) / 2, f)));
    line('roof-panel', white, .012, samples(24, t => lid(s, t, 1)));
    line('roof-panel', white, .012, samples(40, u => lid(2 * u - 1, (s + 1) / 2, 1)));
  }
  put('body', black, oval([-1.263, spec.height - .01, 0], [.051, .025, .033]));
  line('body', black, .005, [[-1.26, spec.height, 0], [-1.425, spec.height + .193, 0]]);

  for (const {id, materials} of batches.values()) {
    const group = new THREE.Group();
    for (const [material, pieces] of materials) group.add(new THREE.Mesh(merge(pieces), material));
    add(id, group);
  }
}
