// Classic 500 UCE. Layout from the 2016 domestic handbook, pp. 5, 12–13, and
// Royal Enfield 597451, sections 04 and 06 (shared UCE assemblies). Dimensions
// below are drawing estimates in mm, except for the catalogue bore, stroke,
// ratios and chain data. Convert to workshop metres at the mesh boundary.
import * as THREE from 'three';
import {box, cylinder, extrude, lathe, merge, part, roundedBlock, seg, tube} from '../car/kit.js';
import {sliderCrank, valveLift, lobePeakPhase, lobeRadii, loopPath, loopAt, linkCount} from '../sim/kin.js';

const {cos, sin, PI} = Math;
const tau = 2 * PI, both = [-1, 1];
const crankX = 105, crankY = 335, mainX = -95;
const many = (n, fn) => Array.from({length: n}, (_, i) => fn(i, i * tau / n));
const disc = (r, depth, at, inner = 0, axis = 'z', bevel = 0, count = 24) =>
  cylinder(r, depth, {at, inner, axis, chamfer: bevel, seg: count});
const post = (r, h, at, inner, bevel, count) => disc(r, h, at, inner, 'y', bevel, count);
const pad = (w, h, d, at, bevel = 1) => box(w, h, d, {at, bevel});
const block = (w, h, d, at, radius, bevel = 1) => roundedBlock(w, h, d, {at, radius, bevel});
const slab = (shape, z, d, bevel = 0, holes = []) =>
  extrude(shape, d, {axis: 'z', bevel, holes}).translate(0, 0, z);
const line = (r, points, n = 18, radial = 10, closed = false) => tube(points, r, {seg: n, radial, closed});
const bolts = (points, r = 5, h = 5, axis = 'z') => points.map(p => disc(r, h, p, 0, axis, .65, 6));
const circle = (r, n, x = 0, y = 0) => many(n, (_, a) => [x + r * cos(a), y + r * sin(a)]);
const helix = (r, h, turns, wire) => {
  const n = turns * 9;
  return line(wire, many(n + 1, i => [r * cos(tau * i / 9), h * i / n, r * sin(tau * i / 9)]), n, 6);
};
function gear(r, teeth, width, bore = 7, tooth = 2) {
  const edge = many(teeth, (_, a) => [-.5, -.24, -.14, .14, .24].map(k => {
    const d = r + (Math.abs(k) < .2 ? tooth : -tooth);
    return [d * cos(a + k * tau / teeth), d * sin(a + k * tau / teeth)];
  })).flat();
  return slab(edge, -width / 2, width, 0, [circle(bore, 16)]);
}

// Place a gap opposite the mating tooth at the two pitch circles' contact.
function meshPhase(bearing, driver, driven, phase = 0) {
  return (bearing + PI + ((bearing-phase)*driver - PI)/driven) % (tau/driven);
}

// The workshop photo in 597451 §05-12 shows the pin recessed between the
// skirts. Leave the centre open for the rod and cut each ring groove separately.
function pistonCasting(bore) {
  const r = bore - .1, groove = bore - 3.2;
  const crown = lathe([[r-5,10.4],[r-.6,10.4],[r,11],
    [r,11.4],[groove,11.4],[groove,15.8],[r,15.8],
    [r,17.4],[groove,17.4],[groove,19.6],[r,19.6],
    [r,21.4],[groove,21.4],[groove,23.6],[r,23.6],
    [r,27.5],[r-1.4,29],[.01,29],[.01,22],[r-7,22],[r-5,18],[r-5,10.4]], {seg: 56});
  const skirt = lathe([[r-4,-24],[r-.7,-24],[r,-23.3],[r,11],[r-4,11],[r-4,-24]],
    {seg: 22, arc: 2*PI/3}).rotateY(PI/3);
  const boss = [[-22,13],[-22,-19],[-14,-19],[-9,-16],[9,-16],[14,-19],[22,-19],[22,13]];
  const hole = circle(10.1, seg(40, 22));
  return [crown, skirt, skirt.clone().rotateY(PI), both.map(s => [
    slab(boss, s > 0 ? 12 : -30, 18, .7, [hole]),
    disc(14, 5, [0,0,32*s], 10.1, 'z', .8, 40),
    both.map(t => pad(3.7, 34, 7, [21*t,-6,32*s], .7)),
  ])];
}

