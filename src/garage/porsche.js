// Early 996 Carrera coupé. The sections follow the narrow body and the first nose,
// with the indicator and dipped beam behind a common cover. Dimensions in metres.
import * as THREE from 'three';
import {box, merge, seg, tube, xf} from '../car/kit.js';

const {sin, cos, PI, abs} = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
const sample = (n, f) => Array.from({length: n + 1}, (_, i) => f(i / n));

// Cubic Hermite interpolation along the car. Retain extrema at each wing crown.
function profile(rows) {
  const slope = (i, j) => (rows[i + 1][j] - rows[i][j]) / (rows[i + 1][0] - rows[i][0]);
  const tangent = rows.map((row, i) => row.map((_, j) => {
    if (!i) return slope(i, j);
    if (i === rows.length - 1) return slope(i - 1, j);
    const a = slope(i - 1, j), b = slope(i, j);
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  }));
  return (x, j) => {
    let i = 0;
    while (i + 2 < rows.length && rows[i + 1][0] < x) i++;
    const a = rows[i], b = rows[i + 1], dx = b[0] - a[0], u = clamp((x - a[0]) / dx);
    return mix(a[j], b[j], smooth(u)) + dx * u * (1 - u) * mix(tangent[i][j], -tangent[i + 1][j], u);
  };
}

// x, peak height and half-breadth, outside half-breadth, centre height,
// half-breadth at the roof rail (or lid edge outside the cabin), sill.
const shape = profile([
  [-2.25, .678, .561, .716, .694, .46, .264],
  [-2.16, .743, .636, .79, .764, .47, .212],
  [-1.94, .813, .679, .854, .828, .495, .203],
  [-1.53, .895, .705, .879, .941, .705, .167],
  [-1.22, .891, .718, .8825, 1.033, .61, .155],
  [-.79, .873, .732, .844, 1.184, .548, .15],
  [-.48, .863, .739, .833, 1.271, .541, .15],
  [-.26, .861, .742, .831, 1.305, .544, .15],
  [-.098, .86, .744, .831, 1.298, .545, .15],
  [.08, .859, .743, .832, 1.25, .557, .15],
  [.4, .859, .738, .836, 1.089, .635, .15],
  [.75, .859, .719, .85, .875, .719, .15],
  [1.13, .85, .702, .856, .801, .518, .156],
  [1.53, .792, .67, .849, .714, .439, .179],
  [1.79, .706, .633, .827, .614, .397, .191],
  [2.04, .553, .574, .776, .488, .367, .214],
  [2.18, .456, .539, .715, .445, .34, .245],
]);

// Arc the bumpers in plan without moving either wheel opening.
function point(x, y, z) {
  const t = clamp((abs(x) - 1.56) / (x > 0 ? .62 : .69));
  const corner = x < 0 ? mix(.139, .088, smooth((.52 - y) / .204)) : .139;
  return [x - Math.sign(x) * t * t * (.033 + .14 * (z / .8) ** 2 + corner * (z / .8) ** 8), y, z];
}

