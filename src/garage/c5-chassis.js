// Classic 500 EFI, Indian BS III. Royal Enfield owner's manual 591822/C pp. 6–7
// and 11–13 for dimensions and layout, 2016 C5 parts book plates 21–50.
// Fitting positions and profiles are visual estimates in metres, not service data.
import * as THREE from 'three';
import {boltCircle, box, cylinder, extrude, hexHead, lathe, loft, part, seg, tube} from '../car/kit.js';

const {PI, sin, cos, sqrt} = Math;
const TAU = 2 * PI;
const springSeats = [.31, .936]; // fractions up the uncompressed rear shock
const sides = [-1, 1];
const repeat = (n, f) => Array.from({length: n}, (_, i) => f(i, TAU * i / n));
const v = (...p) => new THREE.Vector3(...p);
const up = v(0, 1, 0);
const between = (g, a, b) => g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, v(...b).sub(v(...a)).normalize())).translate(...a);
const rod = (a, b, r, n = 12) => {
  const length = v(...a).distanceTo(v(...b));
  return between(new THREE.CylinderGeometry(r, r, length, seg(n, 5)).translate(0, length / 2, 0), a, b);
};
const spring = (a, b, r, wire, turns) => {
  const length = v(...a).distanceTo(v(...b));
  const points = repeat(turns * 10 + 1, i => [r * cos(TAU * i / 10), length * i / (turns * 10), r * sin(TAU * i / 10)]);
  return between(tube(points, wire, {seg: turns * 14, radial: 7}), a, b);
};
const disc = (r, w, at, inner = 0, n = 24) => cylinder(r, w, {axis: 'z', at, inner, seg: n});
const nut = (p, af = .017, sign = 1) => hexHead(af, af * .5).rotateX(sign * PI / 2).translate(...p);
const oval = (p, radii) => new THREE.SphereGeometry(1, seg(24), seg(14)).scale(...radii).translate(...p);

function materials(color) {
  const finish = (color, roughness, metalness = 0, opts = {}) =>
    new THREE.MeshStandardMaterial({color, roughness, metalness, ...opts});
  return {
    paint: new THREE.MeshPhysicalMaterial({color, metalness: .21, roughness: .25, clearcoat: .8, clearcoatRoughness: .18, side: THREE.DoubleSide}),
    gold: finish(0xe2b261, .32, .47, {side: THREE.DoubleSide}),
    cream: finish(0xffe6b6, .37, .16, {side: THREE.DoubleSide}),
    chrome: finish(0xe0e5e9, .18, .83), alloy: finish(0xabb0b6, .4, .63),
    steel: finish(0x7b8186, .35, .71), zinc: finish(0xcfc9b4, .31, .64),
    black: finish(0x181b1e, .31, .42), rubber: finish(0x191a1c, .82),
    tread: finish(0x101012, .81), pad: finish(0x403734, .73), seat: finish(0x271f1b, .58),
    red: finish(0xb4150c, .22, .23), amber: finish(0xff7307, .23, .20),
    lens: finish(0xe0eef5, .14, .38, {transparent: true, opacity: .42, depthWrite: false}),
  };
}