// Crankshaft and split flywheels. The big-end eye rotates around the pressed
// crankpin and the little end follows the same analytic slider as the gauges.
function crankTrain(put, {boreMm, strokeMm}) {
  const radius = strokeMm / 2, rod = 158, bore = boreMm / 2;
  const at = [crankX, crankY, 0];
  const crank = put('crankshaft', {steel: both.map(s => [
    disc(12.5, 90, [0, 0, s * 83]), disc(21, 15, [0, 0, s * 39], 12.5, 'z', 2),
  ])}, at);
  const fly = put('flywheel', {
    cast: both.map(s => [disc(79, 16, [0, 0, s * 22], 20, 'z', 2, 42),
      slab([[-67,-11],[-60,-37],[-40,-59],[0,-73],[40,-59],[60,-37],[67,-11],[28,-17],[0,-30],[-28,-17]], s * 31 - 5, 10, 2)]),
    bright: both.map(s => disc(80, 11, [0, 0, s * 22], 77, 'z', 1, 42)),
  }, at);
  put('main-bearing', {steel: both.map(s => disc(31, 14, [0, 0, s * 53], 12.5, 'z', 1.5))}, at);
  const pin = put('crankpin', {steel: disc(17.5, 64, [0, radius, 0], 4, 'z', 1)}, at);
  const link = [
    put('connecting-rod', {steel: [disc(27, 21, [0,0,0], 21, 'z', 1.5), disc(15, 20, [0,rod,0], 10, 'z', 1.2),
      slab([[-15,20],[15,20],[8,rod - 12],[-8,rod - 12]], -4, 8, 1)],
    bright: both.map(s => pad(4, rod - 33, 15, null, 1).rotateZ(s * .048).translate(10 * s, rod / 2 + 6, 0))}),
    put('big-end', {bronze: disc(21, 20, [0,0,0], 17.5), steel: many(24, (_, a) =>
      disc(1.7, 21, [19.25 * cos(a), 19.25 * sin(a), 0], 0, 'z', 0, 6))}),
  ];
  const ring = (y, h, angle) => lathe([[bore-3,y],[bore,y],[bore,y+h],[bore-3,y+h],[bore-3,y]],
    {arc: tau - .03, seg: 36}).rotateY(angle);
  const piston = [
    put('piston', {alloy: pistonCasting(bore)}),
    put('gudgeon-pin', {bright: disc(10, 66, [0,0,0], 6, 'z', .45, 36)}),
    put('pin-circlip', {steel: both.map(s => lathe([[9,-.5],[10.3,-.5],[10.3,.5],[9,.5],[9,-.5]],
      {axis: 'z', arc: tau - .38}).translate(0,0,s * 33.6))}),
    put('top-ring', {steel: ring(21.5, 2, 0)}), put('second-ring', {steel: ring(17.5, 2, 2.1)}),
    put('oil-ring', {steel: [ring(11.5, 1.2, 4.2), ring(14.5, 1.2, 4.2)], bronze: ring(12.7, 1.8, 4.2)}),
  ];
  piston[0].children[0].userData.reference = true;
  return angle => {
    const {s, rodDeg} = sliderCrank(angle * 180 / PI, radius, rod);
    for (const piece of [crank, fly, pin]) piece.rotation.z = -angle;
    for (const piece of link) {
      piece.position.set(crankX + radius * sin(angle), crankY + radius * cos(angle), 0).multiplyScalar(.001);
      piece.rotation.z = rodDeg * PI / 180;
    }
    for (const piece of piston) piece.position.set(crankX, crankY + s, 0).multiplyScalar(.001);
  };
}

// Exhaust gear meshes with the crank pinion and drives the inlet gear. Each
// cam pushes a roller tappet and a rod up, tipping its rocker over the valve.
function valveTrain(put) {
  // Single and double timing marks as seen from the right, 597451 §05-58.
  const toExhaust = Math.atan2(36,32), toInlet = Math.atan2(7,-64);
  const exhaustPhase = meshPhase(toExhaust,16,32);
  const inletPhase = meshPhase(toInlet,32,32,exhaustPhase);
  const punch = a => disc(1.2,.5,[27*cos(a),27*sin(a),13.5],0,'z',0,8);
  const pinion = put('pinion', {steel: gear(16, 16, 9, 12.5, 1.5),
    dark: disc(1,.5,[14*cos(toExhaust),14*sin(toExhaust),4.5],0,'z',0,8)}, [105,335,81]);
  const oilGear = put('oil-pump-drive', {
    porcelain: [gear(19,19,7,5,1.4).rotateZ(meshPhase(Math.atan2(-39,-33),32,19,inletPhase)),
      disc(9,4,[0,0,5],5)], steel: [disc(5,22,[0,0,-3]),disc(7,1,[0,0,7],5)]}, [40,339,81]);
  const moving = [];
  for (const side of both) {
    const kind = side > 0 ? 'exhaust' : 'inlet';
    const x = 105 + side * 32, y = side > 0 ? 371 : 378;
    const valveX = 105 + side * 20;
    const radii = lobeRadii(kind, 16, 44);
    const lobe = radii.map((r, i) => [-r * sin(i * tau / radii.length), r * cos(i * tau / radii.length)]);
    const cam = put(kind + '-cam', {
      steel: [gear(32, 32, 9, 8, 1.5).rotateZ(side > 0 ? exhaustPhase : inletPhase).translate(0,0,9),
        disc(10, 19, [0,0,1], 7)],
      dark: side > 0 ? [punch(toInlet),both.map(s => punch(PI+toExhaust+s*.09))] : punch(toInlet+PI),
      bright: slab(lobe, -11, 14, 0, [circle(8, 12)]).rotateZ(-side * lobePeakPhase(kind) * PI / 360),
      bronze: disc(13, 1, [0,0,14], 7),
    }, [x,y,72]);
    put('cam-spindle', {steel: disc(7, 46, [x,y,70]), bright: bolts([[x,y,95]], 9)});
    let weight;
    if (side > 0) weight = put('decompressor', {bronze: [
      slab([[-20,0],[-14,-16],[0,-23],[13,-19],[11,-13],[0,-15],[-10,-10],[-16,1]], -3, 6, 1),
      disc(4, 9, [-18,0,0])]}, [x,y,90]);
    const tappet = put(kind + '-tappet', {steel: [post(10.7, 34, [0,28,0], 5, 1), disc(8, 11, [0,8,0], 3)],
      bright: [disc(3, 20, [0,8,0]), post(7, 8, [0,44,0], 4)]});
    const base = y + 16, pushY = base + 46, tip = 650;
    const pushrod = put(kind + '-pushrod', {alloy: post(4, tip - pushY, [0,(tip - pushY)/2,0]),
      steel: [post(5, 9, [0,3,0], 0, 1), post(5, 10, [0,tip - pushY - 4,0], 0, 1)]});
    const rocker = put(kind + '-rocker', {steel: [
      line(6, [[valveX-x,0,-34],[-4 * side,2,-16],[0,1,12],[0,0,34]], 9),
      disc(10, 20, [0,0,0], 5, 'x', 1),
      post(7, 10, [valveX-x,0,-34]), post(7, 10, [0,0,34])]}, [x,655,34]);
    put('rocker-bearing', {bright: disc(5, 38, [x,655,34], 0, 'x'),
      cast: both.map(s => pad(8, 20, 17, [x+s*14,649,34], 2))});
    const valve = put(kind + '-valve', {bright: lathe([[.1,0],[16,0],[17,2],[15,4],[8,6],[3.5,11],[3.5,76],[.1,76]], {seg: 22})});
    put('valve-seat', {bronze: post(19, 4, [valveX,577,0], 16)});
    put('valve-guide', {bronze: post(6, 22, [valveX,593,0], 3.5)});
    put('valve-seal', {rubber: post(7, 6, [valveX,605,0], 3.5)});
    const spring = put('valve-spring', {steel: helix(11, 39, 6, 1.8)}, [valveX,604,0]);
    const retainer = put('valve-retainer', {alloy: post(14, 4, [0,0,0], 5, 1)});
    const collet = put('valve-collet', {bronze: post(5, 6, [0,0,0], 3.5)});
    moving.push((angle) => {
      const lift = valveLift(kind, angle * 180 / PI);
      cam.rotation.z = side * angle / 2;
      if (weight) weight.rotation.z = cam.rotation.z;
      tappet.position.set(x, base + lift, 68).multiplyScalar(.001);
      pushrod.position.set(x, pushY + lift, 68).multiplyScalar(.001);
      rocker.rotation.x = -Math.asin(lift / 34);
      valve.position.set(valveX, 574 - lift, 0).multiplyScalar(.001);
      spring.scale.y = 1 - lift / 39;
      retainer.position.set(valveX, 643 - lift, 0).multiplyScalar(.001);
      collet.position.copy(retainer.position);
    });
  }
  return angle => {
    pinion.rotation.z = -angle;
    oilGear.rotation.z = angle * 16 / 19;
    for (const update of moving) update(angle);
  };
}