function grid(n, m, fn) {
  const g = new THREE.BufferGeometry(), vertices = [], index = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    vertices.push(...fn(i / n, j / m));
    if (i && j) {
      const d = j * (n + 1) + i, a = d - n - 2;
      index.push(a, a + 1, d, a, d, d - 1);
    }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function buildBody(spec, add) {
  const parts = new Map();
  function put(id, mat, g) {
    if (!parts.has(id)) parts.set(id, new Map());
    const batch = parts.get(id);
    if (!batch.has(mat)) batch.set(mat, []);
    batch.get(mat).push(g);
  }
  function submit(id) {
    const group = new THREE.Group();
    for (const [mat, geometries] of parts.get(id)) group.add(new THREE.Mesh(merge(geometries), mat));
    parts.delete(id);
    add(id, group);
  }
  const finish = (color, metalness = .08, roughness = .43, opts) =>
    new THREE.MeshStandardMaterial({color, metalness, roughness, side: THREE.DoubleSide, ...opts});
  const blue = finish(spec.color, .54, .25);
  const seal = finish(0x10141b), dark = finish(0x232831), chrome = finish(0xbac9d7, .78, .2);
  const glass = finish(0x223642, .22, .11, {transparent: true, opacity: .51, depthWrite: false});
  const lens = finish(0xceecfa, .35, .12), amber = finish(0xff7806, .23, .21), red = finish(0xbc0812, .22, .17);
  const line = (id, mat, pts, radius = .003, closed = false) =>
    put(id, mat, tube(pts, radius, {seg: Math.max(6, Math.ceil(pts.length * 1.2)), radial: 5, closed}));
  const oval = (id, mat, at, scale, rot) =>
    put(id, mat, xf(new THREE.SphereGeometry(1, seg(20), seg(12)), {at, scale, rot}));

  const axle = spec.wheelbase / 2, arch = spec.radius + .035;
  const front = .75, back = -1.53;
  const sill = x => {
    const dx = abs(abs(x) - axle);
    return dx > arch + 1e-6 ? shape(x, 6) : spec.radius + Math.sqrt(Math.max(0, arch * arch - dx * dx));
  };

  for (const s of [-1, 1]) {
    // A rolled shoulder blends the beltline into the flanks. The arches are actual
    // cutouts with a returned lip and a recessed, dark liner behind each wheel.
    function flank(x, y) {
      const dy = shape(x, 1) - y, w = shape(x, 3);
      const drop = Math.min(.195, .46 * (shape(x, 1) - shape(x, 6)));
      const r = clamp(dy / drop);
      const tuck = mix(.066, .037, smooth((-x - 1.81) / .35)) * smooth((.55 - y) / .37);
      const lip = .017 * Math.exp(-((Math.hypot(abs(x) - axle, Math.max(0, y - spec.radius)) - arch) ** 2) / .0015);
      const z = mix(shape(x, 2), w - .023 * smooth((abs(x) - .77) / .18), Math.sqrt(r * (2 - r))) - tuck + lip;
      return point(x, y, s * z);
    }
    const side = (x, v, floor = shape(x, 6)) => flank(x, mix(shape(x, 1), floor, v ** 1.65));
    const edge = (v, lead) => lead ? .56 + .109 * sin(PI * v) + .051 * v : -.536 - .1 * sin(PI * v) + .345 * v ** 3;
    for (const a of [-1, 1]) {
      const xAt = u => a * axle - arch * cos(PI * u);
      const under = u => flank(xAt(u), sill(xAt(u)));
      put('body', blue, grid(seg(44), seg(16), (u, v) => side(xAt(u), v, sill(xAt(u)))));
      put('body', seal, grid(seg(44), 2, (u, v) => {
        const [x, y, z] = under(u);
        return [x, y - .006 * v, z - s * .33 * v];
      }));
      line('body', blue, sample(36, under), .006);
      const foot = u => mix(a * (axle + arch), a > 0 ? 2.18 : -2.25, u);
      // Keep the bumper return attached to its face all the way to the wheel cutout.
      const corner = (u, v, lower) => {
        const x = foot(u), seam = Math.min(shape(x, 1), a > 0 ? .472 : .61);
        return flank(x, lower ? mix(seam, shape(x, 6), v) : mix(shape(x, 1), seam, v ** 1.65));
      };
      put('body', blue, grid(seg(24), seg(14), (u, v) => corner(u, v, false)));
      put(a > 0 ? 'front-bumper' : 'rear-bumper', blue, grid(seg(24), seg(10), (u, v) => corner(u, v, true)));
    }
    const doorBottom = .906;
    for (const [id, left, right] of [
      ['body', () => -axle + arch, v => edge(v, false)],
      ['doors', v => edge(v, false), v => edge(v, true)],
      ['body', v => edge(v, true), () => axle - arch],
    ]) {
      const panel = (u, v) => side(mix(left(v), right(v), u), v);
      if (id === 'doors') {
        put(id, blue, grid(seg(28), seg(25), (u, v) => panel(u, v * doorBottom)));
        put('sill-cover', blue, grid(seg(28), 4, (u, v) => panel(u, mix(doorBottom, 1, v))));
      } else put(id, blue, grid(seg(10), seg(28), panel));
    }
    for (const lead of [false, true]) {
      line('doors', seal, sample(25, v => side(edge(v * doorBottom, lead), v * doorBottom)));
    }
    const rocker = u => mix(-axle + arch, axle - arch, u);
    line('sill-cover', dark, sample(18, u => flank(rocker(u), .258)));
    line('sill-cover', blue, sample(18, u => flank(rocker(u), .189)), .021);

    // A single crown passes through the head and tail of the fastback. The edge
    // of each piece of glazing uses exactly the same sections as its surround.
    function railY(x) {
      const k = smooth((front - x) / .24) * smooth((x - back) / .23);
      return shape(x, 4) - mix(shape(x, 4) - shape(x, 1), .069, k);
    }
    function crown(x, u) {
      return [x, mix(shape(x, 4), railY(x), u ** 2.7), s * u * shape(x, 5)];
    }
    for (const [lo, hi, mat] of [[back, -.767, glass], [-.767, .062, blue], [.062, front, glass]]) {
      const id = mat === blue ? 'roof-panel' : lo === back ? 'rear-window' : 'windscreen';
      put(id, mat, grid(seg(24), seg(12), (u, v) => crown(mix(lo, hi, u), v)));
      if (mat === glass) {
        const surround = lo === back ? 'rear-window-seal' : 'screen-seal';
        for (const x of [lo, hi]) line(surround, seal, sample(14, u => crown(x, u)), .009);
        line(surround, seal, sample(22, u => crown(mix(lo, hi, u), 1)), .012);
      }
    }
    // The two halves of each heater trace meet on the centreline.
    const trace = (x, u) => {
      const p = crown(x, u);
      p[1] -= .002;
      return p;
    };
    for (let i = 0; i < 12; i++) {
      line('rear-demister', dark, sample(12, u => trace(-1.451 + i * .055, u * .914)), .00065);
    }
    line('rear-demister', dark, sample(12, t => trace(-1.47 + t * .644, .914)), .002);
    // Parked wipers lie on the curved glass at the base of the windscreen.
    const blade = u => {
      const p = crown(.693 - .037 * u, .037 + .877 * u);
      p[1] += .009;
      return p;
    };
    line('wiper', seal, sample(15, blade), .008);
    line('wiper', dark, [crown(front, s > 0 ? .149 : .848), blade(.49)], .005);
    const quarter = profile([
      [-1.29, .91, .91], [-1.2, .896, .939], [-.96, .877, 1.005],
      [-.666, .873, 1.115], [-.36, .871, 1.186], [-.151, .87, 1.198],
      [.012, .87, 1.156], [.294, .87, .993], [.487, .87, .87],
    ]);
    const windowSide = (x, y) => {
      const r = clamp((y - shape(x, 1)) / Math.max(.001, railY(x) - shape(x, 1)));
      return [x, y, s * mix(shape(x, 2), shape(x, 5), r * (.61 + .39 * r))];
    };
    for (const [lo, hi] of [[back, -1.29], [-1.29, -.568], [-.568, -.504], [-.504, .487], [.487, front]]) {
      const skin = (x, v) => windowSide(x, mix(shape(x, 1), railY(x), v));
      if (lo === back || hi === front) {
        put('body', blue, grid(seg(18), seg(10), (u, v) => skin(mix(lo, hi, u), v)));
        continue;
      }
      const pane = (x, v) => windowSide(x, mix(quarter(x, 1), quarter(x, 2), v));
      const xAt = u => mix(lo, hi, u);
      const n = seg(lo === -.568 ? 4 : 28);
      const id = lo === -.568 ? 'glass' : lo < -.568 ? 'quarter-glass' : 'door-glass';
      put(id, lo === -.568 ? seal : glass, grid(n, seg(12), (u, v) => pane(xAt(u), v)));
      for (const k of [0, 1]) {
        put('body', blue, grid(n, 5, (u, v) => {
          const x = xAt(u);
          return windowSide(x, mix(skin(x, k)[1], quarter(x, k + 1), v));
        }));
        line(k ? 'glass' : 'waist-seal', seal, sample(24, u => pane(xAt(u), k)), k ? .012 : .008);
      }
    }

    // Decks and wings. The inner panel stops short of each bumper, leaving a
    // real opening over the flat six and another over the luggage compartment.
    function lidWidth(x) {
      return x < 0 ? .482 + .055 * smooth((x + 2.19) / .66) : .341 + .228 * smooth((2.08 - x) / 1.46);
    }
    function deck(x, z, lift = 0) {
      const r = Math.min(z / shape(x, 2), 1);
      const dome = x < 0 ? r ** 2 : smooth((r - .497) / .457);
      const f = x < 0 ? 1 : smooth((x - front) / .41);
      const y = mix(shape(x, 4), shape(x, 1), mix(r ** 2.7, dome, f));
      return point(x, y + lift, s * z);
    }
    for (const [lo, hi, id] of [[-2.25, -2.111, 'body'], [-2.111, back, 'boot'], [front, 2.015, 'bonnet'], [2.015, 2.18, 'body']]) {
      const xAt = u => mix(lo, hi, u);
      const n = seg(id === 'body' ? 10 : 38);
      put(id, blue, grid(n, seg(12), (u, v) => deck(xAt(u), v * lidWidth(xAt(u)))));
      put('body', blue, grid(n, seg(12), (u, v) => {
        const x = xAt(u);
        return deck(x, mix(lidWidth(x), shape(x, 2), v));
      }));
      if (id !== 'body') {
        line('body', seal, sample(26, u => deck(xAt(u), lidWidth(xAt(u)))), .004);
        const x = id === 'boot' ? lo : hi;
        line('body', seal, sample(18, v => deck(x, v * lidWidth(x))), .004);
      }
    }

    // The bumper wraps back from the nose. Continue the top, side and lower
    // valance profiles into its face, then map the intake and lamp insets to it.
    function face(x, y, z, depth = 0) {
      const k = Math.min(abs(z) / .72, 1);
      const push = (1 - k ** 4) * Math.max(0, .018 - .032 * ((y - .406) / .23) ** 2);
      const p = point(x, y, s * z);
      p[0] += Math.sign(x) * (push + depth);
      return p;
    }
    for (const x of [-2.25, 2.18]) {
      put(x > 0 ? 'front-bumper' : 'rear-bumper', blue, grid(seg(24), seg(24), (u, v) => {
        const [, y, z] = side(x, v);
        const height = y + (deck(x, u * shape(x, 2))[1] - shape(x, 1)) * (1 - v);
        const p = face(x, height, abs(z) * u);
        p[0] = mix(point(x, height, u * z)[0], p[0], smooth(v / .45) * (1 - u ** 8));
        return p;
      }));
    }
    // Return each lower edge under the bumper. The dark valance stops either
    // side of the twin exhaust outlets.
    put('rear-valance', dark, grid(32, 5, (u, v) => {
      const z = .623 * u, cutout = smooth((.094 - abs(z - .505)) / .037);
      const drop = .091 * (1 - cutout) * (1 - smooth((z - .562) / .061));
      return face(-2.25, .269 - v * drop, z, -.005 - .008 * v);
    }));
    put('front-valance', dark, grid(seg(20), 5, (u, v) => {
      const z = .642 * u;
      const [x, y] = face(2.18, .25, z);
      return [x - .326 * v, y - .029 * v, z * s];
    }));
    line('front-valance', blue, sample(26, u => face(2.18, .241, .641 * u)), .013);
    line('rear-valance', blue, sample(26, u => face(-2.25, .303, .635 * u)), .009);

    // Twin low outboard radiator intakes and their horizontal fins.
    const scoop = (u, v, d = .009) => {
      const z = .276 + .418 * u;
      const h = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 8));
      return face(2.18, .327 - .008 * u + .061 * h * v, z, d);
    };
    put('grille', seal, grid(seg(28), 5, (u, v) => scoop(u, 2 * v - 1)));
    for (const h of [-1, 1]) {
      line('grille', blue, sample(28, u => scoop(u, h)), .008);
      line('grille', dark, sample(18, u => scoop(u, h * .31, .019)), .005);
    }

    // Lamp covers share the curvature of the wings. The lower inner lobe
    // carries the indicator and auxiliary reflector on the pre-facelift car.
    const outline = profile([
      [1.659, .59, .59], [1.69, .527, .65], [1.769, .48, .697],
      [1.854, .442, .709], [1.9, .401, .7], [1.929, .379, .688],
      [2, .367, .649], [2.07, .363, .559], [2.108, .386, .427], [2.11, .413, .413],
    ]);
    const eye = (x, z, lift) => {
      const shoulder = shape(x, 2);
      const t = clamp((z - shoulder) / (shape(x, 3) - .023 - shoulder));
      const drop = Math.min(.195, .46 * (shape(x, 1) - shape(x, 6)));
      return deck(x, z, lift - drop * (1 - Math.sqrt(1 - t * t)));
    };
    const reflector = (u, v, depth = .012) => {
      const x = 1.659 + .451 * (.5 - .5 * cos(PI * u));
      return eye(x, mix(outline(x, 1), outline(x, 2), v), depth);
    };
    put('headlight', chrome, grid(seg(36), seg(14), (u, v) => reflector(u, v)));
    for (const v of [0, 1]) line('headlight-seal', seal, sample(30, u => reflector(u, v)), .006);
    function inset(mat, x, z, a, b, d, id = 'headlight') {
      put(id, mat, grid(seg(30), 5, (u, v) =>
        eye(x + a * v * cos(2 * PI * u), z + b * v * sin(2 * PI * u), d + .009 * (1 - v * v))));
    }
    inset(dark, 1.845, .58, .156, .098, .016);
    inset(chrome, 1.845, .58, .149, .092, .025);
    inset(dark, 1.834, .578, .099, .078, .031);
    inset(lens, 1.834, .578, .089, .07, .035);
    inset(chrome, 1.833, .577, .046, .04, .044);
    inset(dark, 1.976, .443, .061, .046, .016, 'fog-light');
    inset(chrome, 1.976, .443, .053, .042, .021, 'fog-light');
    put('lamps', amber, grid(seg(18), seg(10), (u, v) => reflector(.697 + .274 * u, .033 + .91 * v, .023)));
    line('lamps', dark, sample(14, u => reflector(.696, u, .025)), .003);
    line('repeater-lamp', amber, sample(9, u => flank(1.55 + .165 * u, .569)), .015);
    submit('headlight');
    submit('headlight-seal');
    submit('fog-light');
    submit('repeater-lamp');
    submit('lamps');
    const rearLamp = (u, v, d = .008) => {
      const h = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 8));
      const y = .69 - .093 * smooth(u * 1.26) + .062 * h * v;
      const t = clamp(u / .75), x = mix(-1.761, -2.25, t);
      const [a, b, c] = flank(x, y);
      if (u <= .75) return [a - d * t, b, c + d * s];
      return face(-2.25, y, mix(abs(c) + d, .421 + .01 * v, (u - .75) * 4), d);
    };
    put('tail-light', red, grid(40, 10, (u, v) => rearLamp(u, 2 * v - 1)));
    for (const v of [-1, 1]) line('tail-seal', seal, sample(32, u => rearLamp(u, v)), .005);
    put('tail-light', lens, grid(32, 3, (u, v) => rearLamp(.11 + .8 * u, .245 + .462 * v, .015)));
    line('body', dark, sample(24, u => flank(-1.477 - .748 * u, .61)), .0025);
    submit('tail-light');
    submit('tail-seal');

    // One high-level lamp at the foot of the glass, another under the retractable spoiler.
    line('high-stop', seal, sample(12, v => deck(-1.566, v * .228, .005)), .016);
    line('high-stop', red, sample(12, v => deck(-1.574, v * .222, .014)), .011);
    line('high-stop', red, sample(12, v => deck(-1.918, v * .222, -.022)), .012);
    // The fine slats travel with the opening rear engine cover.
    put('boot', seal, grid(16, 12, (u, v) => deck(-1.909 + .305 * u, .448 * v, .006)));
    for (let i = 0; i < 9; i++) {
      const x = -1.89 + .033 * i;
      line('boot', dark, sample(10, v => deck(x, v * .444, .014)), .008);
    }
    line('boot', blue, sample(15, v => deck(-1.921, v * .47, .013)), .014);

    // Pedestal mirror, recessed door pull and filler flap.
    line('mirror-base', seal, [[.43, .874, s * .727], [.387, .922, s * .812], [.339, .927, s * .871]], .027);
    oval('mirror', blue, [.329, .939, s * .879], [.086, .063, .115]);
    oval('mirror', seal, [.275, .94, s * .885], [.037, .055, .105]);
    oval('mirror-glass', chrome, [.261, .941, s * .887], [.029, .048, .094]);
    oval('door-handle', dark, flank(-.441, .71), [.099, .033, .012]);
    oval('door-handle', blue, [-.437, .721, s * .847], [.084, .021, .017]);
    for (const id of ['mirror', 'mirror-base', 'mirror-glass', 'door-handle', 'doors', 'door-glass',
      'quarter-glass', 'waist-seal', 'sill-cover']) submit(id);
    if (s > 0) {
      const flap = (u, r) => {
        const p = flank(1.004 + .107 * r * cos(2 * PI * u), .784 + .046 * r * sin(2 * PI * u));
        p[2] += .0018;
        return p;
      };
      put('fuel-flap', blue, grid(32, 6, flap));
      line('fuel-flap', dark, sample(32, u => flap(u, 1)).slice(0, -1), .002, true);
    }
  }
  line('rear-view', seal, [[.133, 1.221, 0], [.096, 1.151, 0]], .009);
  put('rear-view', dark, box(.032, .066, .218, {bevel: .015, at: [.096, 1.145, 0]}));
  put('rear-view', chrome, box(.006, .051, .202, {bevel: .002, at: [.08, 1.145, 0]}));

  // Blank registration plates with slim dark plinths.
  for (const [x, y] of [[2.1575, .368], [-2.2265, .428]]) {
    put('number-plate', seal, box(.059, .13, .495, {bevel: .012, at: [x - Math.sign(x) * .012, y, 0]}));
    put('number-plate', chrome, box(.009, .108, .47, {bevel: .004, at: [x + Math.sign(x) * .018, y, 0]}));
    submit('number-plate');
  }
  for (const id of parts.keys()) submit(id);
}