// Each registered object retains its own selectable rig. Matrices expressed in bike
// space let every part on one moving assembly share the same rigid transformation.
export function buildChassis(spec, add) {
  const lib = materials(spec.color);
  const motions = new Map();
  const cables = [];
  function put(id, pieces, motion) {
    const g = part(lib, pieces);
    add('c5-' + id, g);
    if (motion === 'control' || motion === 'hose') {
      for (const {geometry} of g.children) {
        const rest = geometry.attributes.position.clone();
        cables.push({geometry, rest, control: motion === 'control'});
      }
    } else if (motion) {
      g.matrixAutoUpdate = false;
      if (!motions.has(motion)) motions.set(motion, []);
      motions.get(motion).push(g);
    }
  }

  const front = spec.wheelbase / 2, back = -front, rf = spec.frontRadius, rr = spec.radius;
  const frontAxle = [front, rf, 0], rearAxle = [back, rr, 0];
  const pivot = [-.19, .345, 0], rake = .485;
  const forkX = y => front - rake * (y - rf);
  const stemX = y => forkX(y) - .046;
  wheel(put, 'front', front, rf);
  wheel(put, 'rear', back, rr);
  frontBrake(put, front, rf);
  const brakeRod = rearBrake(put, back, rr);
  fork(put, forkX, stemX, rf);
  const shock = suspension(put, pivot, back, rr);
  frame(put, stemX);
  mudguards(put, front, rf, back, rr);
  saddle(put);
  tank(put);
  handlebars(put);
  headlamp(put);

  const stem = v(stemX(rf), rf, 0), axis = v(-rake, 1, 0).normalize();
  const arm = v(...rearAxle).sub(v(...pivot));
  const armLength = arm.length();
  const transform = (key, matrix) => {
    for (const g of motions.get(key)) {
      g.matrix.copy(matrix);
      g.matrixWorldNeedsUpdate = true;
    }
  };
  const rotate = (p, axis, angle) => new THREE.Matrix4().makeTranslation(p)
    .multiply(new THREE.Matrix4().makeRotationAxis(axis, angle))
    .multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
  const spin = (p, angle) => rotate(v(...p), v(0, 0, 1), -angle);
  const translate = (p) => new THREE.Matrix4().makeTranslation(...p);
  // Steering carries each upper fitting. The opposite end stays on the
  // engine for the controls and travels with the sliders for the wheel leads.
  function flexCables(steering) {
    const a = v(), b = v();
    for (const {geometry, rest, control} of cables) {
      const {position} = geometry.attributes;
      for (let i = 0; i < rest.count; i++) {
        a.fromBufferAttribute(rest, i);
        b.copy(a).applyMatrix4(steering);
        const weight = THREE.MathUtils.smoothstep(a.y, control ? .68 : .42, .85);
        if (!control) a.applyMatrix4(frontBase);
        a.lerp(b, weight);
        position.setXYZ(i, a.x, a.y, a.z);
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
    }
  }
  // A link with fixed upper eye and a lower eye carried by the swingarm.
  function linkage([a, b], move, key) {
    const from = v(...b).sub(v(...a)), to = v(...b).applyMatrix4(move).sub(v(...a));
    const length = from.length(), travel = to.length() - length;
    const before = new THREE.Quaternion().setFromUnitVectors(up, from.normalize());
    const after = new THREE.Quaternion().setFromUnitVectors(up, to.normalize());
    const basis = new THREE.Matrix4().makeRotationFromQuaternion(before.invert());
    const upper = new THREE.Matrix4().compose(v(...a), after, v(1, 1, 1));
    const undo = basis.multiply(translate(a.map(i => -i)));
    // Only the span between the two collars can compress.
    const [lo, hi] = key === 'spring' ? springSeats : [0, 1];
    const stretch = travel / (length * (hi - lo));
    transform(key, upper.clone().multiply(translate([0, -(1-hi)*length*stretch, 0]))
      .scale(v(1, 1 + stretch, 1)).multiply(undo));
    if (key === 'spring') {
      transform('upper-shock', upper.multiply(undo));
      const moved = v(...b).applyMatrix4(move);
      transform('lower-shock', new THREE.Matrix4().compose(moved, after, v(1, 1, 1))
        .multiply(new THREE.Matrix4().makeRotationFromQuaternion(before)).multiply(translate(b.map(i => -i))));
    }
  }
  let lastSteer, lastRise, lastRear, frontBase, rearBase;
  return function pose(crank, wheels = 0, steer = 0, dy = 0, rearDy = dy) {
    if (lastSteer !== steer || lastRise !== dy) {
      const steering = rotate(stem, axis, -steer * .5);
      frontBase = steering.clone().multiply(translate([-rake * dy, dy, 0]));
      transform('steer', steering);
      transform('slider', frontBase);
      flexCables(steering);
      // Anchor the spring cap and compress along the inclined stanchion.
      const k = dy / (.918 - .558);
      transform('fork-coil', steering.clone().multiply(new THREE.Matrix4().set(
        1, rake*k, 0, -.918*rake*k, 0, 1-k, 0, .918*k, 0, 0, 1, 0, 0, 0, 0, 1)));
      lastSteer = steer;
      lastRise = dy;
    }
    if (lastRear !== rearDy) {
      // Vertical wheel travel is given. Solve the arc to keep the arm length constant.
      const y = arm.y + rearDy;
      const dx = -sqrt(armLength ** 2 - y ** 2) - arm.x;
      rearBase = translate([dx, rearDy, 0]);
      const swing = spin(pivot, Math.asin(y / armLength) - Math.asin(arm.y / armLength));
      transform('arm', swing);
      linkage(shock, swing, 'spring');
      linkage(brakeRod, swing, 'rod');
      lastRear = rearDy;
    }
    transform('front', frontBase.clone().multiply(spin(frontAxle, wheels * rr / rf)));
    transform('rear', rearBase.clone().multiply(spin(rearAxle, wheels)));
  };
}

function wheel(put, end, x, y) {
  const front = end === 'front';
  const r = front ? .2413 : .2286, half = front ? .045 : .060, rim = front ? .030 : .036;
  const sign = front ? 1 : -1, at = [x, y, 0];
  const fixed = front ? 'slider' : 'arm';
  const add = (name, map, moving = true) => put(end + '-' + name, map, moving ? end : fixed);
  const turn = profile => lathe(profile, {axis: 'z', seg: 88, creaseDeg: 42}).translate(...at);
  const polar = (a, radius, z) => [x + radius * cos(a), y + radius * sin(a), z];
  const section = [[r, -rim], [r + .015, -half * .92], [r + .036, -half],
    [y - .022, -half * .91], [y - .010, -half * .68], [y - .002, -half * .34]];
  const other = profile => profile.slice().reverse().map(([h, w]) => [h, -w]);
  const casing = [...section, [y, 0], ...other(section)];
  // Raised ridges along each sidewall and alternating channels across the crown.
  const ridges = sides.flatMap(s => [.026, .031].map(h => turn([[r + h, s * half * .98], [r + h + .0015, s * half * 1.018],
    [r + h + .003, s * half * .98]])));
  const tread = sides.map(s => repeat(44, (i, a) => {
    const b = a + (s === 1 ? 0 : .064);
    return tube([[0, .12, 0], [.002, .34, .019], [.010, .68, .073], [.022, .91, .081]]
      .map(([drop, z, angle]) => polar(b + angle, y - drop - .0006, s * z * half)), .0021, {seg: 5, radial: 5});
  }));
  add('tyre', {rubber: turn([...casing, ...casing.slice().reverse().map(([h, w]) => [Math.max(r, h - .006), w * .93]), section[0]]), tread: [tread, ridges]});
  add('tube', {rubber: new THREE.TorusGeometry(r + .034, .029, seg(15), seg(64)).scale(1, 1, half * .86 / .029).translate(...at)});
  const edge = [[r - .015, 0], [r - .015, -rim * .47], [r - .005, -rim * .74],
    [r - .005, -rim], [r + .007, -rim - .003], [r + .009, -rim], [r, -rim + .003], [r, -rim * .7], [r - .010, -rim * .43], [r - .010, 0]];
  add('wheel', {chrome: turn([...edge, ...other(edge)])});
  add('rim-tape', {rubber: disc(r - .008, rim * .88, at, r - .010, 64)});
  const hub = front ? .048 : .073;
  add('hub', {alloy: [disc(.034, .076, at, .021), ...sides.map(s => disc(hub, .007, [x, y, s * .027], .029, 36)),
    disc(hub - .009, .046, at, hub - .016, 36)]});
  // Spokes leave alternating hub flanges, half leading and half trailing.
  const endpoints = repeat(40, (i, a) => {
    const s = i % 2 ? 1 : -1;
    const start = polar(a + (i % 4 < 2 ? 1 : -1) * .92, hub - .005, s * .027);
    const finish = polar(a, r - .013, s * .007);
    return [start, finish, v(...finish).lerp(v(...start), .072).toArray()];
  });
  add('spokes', {chrome: endpoints.map(([a,b]) => rod(a, b, .00165, 6))});
  add('nipples', {zinc: endpoints.map(([,b,c]) => rod(c, b, .0034, 6))});
  const valve = -.0785 - PI / 2;
  add('valve', {zinc: rod(polar(valve, r - .012, 0), polar(valve, r - .038, 0), .0038),
    black: rod(polar(valve, r - .034, 0), polar(valve, r - .044, 0), .0048)});
  for (const s of sides) add('bearing', {steel: disc(.021, .012, [x,y,s * .028], .01),
    black: disc(.018, .001, [x, y, s * .034], .013)}, false);
  const length = front ? .238 : .306;
  add('axle', {steel: disc(.009, length, at), chrome: nut([x,y,sign * (length / 2 - .012)], .022, sign)}, false);
  add('spacer', {steel: disc(.016, front ? .037 : .045, [x,y,sign * (front ? .055 : .06)], .009)}, false);
  add('nut', {chrome: nut([x,y,-sign * (length / 2 - .013)], .021, -sign)}, false);
  add('washer', {zinc: disc(.016,.003,[x,y,-sign * (length / 2 - .0145)],.009)}, false);
  if (front) {
    put('speedo-drive', {alloy: [disc(.035,.03,[x,y,-.055],.01), rod([x-.026,y,-.055], [x-.042,y+.041,-.06], .011)]}, fixed);
    put('speedo-cable', {black: tube([[x-.042,y+.041,-.06], [.516,.49,-.102], [.44,.736,-.105], [.403,.875,-.025]], .0043)}, 'hose');
  } else {
    put('wheel-collar', {steel: disc(.024, .031, [x,y,-.098], .009)}, fixed);
    put('cush-drive', {rubber: repeat(4, (_,a) => lathe([[.023,0],[.056,0],[.056,.022],[.023,.022],[.023,0]],
      {axis:'z', arc: 1.29, seg: 12}).rotateZ(a).translate(x,y,.009))}, end);
    for (const s of sides) {
      const cam = repeat(52, (i,a) => {
        const radius = .022 + i * .00033 + (i % 2 ? .002 : 0);
        return [radius*cos(a),radius*sin(a)];
      });
      put('chain-adjuster', {alloy: extrude(cam,.004,{axis:'z',holes:[repeat(16,(_,a)=>[.009*cos(a),.009*sin(a)])]}).translate(x,y,s * .136-.002),
        steel: disc(.004,.014,[x+.027,y,s*.136])}, fixed);
    }
  }
}

// The rotor and its bolts spin. The two-piston floating caliper rides the fork leg.
function frontBrake(put, x, y) {
  const z = .050;
  const rim = (r, n) => repeat(n, (_,a) => [r * cos(a), r * sin(a)]);
  const holes = [rim(.032, seg(40)), ...repeat(6, (_,a) => {
    const slot = [[.34,.048], [.58,.048], [.91,.091], [.88,.10], [.27,.10], [.22,.091]];
    return slot.map(([b,r]) => [r * cos(a+b), r * sin(a+b)]);
  })];
  for (const [r, phase] of [[.113,0],[.123,.06],[.133,.12]]) {
    for (let i=0;i<24;i++) {
      const a = TAU*i/24 + phase;
      holes.push(rim(.0028, 6).map(([px,py])=>[px+r*cos(a),py+r*sin(a)]));
    }
  }
  put('front-disc', {steel: extrude(rim(.14, seg(84)), .004, {axis:'z',holes}).translate(x,y,z-.002),
    alloy: disc(.046,.018,[x,y,.039],.034)}, 'front');
  put('disc-bolts', {chrome: boltCircle(.039,6,hexHead(.011,.005),{axis:'z',at:[x,y,z+.002]})}, 'front');
  const slider = (id, map) => put(id, map, 'slider');
  const centres = [[x-.128,y+.019],[x-.114,y+.054]];
  slider('caliper', {black: [centres.map(([a,b])=>disc(.024,.031,[a,b,.08])),
    box(.039,.076,.01,{at:[x-.116,y+.033,.035]}),
    box(.021,.071,.053,{bevel:.006}).rotateZ(-.34).translate(x-.141,y+.043,.058)]});
  slider('caliper-piston',{steel:centres.map(([a,b])=>disc(.015,.019,[a,b,.070],.011))});
  for(const s of sides) {
    const plate = d => box(.032,.064,.0035).rotateZ(-.32).translate(x-.116,y+.035,z+s*d);
    slider('brake-pad', {pad:plate(.004),steel:plate(.0078)});
  }
  slider('caliper-mount', {alloy:[rod([x-.11,y+.018,.073],[x-.023,y+.052,.077],.011),
    rod([x-.104,y+.065,.073],[x-.048,y+.104,.077],.011)]});
  slider('caliper-bolts', {chrome:[nut([x-.037,y+.054,.096]),nut([x-.06,y+.097,.096])]});
  slider('pad-pin', {chrome:disc(.004,.079,[x-.129,y+.018,.063])});
  slider('bleed-screw',{zinc:[nut([x-.108,y+.07,.086],.009),disc(.003,.01,[x-.108,y+.07,.093])]});
  const steering = (id, map) => put(id,map,'steer');
  put('brake-hose', {black:tube([[x-.109,y+.061,.084],[.49,.49,.121],[.431,.68,.114],[.446,.758,.137],
    [.481,.925,.121],[.449,.975,.148],[.397,.98,.186]],.0046)}, 'hose');
  steering('master-cylinder', {black:[rod([.406,.987,.176],[.405,.99,.242],.017),
    box(.032,.037,.032,{at:[.398,.985,.231]})],zinc:nut([.404,.989,.244],.011)});
  steering('brake-fluid', {black:box(.05,.036,.07,{at:[.398,1.015,.19],bevel:.006}),
    alloy:disc(.008,.002,[.398,1.014,.225])});
  steering('brake-cap', {black:box(.051,.007,.071,{at:[.398,1.036,.19]}),
    zinc:sides.map(s=>cylinder(.003,.002,{at:[.398,1.04,.19+.023*s]}))});
  steering('front-brake-lever', {chrome:[tube([[.402,.99,.234],[.419,.983,.245],[.428,.977,.267],[.411,.968,.363]],.0067),
    oval([.411,.968,.363],[.011,.011,.011])]});
}

function rearBrake(put, x, y) {
  put('rear-drum', {alloy:[disc(.084,.043,[x,y,.059],.0765,40),disc(.081,.006,[x,y,.035],.014,40),
    repeat(3,i=>disc(.086,.003,[x,y,.041+i*.009],.082,40))]},'rear');
  const fixed = (id, map) => put(id,map,'arm');
  for (const a of [0,PI]) {
    const arc = (r0,r1) => lathe([[r0,0],[r1,0],[r1,.028],[r0,.028],[r0,0]],{axis:'z',arc:2.76}).rotateZ(a+.19).translate(x,y,.045);
    fixed('brake-shoes',{pad:arc(.069,.075),alloy:arc(.054,.069)});
  }
  fixed('shoe-springs',{steel:sides.map(s=>spring([x+.049*s,y-.035,.061],[x+.049*s,y+.035,.061],.004,.0012,14))});
  fixed('brake-cam',{zinc:[disc(.009,.077,[x+.059,y,.075]),box(.02,.026,.023,{at:[x+.059,y,.06]})]});
  fixed('brake-plate',{alloy:disc(.076,.009,[x,y,.085],.012,36)});
  const cam = [x+.059,y,.124], rodEnd = [x+.084,y-.073,.153], pedalEnd = [-.075,.297,.153];
  fixed('brake-arm',{steel:[rod(cam,rodEnd,.008),disc(.011,.055,[x+.059,y,.124]),disc(.012,.015,rodEnd)]});
  put('brake-rod',{steel:rod(pedalEnd,rodEnd,.004)},'rod');
  fixed('brake-adjuster',{zinc:hexHead(.014,.013).rotateZ(PI/2).translate(rodEnd[0]-.011,rodEnd[1],rodEnd[2])});
  put('brake-pedal',{black:[tube([pedalEnd,[-.083,.224,.16],[.03,.188,.206],[.157,.219,.203]],.009),
    rod([-.083,.224,.16],[-.083,.224,.082],.016)],chrome:[box(.039,.011,.063,{at:[.157,.222,.209]}),
    repeat(9,i=>box(.034,.003,.003,{at:[.157,.229,.187+i*.0055]}))]});
  put('pedal-stop',{zinc:[cylinder(.004,.032,{at:[-.056,.252,.161]}),hexHead(.012,.007).translate(-.056,.267,.161)]});
  put('pedal-spring',{steel:spring([-.089,.27,.142],[-.16,.34,.136],.008,.0015,13)});
  return [pedalEnd,rodEnd];
}

function fork(put, fx, sx, y0) {
  const steer = (id,map) => put(id,map,'steer');
  const slide = (id,map) => put(id,map,'slider');
  for (const s of sides) {
    const z = s*.086;
    const axis = y => [fx(y),y,z];
    const leg = (a,b,r) => rod(axis(a),axis(b),r,24);
    steer('fork',{chrome:leg(.418,.941,.0175)});
    slide('fork-slider',{alloy:[leg(.299,.59,.024),leg(.32,.39,.027),leg(.57,.595,.027),
      disc(.022,.037,axis(y0),.009),rod(axis(.36),[fx(.36)-.02,.36,z],.012)]});
    slide('fork-seal',{black:leg(.594,.601,.026)});
    slide('dust-seal',{rubber:[leg(.601,.608,.027),leg(.607,.616,.023)]});
    steer('fork-shroud',{paint:[leg(.573,.924,.030),leg(.57,.582,.032)]});
    put('fork-spring',{steel:spring(axis(.558),axis(.918),.011,.0028,20)},'fork-coil');
    slide('fork-damper',{steel:leg(.329,.558,.007)});
    steer('fork-cap',{chrome:leg(.939,.954,.021)});
  }
  slide('pinch-bolt',{zinc:rod([fx(.309)-.032,.309,.085],[fx(.309)+.034,.309,.085],.006)});
  steer('fork-yoke',{black:[rod([fx(.787),.787,-.086],[fx(.787),.787,.086],.021),
    rod([fx(.787),.787,0],[sx(.787),.787,0],.024),sides.map(s=>disc(.014,.007,[fx(.787),.787,s*.108]))]});
  steer('steering-stem',{steel:rod([sx(.76),.76,0],[sx(.96),.96,0],.014)});
  steer('steering-bearing',{zinc:[.794,.903].map(y=>rod([sx(y),y,0],[sx(y+.014),y+.014,0],.029))});
}

function suspension(put,pivot,x,y) {
  const top = [-.547,.654,0], bottom = [x+.007,y+.021,0];
  const point = (t,s) => v(...bottom).lerp(v(...top),t).setZ(s*.138).toArray();
  for (const s of sides) {
    const z = s*.123;
    const link = (a,b,r) => rod(point(a,s),point(b,s),r,20);
    put('swingarm',{black:[rod([pivot[0],pivot[1],z],[x+.02,y,z],.018),
      box(.082,.036,.018,{at:[x+.006,y,z],bevel:.007}),
      rod([pivot[0],pivot[1],z],[pivot[0],pivot[1],0],.022),
      rod([-.298,.34,z],[-.298,.34,0],.016)]},'arm');
    put('swingarm-bush',{steel:disc(.019,.04,[pivot[0],pivot[1],s*.098],.009)},'arm');
    put('rear-shock',{black:[link(0,.61,.021),disc(.019,.029,point(0,s),.007)]},'lower-shock');
    put('shock-rod',{chrome:[link(.38,.976,.008),link(.93,.97,.029),disc(.018,.027,point(1,s),.007)]},'upper-shock');
    put('shock-spring',{chrome:spring(point(springSeats[0],s),point(springSeats[1],s),.029,.0045,11)},'spring');
    put('preload-ring',{chrome:[link(.18,.314,.027),link(.295,.314,.034)],
      black:link(.217,.23,.028)},'lower-shock');
    const offset = t => v(...point(t,s)).add(v(-.052,.014,0)).toArray();
    put('gas-reservoir',{black:[rod(offset(.55),offset(.907),.019),rod(offset(.884),point(.884,s),.014)],
      zinc:rod(offset(.886),offset(.932),.020)},'upper-shock');
    for (const t of [0,1]) {
      const p = point(t,s);
      put('shock-bolt',{zinc:[disc(.014,.01,[p[0],p[1],.154*s]),nut([p[0],p[1],.159*s],.018,s)]}, t ? null : 'arm');
    }
  }
  put('swingarm-pivot',{steel:disc(.01,.287,pivot),chrome:nut([pivot[0],pivot[1],-.143],.019,-1)});
  return [top,bottom];
}

// Single down tube with the crankcase closing the bottom of the frame.
function frame(put, stemX) {
  const tubes = [
    tube([[stemX(.883),.883,0],[.23,.804,0],[-.148,.711,0],[-.25,.665,0]],.022),
    tube([[stemX(.809),.809,0],[.324,.675,0],[.303,.507,0],[.266,.296,0],[.213,.244,0]],.019),
    rod([-.19,.345,-.124],[-.19,.345,.124],.024),
  ];
  for (const s of sides) {
    const z = s*.09;
    tubes.push(tube([[-.18,.695,0],[-.226,.675,z],[-.276,.49,z],[-.19,.345,z]],.015),
      tube([[-.216,.69,z],[-.315,.684,z],[-.547,.654,z],[-.584,.636,z]],.013),
      tube([[-.19,.345,z],[-.334,.393,z],[-.53,.584,z],[-.547,.654,z]],.014),
      rod([-.547,.654,z],[-.547,.654,s*.132],.016),
      rod([.212,.244,0],[.213,.244,s*.065],.015));
    put('frame-plates', {black:extrude([[-.246,.34],[-.217,.417],[-.138,.362],[-.103,.235],[-.188,.24]],
      .008,{axis:'z',bevel:.002}).translate(0,0,s*.076-.004)});
    put('footrest',{black:[disc(.014,.177,[-.032,.207,s*.117]),disc(.019,.013,[-.032,.207,s*.162])],
      chrome:nut([-.032,.207,s*.201],.018,s)});
    put('footrest-rubber',{rubber:[disc(.021,.1,[-.032,.207,s*.216]),repeat(12,i =>
      disc(.024,.004,[-.032,.207,s*(.17+i*.008)]))]});
    put('pillion-footrest',{black:[rod([-.358,.414,z],[-.359,.34,s*.15],.012),disc(.012,.097,[-.359,.34,s*.181])],
      rubber:box(.041,.026,.088,{at:[-.359,.34,s*.194],bevel:.006}),chrome:nut([-.359,.34,s*.239],.014,s)});
  }
  put('frame',{black:tubes,zinc:sides.map(s=>nut([-.19,.345,s*.115],.017,s))});
  put('head-stock',{black:rod([stemX(.79),.79,0],[stemX(.915),.915,0],.033,24)});
  put('head-stay',{steel:sides.map(s=>rod([.092,.655,s*.03],[.046,.764,s*.017],.009)),zinc:disc(.009,.092,[.092,.665,0])});

  // Both stands are shown folded for a running motorcycle.
  put('centre-stand',{black:[sides.map(s=>[
    tube([[-.166,.221,s*.088],[-.315,.194,s*.103],[-.402,.17,s*.127]],.011),
    box(.04,.033,.01,{at:[-.404,.171,s*.126]})]),disc(.009,.213,[-.326,.192,0]),
    rod([-.373,.177,-.112],[-.414,.192,-.202],.009)]});
  put('stand-pivot',{steel:disc(.012,.205,[-.166,.221,0]),zinc:nut([-.166,.221,-.101],.017,-1)});
  put('stand-spring',{steel:spring([-.169,.261,.113],[-.293,.197,.11],.009,.002,15)});
  put('side-stand',{black:[tube([[-.162,.281,-.111],[-.186,.231,-.148],[-.341,.204,-.18],[-.402,.208,-.188]],.011),
    box(.061,.009,.04,{at:[-.403,.208,-.185],bevel:.004})],steel:nut([-.162,.281,-.12],.021,-1)});
  put('side-spring',{steel:spring([-.128,.256,-.154],[-.231,.215,-.168],.007,.0015,16)});

  const pod = (depth,z) => loft(repeat(2,i=>repeat(42,(_,a) => [
    -.169+.083*cos(a)+.009*sin(a), .562-.103*sin(a), z+i*depth,
  ])));
  put('utility-box',{black:pod(.087,.04),alloy:pod(.006,.127)});
  put('utility-lid',{paint:oval([-.169,.562,.13],[.083,.103,.026]),gold:pod(.002,.133)});
  put('utility-lock',{chrome:disc(.012,.012,[-.165,.504,.153]),black:box(.012,.003,.002,{at:[-.165,.504,.16]})});
}

// A rolled edge rather than a solid arch. The front blade goes up and down
// with the sliders, while the rear one stays with the sprung frame.
function mudguards(put, front, rf, back, rr) {
  function blade(id, x, y, r, w, start, end, motion) {
    const stations = seg(62, 34), sections = seg(18, 12);
    const point = (i,t,offset=0) => {
      const a = start + (end-start)*i/stations + .077*t*t*(2*i/stations-1);
      const radius = r + w*.67*(cos(t*1.35)-1) + offset;
      return [x + radius*cos(a),y + radius*sin(a),w*sin(t*1.35)];
    };
    const rim = (t,rise=0) => tube(repeat(stations+1,i=>point(i,t,rise)),.0021,{seg:stations,radial:6});
    const arch = loft(repeat(stations+1,i => [
      ...repeat(sections+1,j => point(i,2*j/sections-1)),
      ...repeat(sections+1,j => point(i,1-2*j/sections,-.004)),
    ]));
    put(id,{paint:[arch,rim(-1),rim(1)], gold:sides.map(s=>rim(.84*s,.0006))},motion);
  }
  blade('front-mudguard',front,rf,.364,.071,.94,3.54,'slider');
  blade('rear-mudguard',back,rr,.414,.097,.42,3.086);
  for (const s of sides) {
    const f = [front-.018,rf+.047,s*.108];
    const fp = [[front-.321,rf-.021,s*.07],[front+.058,rf+.322,s*.07]];
    put('front-stay',{paint:fp.map(p=>rod(f,p,.0065)),chrome:[f,...fp].map(p=>nut(p,.011,s))},'slider');
    const stay = [[-.325,.41,.11],[-.427,.49,.115],[-.559,.635,.113],[-.729,.691,.104],
      [-.94,.588,.102],[-1.045,.441,.094]].map(([x,y,z])=>[x,y,s*z]);
    put('rear-stay',{black:[tube(stay,.011),rod([-.538,.49,.114*s],stay[4],.009),
      rod([-.538,.49,.114*s],[-.37,.412,.11*s],.009)], chrome:[stay[0],stay[2],stay[4]].map(p=>nut(p,.015,s))});
    put('plate-nuts',{zinc:nut([-.965,.58,.113*s],.014,s)});
  }
  put('grab-rail',{chrome:tube([[-.345,.656,-.102],[-.359,.704,-.17],[-.488,.701,-.17],[-.511,.65,-.102]],.008)});
  const grid = [[-.474,.368],[-.484,.588],[-.84,.55],[-.943,.403],[-.923,.339],[-.537,.32]];
  put('sari-guard',{black:[tube(grid.map(([x,y])=>[x,y,-.181]),.006,{closed:true,seg:46}),
    repeat(7,i=>rod([-.501-i*.061,.332,-.181],[-.501-i*.061,.596-.0051*i,-.181],.003)),
    rod([-.483,.455,-.181],[-.938,.455,-.181],.003),rod([-.484,.588,-.181],[-.459,.53,-.114],.006),
    rod([-.89,.531,-.181],[-.944,.57,-.116],.006)]});
  put('plate-holder',{black:[box(.123,.022,.173,{at:[-1.006,.621,0],bevel:.007}),
    box(.015,.189,.204,{bevel:.004}).rotateZ(-.11).translate(-1.076,.526,0),
    ...sides.map(s=>rod([-.948,.576,s*.096],[-1.071,.58,s*.093],.012))],
    cream:box(.005,.083,.192,{bevel:.002}).rotateZ(-.11).translate(-1.09,.49,0),
    zinc:sides.map(s=>cylinder(.005,.005,{axis:'x',at:[-1.092,.514,.08*s]}))});
  put('tail-socket',{steel:cylinder(.016,.056,{axis:'x',at:[-1.051,.589,0]})});
  put('tail-bulb',{zinc:cylinder(.011,.022,{axis:'x',at:[-1.076,.589,0]}),
    cream:oval([-1.097,.589,0],[.016,.015,.015])});
  put('tail-light',{red:oval([-1.092,.589,0],[.033,.041,.058]),
    chrome:cylinder(.047,.009,{axis:'x',at:[-1.078,.589,0],inner:.042}).scale(1,1,1.27)});
  indicators(put,'rear-indicator',-1.034,.569,-1);
}

function indicators(put,id,x,y,sign,motion) {
  const lamp = (offset,radius,length,s) => cylinder(radius,length,{axis:'x',chamfer:.004,at:[x+sign*offset,y,s*.169]});
  for (const s of sides) put(id,{black:disc(.011,.083,[x,y,s*.117]),
    chrome:[oval([x,y,s*.169],[.044,.035,.035]),lamp(.017,.035,.022,s)],
    amber:[lamp(.032,.032,.017,s),oval([x+sign*.039,y,s*.169],[.010,.031,.031])]},motion);
}

// Each station records distance from the centre, height, half-width and
// thickness of the saddle. A raised rear lip, edge piping and panel seam
// follow the cushion, including where it narrows into the seat nose.
function saddle(put) {
  const rows = [[-.535,.8,.022,.012],[-.53,.799,.066,.027],[-.501,.789,.119,.04],
    [-.459,.774,.145,.046],[-.413,.76,.153,.053],[-.357,.751,.148,.054],
    [-.309,.752,.126,.049],[-.251,.758,.103,.042],[-.192,.766,.078,.041],
    [-.168,.77,.061,.034],[-.16,.771,.028,.019]];
  const curve = (a) => Math.sign(a)*Math.abs(a)**.7;
  const ring = ([x,y,w,h],a) => [x, y+h*curve(cos(a)), -w*curve(sin(a))];
  put('seat',{seat:loft(rows.map(r=>repeat(seg(32),(_,a)=>ring(r,a)))),
    black:[sides.map(s=>tube(rows.map(r=>ring(r,1.96*s)),.0025)),
      tube(repeat(28,i=>ring(rows[3],-1.55+3.1*i/27)),.0018,{radial:5,seg:22})]});
  for (const s of sides) {
    const a = [-.445,.675,.093*s], b = [-.445,.751,.093*s];
    put('seat-spring',{chrome:[spring(a,b,.022,.004,6),cylinder(.024,.005,{at:a}),cylinder(.024,.005,{at:b})]});
  }
  put('seat-bracket',{black:[box(.135,.014,.22,{at:[-.387,.717,0],bevel:.006}),
    sides.map(s=>rod([-.194,.698,s*.055],[-.322,.717,s*.056],.012))],
    zinc:disc(.011,.138,[-.193,.709,0])});
}

function handlebars(put) {
  const steer = (id,map) => put(id,map,'steer');
  const bar = [[.326,.988,.054],[.345,.994,.091],[.378,1.007,.131],
    [.38,1.005,.179],[.365,.998,.257],[.342,.994,.375]];
  steer('handlebar',{chrome:tube([...bar.map(([x,y,z])=>[x,y,-z]).reverse(),...bar],.011,{radial:14,seg:60})});
  for (const s of sides) {
    const pivot = [.38,1.005,s*.19];
    const grip = t => [.365-.027*t,.998-.005*t,s*(.257+.134*t)];
    steer('handlebar-clamp',{paint:box(.058,.061,.029,{at:[.326,.974,s*.038],bevel:.009}),
      chrome:[disc(.02,.03,[.326,.988,s*.038],.011),sides.map(u=>hexHead(.01,.005).translate(.326+u*.02,1.003,s*.038))]});
    steer(s===1?'throttle-grip':'left-grip',{rubber:[
      rod(grip(0),grip(.94),.017,24),rod(grip(0),grip(.045),.021),
      repeat(12,i=>rod(grip(.067+i*.071),grip(.092+i*.071),.0177,20))],
      black:rod(grip(.94),grip(1),.018,22)});
    steer(s===1?'right-switch':'left-switch',{black:[rod(grip(-.31),grip(-.015),.028,24),
      box(.028,.028,.037,{at:[.347,.988,s*.231],bevel:.006})],
      rubber:box(.016,.01,.021,{at:[.339,.995,s*.231]}),zinc:disc(.005,.006,[.349,.982,s*.25])});
    const centre = [.289,1.192,s*.336];
    steer('mirror-stem',{chrome:tube([pivot,[.387,1.051,s*.19],[.379,1.085,s*.2],[.322,1.157,s*.304],centre],.0057),
      black:rod(pivot,[.385,1.041,s*.19],.012)});
    const orient = shape => shape.rotateY(s*.32).rotateZ(-.14).translate(...centre);
    const discAt = (r,len,shift) => orient(cylinder(r,len,{axis:'x',chamfer:.002,at:[shift,0,0]}));
    steer('mirror',{chrome:[discAt(.052,.013,0),orient(oval([.009,0,0],[.014,.049,.049]))],
      black:discAt(.049,.002,-.0067),alloy:discAt(.047,.003,-.008)});
  }
  steer('starter-button',{rubber:cylinder(.009,.013,{axis:'x',at:[.331,.98,.231]})});
  steer('kill-switch',{red:box(.021,.012,.022,{at:[.372,1.03,.232],bevel:.003})});
  steer('bistarter',{black:[rod([.382,1.01,-.2],[.334,1.015,-.194],.006),
    box(.023,.008,.033,{at:[.335,1.017,-.184]})]});
  steer('clutch-lever',{chrome:[tube([[.384,1.003,-.198],[.405,.989,-.224],[.423,.986,-.256],[.401,.972,-.365]],.0068),
    oval([.401,.972,-.365],[.011,.011,.011])],black:box(.038,.031,.044,{at:[.39,1,-.193],bevel:.006})});
  steer('clutch-adjuster',{steel:disc(.007,.052,[.403,.998,-.158]),chrome:nut([.403,.998,-.176],.014)});
  put('clutch-cable',{black:tube([[.403,.998,-.139],[.495,.935,-.12],[.45,.78,-.123],[.306,.689,-.069],
    [.23,.671,-.075],[.014,.652,-.112],[-.066,.519,-.104],[-.098,.453,-.065]],.0047)}, 'control');
  put('throttle-cable',{black:sides.map(s=>tube([[.366,.988,.239+s*.006],[.449,.957,.207+s*.009],
    [.488,.823,.131+s*.008],[.361,.731,.078+s*.009],[.22,.72,.057+s*.011],
    [-.021,.675,.032+s*.008],[-.083+.02*s,.595,.036]],.0036))}, 'control');
}

// The casquette encloses the fork tops and houses the gauges and pilot lamps.
function headlamp(put) {
  const steer = (id,map) => put(id,map,'steer');
  const shell = rows => loft(rows.map(([x,y,w,h])=>repeat(seg(44),(_,a)=>[x,y+h*cos(a),-w*sin(a)])));
  const turned = (profile,n=44) => lathe(profile,{axis:'x',seg:n}).translate(0,.901,0);
  const front = (r,width,x,inner=0) => cylinder(r,width,{axis:'x',inner,at:[x,.901,0],seg:44});
  steer('nacelle',{paint:[shell([[.299,.923,.027,.024],[.316,.918,.074,.042],[.354,.903,.108,.069],
    [.389,.901,.121,.092],[.423,.902,.114,.097],[.45,.901,.099,.096],[.468,.901,.099,.096]]),
    sides.map(s=>rod([.427,.812,s*.083],[.351,.934,s*.083],.035,22))]});
  steer('headlight',{chrome:turned([[.018,.43],[.036,.434],[.058,.452],[.079,.48],[.084,.499],
    [.084,.508],[.08,.508],[.078,.486],[.056,.456],[.033,.435],[.018,.434],[.018,.43]])});
  steer('headlight-rim',{chrome:[turned([[.086,.459],[.097,.461],[.098,.467],[.094,.47],
    [.094,.494],[.092,.507],[.087,.514],[.082,.514],[.081,.508],[.086,.504],[.086,.459]]),
    loft(repeat(30,i=>{
      const a=(i/29-.5)*1.88;
      const edge=(x,r)=>[x,.901+r*cos(a),r*sin(a)];
      const forward=.504+.049*(1-(a/.94)**2);
      return [edge(.492,.094),edge(forward,.092),edge(forward,.095),edge(.492,.097)];
    }))],rubber:front(.094,.003,.475,.092)});
  steer('rim-screw',{zinc:hexHead(.008,.004).translate(.482,.995,0)});
  steer('headlight-lens',{lens:[oval([.509,.901,0],[.015,.083,.083]),
    repeat(15,i=>{
      const z=(i-7)*.01,h=sqrt(.08**2-z**2);
      return tube(repeat(7,j=>{
        const y=h*(j/3-1);
        return [.51+.015*sqrt(1-(y*y+z*z)/.083**2),.901+y,z];
      }),.0009,{seg:8,radial:5});
    })]});
  steer('headlight-bulb',{cream:oval([.459,.901,0],[.025,.009,.009]),
    zinc:[front(.011,.023,.433),front(.019,.004,.432)]});
  steer('bulb-clip',{steel:tube([[.43,.918,-.018],[.428,.888,-.015],[.424,.881,0],[.428,.888,.015],[.43,.918,.018]],.0012)});
  steer('headlight-boot',{rubber:turned([[.014,.394],[.023,.404],[.048,.421],[.048,.43],[.014,.43],[.014,.394]])});
  steer('headlight-plug',{black:box(.029,.03,.033,{at:[.384,.901,0]}),
    zinc:repeat(3,(_,a)=>box(.015,.004,.004,{at:[.401,.901+.01*sin(a),.01*cos(a)]}))});
  indicators(put,'indicator',.458,.761,1,'steer');
  for (const s of sides) {
    const bullet = (x,r,w) => cylinder(r,w,{axis:'x',chamfer:.003,at:[x,.947,s*.098]});
    steer('pilot-lamp',{paint:oval([.399,.944,s*.096],[.048,.03,.025]),
      chrome:bullet(.437,.023,.014),cream:bullet(.445,.018,.012)});
    const horn = (x,r,w) => cylinder(r,w,{axis:'x',at:[x,.658,s*.055]});
    put('horn',{black:[horn(.304,.044,.026),horn(.323,.046,.012),rod([.288,.658,0],[.294,.658,s*.055],.01)],
      alloy:[horn(.331,.007,.006),repeat(3,i=>cylinder(.02+i*.009,.002,{axis:'x',inner:.018+i*.009,at:[.329,.658,s*.055]}))]});
  }
  const dial = (x,z,r,h,y) => cylinder(r,h,{at:[x,y,z],chamfer:.0015,seg:36});
  const face = (x,z,y) => [.405+x,y,z];
  steer('speedometer',{black:dial(.405,0,.043,.038,.989),chrome:dial(.405,0,.043,.009,1.006),
    cream:dial(.405,0,.038,.002,1.011),tread:[repeat(41,i=>{
      const a=(i/40-.5)*2.49;
      return rod(face(.034*cos(a),.034*sin(a),1.013),face((i%4?.031:.026)*cos(a),(i%4?.031:.026)*sin(a),1.013),i%4?.0006:.001);
    }),box(.007,.002,.022,{at:face(-.014,0,1.013)}),dial(.405,0,.003,.004,1.014)],
    red:rod(face(0,0,1.015),face(-.022,-.019,1.015),.0013)});
  steer('ignition-switch',{chrome:dial(.357,-.063,.021,.037,.97),
    black:[dial(.357,-.063,.016,.002,.989),box(.013,.003,.003,{at:[.357,.993,-.063]})],
    zinc:dial(.357,-.063,.011,.003,.991)});
  steer('warning-lights',{chrome:dial(.357,.063,.022,.037,.97),black:dial(.357,.063,.018,.002,.989),
    amber:dial(.357,.056,.006,.003,.991),red:dial(.357,.07,.006,.003,.991)});
}

// The tank narrows under the rider's knees. Pads, lining and lettering are
// drawn on the same changing cross-sections so they follow the curved sides.
function tank(put) {
  const stations = [
    [-.174,.748,.763,.009],[-.169,.733,.784,.041],[-.152,.723,.808,.074],
    [-.114,.719,.842,.101],[-.065,.721,.873,.115],[-.005,.723,.902,.123],
    [.062,.724,.925,.138],[.112,.724,.935,.145],[.155,.724,.936,.146],
    [.197,.725,.932,.137],[.229,.731,.921,.117],[.258,.745,.902,.089],
    [.276,.767,.874,.063],[.283,.797,.846,.037],[.285,.814,.83,.009],
  ];
  const shape = new THREE.CatmullRomCurve3(stations.map(([x,lo,hi])=>v(x,lo,hi)));
  const span = new THREE.CatmullRomCurve3(stations.map(([x,,,w])=>v(x,w,0)));
  const sample = repeat(85,i=>{
    const {x,y:low,z:high} = shape.getPoint(i/84);
    return {x,mid:(low+high)*.5,h:(high-low)*.5,w:span.getPoint(i/84).y};
  });
  const power = (t, n) => Math.sign(t)*Math.abs(t)**n;
  const ring = ({x,mid,h,w},a) => [x,mid+h*power(cos(a),.79),-w*power(sin(a),.79)];
  function side(x,y,s,d) {
    const i = sample.findIndex(r=>r.x>x);
    const a = sample[i-1], b = sample[i], t = (x-a.x)/(b.x-a.x);
    const lerp = key => a[key]+t*(b[key]-a[key]);
    const q = power((y-lerp('mid'))/lerp('h'),1/.79);
    return [x,y,s*(lerp('w')*Math.max(0,1-q*q)**.395+d)];
  }
  const lining = sides.map(s=>tube(sample.slice(4,-5).map(r=>ring(r,2.47*s)),.0016,{seg:60,radial:6}));
  put('tank',{paint:[loft(sample.map(r=>repeat(seg(52,36),(_,a)=>ring(r,a)))),
    cylinder(.037,.02,{at:[.117,.931,0],inner:.028,seg:36})], gold:lining});
  put('cap-seal',{rubber:cylinder(.037,.003,{at:[.117,.941,0],inner:.026})});
  put('fuel-cap',{chrome:[cylinder(.036,.012,{at:[.117,.947,0],chamfer:.004}),
    cylinder(.021,.004,{at:[.117,.953,0],chamfer:.001}),box(.019,.006,.026,{at:[.149,.949,0]})],
    black:box(.013,.001,.003,{at:[.117,.955,0]})});
  for (const [x,y,w] of [[.237,.766,.122],[-.127,.731,.096]]) {
    put('tank-bolt',{steel:disc(.005,2*w,[x,y,0]),chrome:sides.map(s=>nut([x,y,s*w],.014,s))});
    put('tank-rubber',{rubber:sides.map(s=>disc(.013,.018,[x,y,s*(w-.014)],.005))});
  }
  // Concentric strips conform to the body and retain smooth normals over the crown.
  for (const s of sides) {
    const pad = (a,r,h) => {
      const dx=power(cos(a),.74), dy=power(sin(a),.74);
      return side(-.076+.072*r*dx,.804+r*(.023*dx+.044*dy*(1+dx*.3)),s,h);
    };
    const band = (shape,r,h) => repeat(seg(52,32),(_,a)=>shape(-s*a,r,h));
    put('knee-pad',{rubber:loft([[1,.001],[1,.007],[.93,.012],[.86,.013],[.64,.015],[.36,.017],[.04,.018]]
      .map(([r,h])=>band(pad,r,h))),
      tread:[tube(band(pad,.87,.013),.0025,{closed:true,seg:40,radial:6}),repeat(6,i=>{
        const dy=(i-2.5)*.25;
        return tube(repeat(14,j=>{
          const dx=(j/13-.5)*1.4*sqrt(1-dy**2);
          return side(-.076+.072*dx,.804+.023*dx+.044*dy*(1+dx*.3),s,.018-.004*(dx*dx+dy*dy));
        }),.0023,{seg:13,radial:6});
      })]});
    const badge=(a,r,h)=>side(.122+.097*r*power(cos(a),.78),.837+.064*r*power(sin(a),.78),s,h);
    const border = r => tube(band(badge,r,.004),.002,{closed:true,seg:54,radial:6});
    put('tank-badge',{cream:loft(repeat(13,i=>band(badge,1-i*.083,.003))),
      gold:[border(1),border(.929)],red:tankLetters((x,y)=>side(.122+(x-.122)*s,y,s,.005))});
  }
}

// Plain stroke lettering, in bike space, stays legible when the tank is lifted.
function tankLetters(point) {
  const alphabet = {
    R: ['601543','48'], O: ['60286'], Y: ['047','24'], A: ['618','35'],
    L: ['068'], E: ['2068','35'], N: ['6082'], F: ['602','35'],
    I: ['02','17','68'], D: ['601586'],
  };
  const pieces = [];
  for (const [word,y] of [['ROYAL',.856],['ENFIELD',.822]]) {
    [...word].forEach((letter,i)=>{
      const origin=(i-(word.length-1)/2)*.019;
      const dot=n=>point(.122+origin+(n%3-1)*.006,y+(1-Math.floor(n/3))*.011);
      for (const path of alphabet[letter]) {
        for (let j=1;j<path.length;j++) pieces.push(rod(dot(+path[j-1]),dot(+path[j]),.00165,6));
      }
    });
  }
  return pieces;
}