// Separate iron liner, fins and inserts so the bore remains open when the
// piston lifts. The black strips bridge the fin edges on the real castings.
function castings(put, {boreMm}) {
  const bore = boreMm / 2, throat = circle(bore, seg(36, 18));
  const fin = (w, d, y, h, offset = 0) => {
    const outline = many(seg(40, 24), (_, a) => {
      const scale = Math.pow(Math.abs(cos(a)) ** 4 + Math.abs(sin(a)) ** 4, -.25);
      return [w * cos(a) * scale, d * sin(a) * scale - offset];
    });
    return extrude(outline, h, {holes: [throat], bevel: .4}).translate(crankX, y, 0);
  };
  put('liner', {steel: post(bore + 3, 149, [105,494,0], bore, .4, 40)});
  put('barrel-gasket', {rubber: fin(76, 80, 463, 1.5, 6)});
  put('barrel', {
    dark: [post(53, 102, [105,516,0], bore + 3), many(7, i => fin(76 + i, 73 + i, 473 + 12*i, 4, 5))],
    alloy: [fin(76, 79, 465, 7, 6), both.map(s => post(11, 101, [105+s*32,515,68], 8))],
  });
  put('head-gasket', {steel: fin(84, 82, 565, 3, 5)});
  put('head', {
    cast: [post(58, 74, [105,606,0], bore), both.map(s => disc(27, 60, [105+s*78,595,0], 17, 'x', 2))],
    alloy: [many(7, i => fin(96 + i*1.6, 86 + i, 569 + i*10, 4.8, 4)),
      fin(107, 92, 638, 7, 4), post(43, 8, [105,583,0])],
  });
  put('head-stud', {steel: both.flatMap(s => both.map(t => [
    post(4, 206, [105+s*54,544,39*t]), bolts([[105+s*54,649,39*t]], 8, 9, 'y')]))});
  put('fin-damper', {rubber: [
    both.map(s => [-1,0,1].map(k => pad(10,70,13,[105+49*k,603,s*85+4],2))),
    both.map(s => [-1,0,1].map(k => pad(10,78,13,[105+45*k,509,s*73+4],2))),
    [-1,0,1].map(k => pad(12,78,11,[180,509,k*39],2))]});
  for (const s of both) {
    const x = 105 + 48 * s;
    put(s > 0 ? 'exhaust-cover' : 'inlet-cover', {
      bright: [block(89, 13, 162, [x,653,3], 29, 4), block(83, 35, 154, [x,664,3], 32, 12),
        block(63, 8, 127, [x,681,3], 25, 3)],
    });
    const rim = k => many(28,(_,a) => {
      const scale = k * (Math.abs(cos(a))**4+Math.abs(sin(a))**4)**(-.25);
      return [x+44*cos(a)*scale,-3+80*sin(a)*scale];
    });
    put('rocker-gasket', {rubber: extrude(rim(1),2,{holes:[rim(.86)]}).translate(0,645,0)});
    put('rocker-screw', {steel: bolts(both.map(d => [x,687,3+42*d]), 7, 6, 'y')});
  }
  const casing = [[-6,212],[125,212],[179,232],[212,269],[225,316],[219,380],[198,411],[180,464],
    [30,464],[21,429],[-6,408]];
  put('engine', {cast: [slab(casing,-68,136,9), disc(104, 146, [105,335,0], 83, 'z', 4),
    block(151,54,142,[105,435,7],18,5), pad(108,52,38,[105,432,71],5)],
    alloy: many(5, i => pad(172 - 7*i,4,147,[105,405 + i*12,2],1.5))});
  put('tappet-cover', {bright: slab([[56,409],[155,409],[148,452],[61,452]],90,7,2),
    steel: bolts([[65,418,99],[145,418,99],[70,444,99],[140,444,99]],4,4)});
  const right = [[-153,268],[-123,239],[-19,232],[88,221],[157,237],[190,259],[211,295],
    [215,346],[197,386],[161,412],[91,430],[38,418],[-22,407],[-86,402],[-129,382],[-157,346]];
  const fasteners = [[-125,282],[-126,353],[-71,386],[-50,255],[12,252],[96,237],[167,262],
    [198,318],[181,371],[140,404],[76,412]];
  put('engine-cover', {bright: [slab(right,115,22,7),
    lathe([[1,127],[87,127],[87,140],[82,148],[70,155],[50,160],[15,163],[1,163]],{axis:'z',seg:44}).translate(105,335,0),
    disc(47,17,[-93,326,136],0,'z',7), disc(34,21,[-6,368,140],22,'z',3),
    disc(33,10,[-93,326,145],0,'z',4), both.map(s => pad(66,2,2,[-93,326+s*7,150]))],
    cast: [slab([[2,248],[102,236],[190,270],[195,368],[148,410],[38,410],[2,391]],68,49,4),
      disc(26, 41, [-6,368,99], 20, 'z', 1), post(19,19,[-51,401,116],14)]});
  put('engine-seal', {rubber: slab(right,113,2,0,[
    right.map(([x,y])=>[29+.78*(x-29),325+.68*(y-325)]),
    ...fasteners.map(([x,y])=>circle(3,8,x,y))])});
  put('cover-screw', {steel: bolts(fasteners.map(([x,y]) => [x,y,139]), 5.5, 6)});
  put('oil-window', {alloy: disc(17, 6, [-9,269,139], 13, 'z', 1), oil: disc(13, 2, [-9,269,138]),
    dark: both.map(s => pad(9,2,2,[-29,269+s*8,138]))});
  put('oil-cap', {dark: [post(13,19,[-51,403,116]), post(18,7,[-51,414,116],0,2),
    block(31,12,8,[-51,423,116],3,2)]});
  put('oil-plug', {steel: [post(8,26,[-77,204,-23]), bolts([[-77,193,-23]],12,8,'y')]});
  put('oil-washer', {bronze: post(13,2,[-77,198,-23],8)});
  put('secondary-drain', {steel: [post(6,24,[144,217,-20]), bolts([[144,205,-20]],10,9,'y')]});
  put('oil-strainer', {steel: [post(12,42,[7,227,31],10), many(7, i => post(13,1.5,[7,210+i*6,31],11))]});
  put('strainer-cover', {alloy: block(63,9,37,[7,203,31],17,2)});
  put('strainer-seal', {rubber: post(17,2,[7,208,31],14)});
  put('strainer-screw', {steel: bolts([[-17,196,31],[31,196,31]],5,5,'y')});
  put('oil-pump', {alloy: [disc(24, 21, [40,339,66], 5,'z',2), pad(56,36,15,[40,339,68])],
    steel: bolts([[16,325,78],[16,353,78],[64,325,78],[64,353,78]],4)});
  put('oil-filter', {paper: pleats(19,12,46,34,-6,368,102), steel: both.map(s => disc(19,2,[-6,368,102+s*23],7))});
  put('oil-filter-cover', {bright: [disc(32,7,[-6,368,153],0,'z',2),disc(25,6,[-6,368,157],0,'z',2)]});
  put('oil-filter-seal', {rubber: disc(25,2,[-6,368,149],23)});
  put('oil-filter-plate', {steel: disc(15,3,[-6,368,128],5)});
  put('oil-filter-screw', {steel: bolts(circle(27,3,-6,368).map(([x,y]) => [x,y,158]))});
  put('oil-filter-spring', {steel: helix(8,18,5,1).rotateX(PI/2).translate(-6,368,130)});
  put('breather', {rubber: line(7,[[-77,394,108],[-81,452,91],[-164,488,70],[-284,506,77],[-327,534,77]])});
  put('oil-temp', {bronze: [disc(6,21,[-4,574,-26],0,'x'), bolts([[-14,574,-26]],9,8,'x')],
    dark: pad(18,15,14,[-26,574,-26])});
}

function ignition(put) {
  for (const s of both) {
    const suffix = s > 0 ? '-right' : '';
    const r = s > 0 ? 5 : 7;
    const angle = s * .91;
    const at = [105,577,s*28];
    const plug = put('spark-plug' + suffix, {
      bright: [post(r,23,[0,12,0]), bolts([[0,28,0]],r+4,10,'y'),post(3,9,[0,63,0]),
        many(8, i => post(r+.6,1,[0,4+2*i,0],r-.5,0,12))],
      porcelain: [post(6,27,[0,46,0]),many(5,i => post(7,2,[0,43+i*3.5,0],0,.5,14))],
      steel: [post(1.6,5,[0,0,0]),line(1.2,[[r-1,3,0],[r-1,-4,0],[0,-4,0]],5)]},at);
    plug.rotation.x = angle;
    const cap = put('plug-cap' + suffix, {rubber: [post(11,49,[0,70,0],7,2),
      line(9, [[0,84,0],[0,99,0],[-21,102,0],[-34,102,0]],12)]},at);
    cap.rotation.x = angle;
    put('ht-lead',{rubber: line(4,[[73,640,s*108],[39,662,s*115],[7,671,s*96],[-20,688,s*47]])});
  }
  put('coil', {dark: [disc(22,78,[-20,686,0],0,'z',3), both.map(s => disc(9,17,[-20,686,s*41]))],
    steel: pad(55,5,79,[-20,704,0])});
  put('alternator', {bronze: many(12, (_,a) => pad(13,19,19,null,2).rotateZ(a).translate(38*cos(a),38*sin(a),0)),
    steel: disc(32,18,[0,0,0],14)}, [105,335,128]);
  const rotor = put('rotor', {steel: [disc(54,26,[0,0,0],49,'z',2), disc(51,4,[0,0,-12],12)],
    bright: many(24, (i,a) => pad(3,i ? 5 : 12,8,null,.4).rotateZ(a).translate(55*cos(a),55*sin(a),0))}, [105,335,126]);
  put('crank-sensor', {dark: pad(20,15,13,[163,360,126],3),bronze: disc(4,10,[154,360,126],0,'x')});
  put('starter', {cast: [disc(37,128,[-19,437,-5],0,'z',5),both.map(s => disc(39,9,[-19,437,s*52-5],0,'z',3))],
    bright: disc(38,76,[-19,437,-5]), steel: [disc(10,43,[-19,437,-85]),bolts([[-42,437,62],[4,437,62]])]});
  put('starter-gear', {steel: [gear(24,20,9).translate(-19,437,-92), gear(35,30,10).translate(21,394,-92),
    gear(22,19,9).translate(21,394,-82)]});
  put('starter-clutch', {steel: [gear(77,66,9,37).translate(105,335,-82),disc(38,11,[105,335,-82],13)]});
  return angle => { rotor.rotation.z = -angle; };
}

function pleats(r, inner, depth, n, x, y, z) {
  const edge = many(2*n, (i,a) => [(i%2 ? r : inner+2)*cos(a), (i%2 ? r : inner+2)*sin(a)]);
  return slab(edge, -depth/2, depth, 0, [circle(inner,24)]).translate(x,y,z);
}

// Keep the geometry in metres. Pose routines animate each part in its own
// local coordinates, leaving the registry's outer rig free for separation.
export function buildEngine(spec, add) {
  const metal = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
  const lib = {
    steel: metal(0x80858b, .33, .72), bright: metal(0xdde0e4, .18, .8),
    alloy: metal(0xc1c5ca, .32, .63), cast: metal(0x94989c, .48, .52),
    dark: metal(0x22272b, .31, .46), rubber: metal(0x141619, .74),
    bronze: metal(0xd18a45, .34, .65), oil: metal(0x643417, .15),
    paper: metal(0xe6b662, .8), porcelain: metal(0xe7e3df, .3),
    paint: new THREE.MeshPhysicalMaterial({color: spec.color, metalness: .21, roughness: .25, clearcoat: .8}),
    gold: metal(0xe2b261, .32, .47),
  };
  function put(id, pieces, at) {
    const group = part(lib, pieces);
    for (const mesh of group.children) mesh.geometry.scale(.001, .001, .001);
    if (at) group.position.set(...at).multiplyScalar(.001);
    add('c5-' + id, group);
    return group;
  }
  const crank = crankTrain(put, spec.engineMotion);
  const valves = valveTrain(put);
  castings(put, spec.engineMotion);
  const magneto = ignition(put);
  induction(put);
  exhaust(put);
  const gearboxPose = gearbox(put);
  const clutchPose = clutch(put);
  const {drivePose, finalRatio} = drives(put, spec);
  function pose(angle, wheels = 0, steer = 0, dy = 0, rearDy = dy) {
    crank(angle);
    valves(angle);
    magneto(angle);
    // Handbook ratios are rounded. Use full teeth here to keep the chains
    // registered with the gears over many revolutions of the engine.
    const input = angle * 26 / 56;
    clutchPose(input);
    gearboxPose(input, wheels * finalRatio);
    drivePose(angle, wheels, rearDy);
  }
  pose(0);
  return pose;
}

// Intake runs under the backbone. A folded paper cartridge sits behind
// the lockable, triangular door on the rider's right.
function induction(put) {
  const outline = [[-296,614],[-305,630],[-321,637],[-347,634],[-488,587],[-505,576],
    [-512,559],[-508,541],[-490,525],[-367,440],[-343,432],[-318,439],[-305,455],[-300,479]];
  const inset = (k) => outline.map(([x,y]) => [-378 + (x+378)*k, 546+(y-546)*k]);
  put('air-box', {dark: [slab(outline,40,7,2),slab(outline,47,85,1,[inset(.95)])], steel: disc(4,93,[-378,546,91])});
  put('air-lid', {paint: [slab(outline,137,22,10),slab(inset(.95),157,8,3.6)],
    gold: [line(1.35,inset(.923).map(([x,y]) => [x,y,165]),52,8,true),
      slab([[-447,562],[-368,562],[-356,557],[-351,544],[-358,531],[-369,527],[-384,531],[-389,544],[-436,550]],165,2,.6)],
    bright: [disc(14,2,[-370,545,168],11,'z',.6),pad(51,2,2,[-413,557,167])],
    dark: pad(47,1.5,1,[-413,553,167])});
  put('air-lock', {bright: disc(14,12,[-324,598,162],0,'z',2), dark: [disc(10,2,[-324,598,168],8),pad(2,11,2,[-324,598,169])]});
  put('air-filter', {paper: pleats(60,38,71,59,-378,546,88),
    rubber: both.map(s=>disc(62,6,[-378,546,88+s*36],36,'z',1))});
  put('air-retainer', {steel: [disc(54,3,[-378,546,128],4),disc(38,3,[-378,546,130],32)],
    cast: many(5,(_,a)=>pad(31,5,3,null,1).translate(25,0,0).rotateZ(a).translate(-378,546,130))});
  put('air-nut', {bright: bolts([[-378,546,135]],7,7)});
  put('intake-hose', {rubber: [line(25,[[-377,546,46],[-351,546,20],[-259,563,0],[-172,581,0],[-118,595,0]],26,18),
    many(6,i=>disc(29,5,[-169+i*8,583+i*2,0],22,'x',1))],
    steel: disc(30,9,[-120,594,0],26,'x')});
  put('throttle', {cast: [disc(24,71,[-82,595,0],17,'x',2),disc(31,9,[-110,595,0],17,'x',2),
    disc(30,9,[-50,595,0],17,'x',2),both.map(s=>disc(11,15,[-83,595,25*s],4))]});
  put('throttle-disc', {bronze: disc(17,2,[0,0,0],0,'x').rotateZ(.25), steel: disc(3,71,[0,0,0])},[-83,595,0]);
  put('throttle-pulley', {steel:[disc(21,8,[-83,595,36],3,'z',1),disc(23,2,[-83,595,41],3),bolts([[-83,595,45]])],
    bronze: helix(13,9,4,.9).rotateX(-PI/2).translate(-83,595,31)});
  put('tps', {dark: [disc(17,14,[-83,595,-36]),pad(17,24,16,[-83,612,-36],2)],
    steel: bolts([[-95,595,-44],[-71,595,-44]],3,4)});
  put('map', {dark: [pad(23,23,32,[-66,621,12],3), pad(15,14,16,[-66,625,32])],
    bronze: post(5,12,[-66,612,0])});
  put('inlet-manifold', {rubber: disc(24,50,[-23,595,0],17,'x',2),
    alloy: disc(33,8,[-5,595,0],17,'x',2), steel: disc(26,10,[-33,595,0],24,'x')});

  put('fuel-pump', {steel: [post(20,68,[-46,742,-58]),post(38,7,[-46,707,-58],0,2),
    bolts(many(6,(_,a)=>[-46+31*cos(a),701,-58+31*sin(a)]),4,5,'y')],
    dark: [post(11,15,[-46,697,-58]),pad(24,13,12,[-24,698,-58])]});
  put('fuel-filter', {paper: block(66,17,32,[-31,776,-58],11,5),
    dark: many(5,i=>pad(3,18,31,[-53+i*11,776,-58]))});
  put('fuel-hose', {rubber: line(6,[[-46,699,-58],[-92,680,-61],[-103,651,-58],[-73,643,-55],[-39,649,0]]),
    steel: post(8,9,[-46,692,-58])});
  const nozzle = g => g.rotateZ(.42).translate(-19,605,0);
  put('injector', {steel: [nozzle(post(5,25,[0,8,0])),nozzle(post(8,16,[0,45,0]))],
    dark:[nozzle(post(11,25,[0,28,0])),nozzle(pad(14,16,19,[0,29,12],2))]});
  put('injector-seal', {rubber: nozzle(post(8,4,[0,14,0],4))});
}

function exhaust(put) {
  // The header first clears the down tube, then sweeps back below the
  // right crankcase cover. The silencer has a rolled end and recessed outlet.
  const header = [[202,595,0],[237,595,5],[283,574,47],[293,509,98],
    [251,348,114],[218,245,121],[177,205,126],[75,192,131],[-236,194,167]];
  put('exhaust',{bright: line(21,header,65,22)});
  put('exhaust-gasket',{bronze:disc(23,4,[211,595,0],17,'x')});
  put('exhaust-flange',{alloy:[disc(31,11,[219,595,0],21,'x',1),
    both.map(s=>disc(10,11,[219,595,s*32],4,'x',1))]});
  put('exhaust-stud',{steel:both.map(s=>[disc(4,35,[212,595,s*32],0,'x'),bolts([[228,595,s*32]],7,7,'x')])});
  const silent = g => g.rotateY(.055).rotateZ(-.045).translate(-217,194,165);
  put('silencer',{bright: silent(lathe([[17,-580],[17,-750],[22,-750],[23,-675],
    [39,-675],[46,-671],[50,-662],[51,-647],[51,-94],[46,-71],[29,-32],[25,-24],
    [25,-1],[21,-1],[21,-53]],{axis:'x',seg:46})),
    dark:silent(disc(18,2,[-722,0,0],0,'x'))});
  put('silencer-clamp',{steel:[silent(disc(29,18,[-14,0,0],24,'x',2)),pad(15,12,19,[-232,164,166],2)],
    bright:bolts([[-232,163,178]],5)});
  put('heat-shield',{bright:[silent(lathe([[25,-32],[28,-32],[28,88],[26,95],[24,95],[24,-32]],
    {axis:'x',arc:PI*.77,seg:25}).rotateX(.39)),
    silent(disc(52,22,[-646,0,0],50,'x',1))], steel:bolts([[-158,193,189]])});
  put('silencer-bracket',{steel:[line(11,[[-373,228,173],[-388,262,158],[-358,336,152]],8),
    disc(15,18,[-358,336,152],7)],bright:bolts([[-358,336,164]],8,9)});
}

// The direct top gear locks the mainshaft to the output sleeve. In the other
// ratios the layshaft returns torque through its 16/28 pair. A free gear still
// turns with its meshing neighbour even when its dog is disengaged.
function gearbox(put) {
  const caseEdge = [[-174,279],[-154,241],[-126,216],[-108,199],[-36,199],[7,218],
    [11,407],[-38,425],[-109,411],[-148,379],[-174,347]];
  put('gearbox', {cast: [slab(caseEdge,-68,136,9),block(113,30,116,[-68,214,0],12,4),
    many(5,i => pad(102,4,129,[-73,212+6*i,0]))], alloy: bolts([[-147,366,68],[-121,244,68],[-33,242,68]])});
  const main = put('mainshaft', {steel:disc(10,207,[0,0,0],4), alloy:many(12,(_,a) =>
    pad(3,3,35).rotateZ(a).translate(10*cos(a),10*sin(a),-78))}, [mainX,crankY,-42]);
  const lay = put('layshaft', {steel:disc(10,127,[0,0,0],3)}, [mainX,crankY-66,0]);
  const sleeve = put('sleeve-gear', {alloy: gear(42,28,15,17,2.5),
    steel:[disc(18,68,[0,0,26],11),disc(23,8,[0,0,13],18)]}, [mainX,crankY,42]);
  const high = put('high-gear', {steel:gear(24,16,15,10,2.5)}, [mainX,crankY-66,42]);
  const pairs = [['first',16,28],['third',23,20],['fourth',26,18],['second',20,23]].map(([name,ms,ls],i) => {
    const halfModule = 66 / (ms + ls);
    const wheel = (teeth) => [gear(teeth*halfModule,teeth,13,10,2.5),disc(17,18,[0,0,0],10),
      many(4,(_,a) => pad(5,7,4).rotateZ(a).translate(19*cos(a),19*sin(a),7.5))];
    const pair = put(name+'-gear', {steel:wheel(ms),alloy:wheel(ls)}, [mainX,crankY,-42+i*21]);
    const [upper, lower] = pair.children;
    lower.position.y = -.066;
    return {upper,lower,ms,ls};
  });
  put('selector-shaft', {steel: disc(6,110,[-45,339,0])});
  put('selector', {alloy: [-32,11,32].map(z => [
    disc(11,10,[-45,339,z],6),
    line(5,[[-45,339,z],[-68,337,z],[-78,322,z],[-92,314,z],[-108,319,z]],10),
    line(5,[[-68,337,z],[-77,349,z],[-92,356,z],[-108,350,z]],9),
    post(4,34,[-45,361,z])])});
  put('cam-plate', {steel: [disc(41,6,[-55,381,0],8,'y'),post(8,26,[-55,384,0])],
    bronze:many(4,(_,a)=>post(5,12,[-55+32*cos(a),387,32*sin(a)]))});
  put('shift-shaft', {steel:[disc(8,231,[-15,258,-62]),disc(13,66,[-15,258,-115],8)],
    bronze:helix(12,16,5,1.5).rotateX(PI/2).translate(-15,258,25)});
  put('gear-lever', {bright:[disc(14,16,[-15,258,-181],8),
    line(8,[[-15,258,-181],[14,242,-186],[83,226,-196],[128,229,-196]],13),
    disc(6,78,[128,229,-220])],steel:bolts([[-15,258,-190]],7,6)});
  put('gear-rubber', {rubber:[disc(12,57,[128,229,-231],6,'z',3),
    many(9,i=>disc(13,3,[128,229,-254+6*i],10))]});
  put('kick-shaft', {steel: [disc(10,128,[-151,309,118],3),disc(17,20,[-151,309,143],10)]});
  put('kick-gear', {steel:gear(28,20,13,10).translate(-151,309,60)});
  put('kick-spring', {steel:helix(17,20,5,2).rotateX(PI/2).translate(-151,309,72)});
  put('kickstart', {bright: [disc(16,22,[-151,309,183],10,'z',2),
    line(11,[[-151,309,183],[-159,348,187],[-170,431,194],[-174,478,198],[-183,496,202]],14),
    disc(11,26,[-183,496,204]),line(7,[[-183,496,214],[-201,502,213],[-257,520,207]],8)],
    steel:bolts([[-151,309,194]],8,9)});
  put('kick-rubber', {rubber:[disc(13,60,[0,0,0],5,'x',3),many(9,i=>disc(14,3,[-24+6*i,0,0],9,'x'))]
    .flat().map(g => g.rotateZ(-.31).translate(-230,511,210))});
  return (input, output) => {
    main.rotation.z = -input;
    sleeve.rotation.z = -output;
    lay.rotation.z = output * 28/16;
    high.rotation.z = lay.rotation.z + PI/16;
    for (const {upper,lower,ms,ls} of pairs) {
      const angle = ms > ls ? lay.rotation.z * ls/ms : input;
      upper.rotation.z = -angle - PI/2;
      lower.rotation.z = angle * ms/ls + PI/2 + PI/ls;
    }
  };
}

function clutch(put) {
  const shape = [[-190,330],[-186,366],[-160,405],[-118,432],[-73,437],[123,412],
    [168,393],[190,358],[192,320],[175,283],[139,261],[-90,232],[-138,243],[-177,281]];
  const studs = [[-175,325],[-166,371],[-122,416],[-65,424],[19,410],[116,401],
    [167,368],[177,319],[137,274],[27,263],[-70,248],[-133,257]];
  put('primary-seal', {rubber:slab(shape,-72,3,0,[
    shape.map(([x,y])=>[.84*x,335+.78*(y-335)]),...studs.map(([x,y])=>circle(3,8,x,y))])});
  put('primary-cover', {bright:[slab(shape,-143,71,16),
    disc(88,33,[-95,335,-144],0,'z',15,40),disc(63,17,[105,335,-142],0,'z',8,36),
    disc(24,6,[105,335,-152],0,'z',2),pad(27,4,4,[105,335,-155])],
    steel:bolts(studs.map(([x,y])=>[x,y,-145]),5,7)});
  put('clutch-arm', {steel:[post(9,39,[-122,436,-115]),
    line(6,[[-122,451,-115],[-124,451,-98],[-98,453,-65]],7),
    post(9,11,[-98,453,-65],4)]});
  put('chain-tensioner', {dark:line(6,[[-21,255,-103],[21,265,-103],[67,275,-103]],12),
    steel: [post(10,35,[21,244,-103]),pad(64,10,24,[21,224,-103],3),bolts([[-3,224,-117],[45,224,-117]])]});
  const basket = put('clutch', {steel:both.map(s=>gear(85,56,5,72,2.5).translate(0,0,s*4)),
    alloy:[disc(74,9,[0,0,8],16,'z',2),many(12,(_,a) =>
      pad(9,16,40,null,2).rotateZ(a).translate(68*cos(a),68*sin(a),-12))]}, [mainX,crankY,-103]);
  const hub = put('clutch-hub', {cast:[disc(43,26,[0,0,0],10,'z',2),
    many(12,(_,a) => pad(6,5,24).rotateZ(a).translate(44*cos(a),44*sin(a),0))]}, [mainX,crankY,-115]);
  const friction = put('friction-plate', {bronze:many(7,i=>[
    disc(64,2,[0,0,-3.7*i],46,'z',0,32),
    many(12,(_,a)=>pad(6,11,2,null,.5).rotateZ(a+.262).translate(66*cos(a+.262),66*sin(a+.262),-3.7*i))])}, [mainX,crankY,-104]);
  const steel = put('steel-plate', {steel:many(6,i=>disc(63,1.5,[0,0,-3.7*i],43,'z',0,32))}, [mainX,crankY,-106]);
  const pressure = put('pressure-plate', {alloy:[disc(64,6,[0,0,0],11,'z',1),
    disc(14,7,[0,0,-6],9)], bronze:disc(10,9,[0,0,-6],4)}, [mainX,crankY,-131]);
  const springs = put('clutch-spring', {steel:many(6,(_,a) => [
    helix(8,15,5,1.35).rotateX(PI/2).translate(33*cos(a),33*sin(a),-16),
    disc(10,2,[33*cos(a),33*sin(a),-17],4)]),
    bright:bolts(circle(33,6).map(([x,y])=>[x,y,-20]),6,5)}, [mainX,crankY,-134]);
  return angle => {
    for (const item of [basket,hub,friction,steel,pressure,springs]) item.rotation.z = -angle;
  };
}

// Both runs share the closed pitch-line solver. Keep the links as real
// triangles for picking and the workshop's offline separation sweep. Batch
// them by material and rotate each plate from one pin to the next.
function chain(put, id, start, end, pitch, count, z, duplex) {
  const width = duplex ? 15 : 12;
  const pin = disc(pitch*.19,width+6,[0,0,0],0,'z',0,8);
  const edge = [[-.3,-.12],[-.12,-.3],[1.12,-.3],[1.3,-.12],[1.3,.12],
    [1.12,.3],[-.12,.3],[-.3,.12]].map(([x,y]) => [pitch*x,pitch*y]);
  const plate = both.map(s => merge((duplex ? [-1,0,1] : both).map(side =>
    slab(edge,side*(width/2+(s+1)*.8)-.75,1.5))));
  const links = put(id, {steel:many(count,i => plate[i%2]),bright:Array(count).fill(pin)},[0,0,z]);
  const batches = links.children.map(mesh => {
    const {position, normal} = mesh.geometry.attributes;
    position.setUsage(THREE.DynamicDrawUsage);
    normal.setUsage(THREE.DynamicDrawUsage);
    const n = position.array.length / count;
    return {position, normal, n, xyz:position.array.slice(0,n), normals:normal.array.slice(0,n)};
  });
  let path, previous;
  let at = {}, next = {};
  return (travel, dx = 0, dy = 0) => {
    if (previous === travel && path?.dx === dx && path?.dy === dy) return;
    previous = travel;
    if (!path || dx !== path.dx || dy !== path.dy) {
      path = loopPath([start,{...end,x:end.x+dx,y:end.y+dy}]);
      path.dx = dx;
      path.dy = dy;
    }
    const step = path.length / count;
    // Start on the first tooth gap past the tangent.
    const phase = path.segs[0].a0*start.r/pitch % 1 - .5;
    loopAt(path,(travel+phase)*step,at);
    for (let i = 0; i < count; i++) {
      loopAt(path,(i+1+travel+phase)*step,next);
      const angle = Math.atan2(next.y-at.y,next.x-at.x);
      const c = cos(angle), s = sin(angle), x = at.x*.001, y = at.y*.001;
      for (const {position, normal, n, xyz, normals} of batches) {
        const p = position.array, q = normal.array;
        for (let j = 0, k = i*n; j < n; j+=3, k+=3) {
          p[k] = x+c*xyz[j]-s*xyz[j+1];
          p[k+1] = y+s*xyz[j]+c*xyz[j+1];
          q[k] = c*normals[j]-s*normals[j+1];
          q[k+1] = s*normals[j]+c*normals[j+1];
        }
      }
      const previousPin = at;
      at = next;
      next = previousPin;
    }
    for (const {position,normal} of batches) position.needsUpdate = normal.needsUpdate = true;
    for (const mesh of links.children) {
      mesh.geometry.boundingSphere = null;
      mesh.geometry.boundingBox = null;
    }
  };
}

function drives(put, spec) {
  // 3/8-inch duplex and 5/8-inch final chain, Royal Enfield 597451 §02-6.
  // The Indian 500 carries the 18-tooth sprocket from its own handbook.
  const {frontTeeth,links,finalDrive} = spec.transmission;
  const rearTeeth = Math.round(frontTeeth * finalDrive);
  const sprocket = (x,y,teeth,pitch) => ({x,y,r:teeth*pitch/tau,dir:1});
  const primaryPitch = 25.4*3/8, finalPitch = 25.4*5/8;
  const primary = sprocket(crankX,crankY,26,primaryPitch);
  const basket = sprocket(mainX,crankY,56,primaryPitch);
  const duplex = chain(put,'primary-chain',primary,basket,primaryPitch,
    linkCount(loopPath([primary,basket]).length,primaryPitch),-103,true);
  const duplexGear = put('primary-sprocket', {steel:both.map(s=>gear(primary.r,26,5,13,2.5).translate(0,0,s*4)),
    bright:bolts([[0,0,-12]],18,10)}, [crankX,crankY,-103]);
  const front = sprocket(mainX,crankY,frontTeeth,finalPitch);
  const rear = sprocket(-spec.wheelbase*500,spec.radius*1000,rearTeeth,finalPitch);
  const z = 98;
  const final = chain(put,'chain',front,rear,finalPitch,links,z,false);
  const output = put('sprocket',{steel:gear(front.r,frontTeeth,9,17,4)},[front.x,front.y,z]);
  const nut = put('sprocket-nut',{bright:bolts([[0,0,0]],21,10)},[front.x,front.y,z+10]);
  const driven = put('rear-sprocket',{steel:[gear(rear.r,rearTeeth,9,76,4),
    disc(85,18,[0,0,-19],76,'z',1,44),disc(85,14,[0,0,-8],76,'z',1,44)],
    alloy:bolts(circle(81,8).map(([x,y])=>[x,y,5]),4,4)},[rear.x,rear.y,z]);
  const guard = put('chain-guard',{dark:[
    slab([[-70,57],[-61,77],[-482,117],[-558,112],[-571,94],[-548,86]],12,3),
    line(6,[[-64,72,4],[-363,102,4],[-505,114,4],[-560,105,4]]),
    [-149,-432].map((x,i)=>pad(18,73+24*i,5,[x,48+12*i,15],2))],
    steel:bolts([[-149,17,20],[-432,15,20]])},[front.x,front.y,z]);
  const px = -190, py = 345;
  const arm = Math.hypot(rear.x-px,rear.y-py);
  const finalRatio = rearTeeth / frontTeeth;
  function drivePose(angle,wheels,rise) {
    duplexGear.rotation.z = -angle;
    duplex(26*angle/tau);
    // Project the axle onto the same swingarm arc as the rear wheel.
    const dy = rise*1000;
    const x = px-Math.sqrt(arm*arm-(rear.y+dy-py)**2);
    driven.position.set(x,rear.y+dy,z).multiplyScalar(.001);
    driven.rotation.z = -wheels;
    nut.rotation.z = output.rotation.z = -wheels*finalRatio;
    final(wheels*rearTeeth/tau,x-rear.x,dy);
    guard.rotation.z = Math.atan2(front.y-rear.y-dy, front.x-x)-Math.atan2(front.y-rear.y,front.x-rear.x);
  }
  return {drivePose, finalRatio};
}
