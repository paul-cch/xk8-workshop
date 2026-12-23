// Classic 500, left-hand electrical compartment and harness. Locations follow the
// owner's illustrations (pp. 13, 32 and 34). Panel profiles and cable paths are estimates.
import * as THREE from 'three';
import {box, cylinder, merge, tube} from '../car/kit.js';

export function buildElectrics(spec, add) {
  const finish = (color, metalness = .12, roughness = .46) => new THREE.MeshStandardMaterial({color, metalness, roughness});
  const enamel = finish(spec.color, .22, .24), steel = finish(0xd8dedc, .7, .23), gold = finish(0xe3b66a, .48, .28);
  const rubber = finish(0x141419), polymer = finish(0x33363a), red = finish(0xb82020), blue = finish(0x2551a5);
  const part = (id, ...layers) => {
    const group = new THREE.Group();
    for (const [material, ...geometry] of layers) group.add(new THREE.Mesh(merge(geometry), material));
    add('c5-' + id, group);
  };
  const block = (x, y, z, w, h, d, bevel) => box(w, h, d, {at: [x, y, z], bevel});
  const round = (x, y, z, r, h, axis = 'z') => cylinder(r, h, {at: [x, y, z], axis, chamfer: .001});
  const wire = (r, ...points) => tube(points, r, {radial: 6, seg: points.length * 5});
  const row = (n, fn) => Array.from({length: n}, (_, i) => fn(i));
  function lock(id, x, y, z) {
    part(id, [steel, round(x, y, z, .016, .009), round(x, y, z - .004, .011, .005)],
      [rubber, block(x, y, z - .007, .0024, .012, .001)]);
  }
  part('battery-tray', [polymer, block(-.18, .48, -.092, .17, .008, .11),
    block(-.18, .56, -.041, .167, .16, .006), block(-.18, .49, -.144, .169, .016, .006)]);
  part('battery', [rubber, block(-.18, .55, -.094, .148, .132, .089, .004)],
    [polymer, block(-.18, .617, -.094, .151, .014, .092),
      row(6, i => block(-.236 + .0224 * i, .551, -.139, .004, .104, .003))]);
  part('battery-strap', [rubber, block(-.18, .565, -.144, .034, .17, .006), block(-.18, .649, -.099, .034, .006, .09)],
    [steel, block(-.18, .499, -.148, .041, .008, .005)]);
  part('battery-cover', [enamel, block(-.18, .569, -.156, .169, .184, .014, .006),
    [-.262, -.098].map(x => block(x, .568, -.121, .006, .176, .066))],
    [gold, [.5,.641].map(y => block(-.18, y, -.1635, .146, .0014, .001))]);
  lock('battery-lock', -.18, .513, -.164);
  for (const [id, x, color] of [['positive', -.123, red], ['negative', -.237, polymer]]) {
    part(id, [color, block(x, .629, -.12, .027, .015, .029)],
      [steel, round(x, .639, -.12, .008, .008, 'y'), round(x, .644, -.12, .005, .005, 'y')]);
  }
  part('earth', [rubber, wire(.005, [-.237,.637,-.12], [-.257,.64,-.092], [-.261,.566,-.04], [-.215,.48,-.042])],
    [steel, round(-.215,.48,-.042,.01,.006)]);
  part('starter-lead', [red, wire(.005, [-.123,.638,-.12], [-.087,.65,-.092], [-.083,.546,-.07])],
    [rubber, wire(.005, [-.07,.55,-.07], [-.049,.522,-.061], [-.02,.495,-.048], [-.019,.475,-.048])],
    [steel, round(-.019,.478,-.048,.007,.013,'y')]);

  // Rolled triangular steel toolbox. The separate door faces left, towards negative z.
  const profile = new THREE.Shape();
  profile.moveTo(-.288,.596);
  profile.bezierCurveTo(-.288,.63,-.311,.649,-.349,.632);
  profile.lineTo(-.49,.578);
  profile.bezierCurveTo(-.525,.563,-.526,.532,-.495,.509);
  profile.lineTo(-.365,.425);
  profile.bezierCurveTo(-.328,.402,-.298,.418,-.294,.461);
  profile.lineTo(-.288,.596);
  const panel = (depth, z, edge) => new THREE.ExtrudeGeometry(profile, {
    depth, bevelThickness: edge, bevelSize: edge, bevelSegments: 4, curveSegments: 10,
  }).translate(0, 0, z);
  const rim = profile.getPoints(12).slice(0, -1);
  const wall = new THREE.Shape(rim);
  const centre = new THREE.Vector2(-.396, .53);
  wall.holes.push(new THREE.Path(rim.map(point => point.clone().lerp(centre, .035)).reverse()));
  part('tool-box', [rubber, panel(.004,-.063,.003), tube(rim.map(({x,y}) => [x,y,-.133]), .005, {closed: true, seg: 90})],
    [polymer, new THREE.ExtrudeGeometry(wall, {depth: .075, bevelEnabled: false}).translate(0,0,-.135)]);
  part('tool-lid', [enamel, panel(.009,-.152,.012)],
    [gold, tube(profile.getPoints(10).slice(0,-1).map(({x,y}) => [x,y,-.164]), .0015, {closed: true, seg: 84}),
      block(-.4,.548,-.165,.105,.005,.003), block(-.395,.535,-.165,.074,.002,.003)] );
  lock('tool-lock', -.322,.595,-.164);
  part('tool-kit', [rubber, round(-.359,.47,-.115,.026,.09,'x')],
    [polymer, [-.387,-.329].map(x => round(x,.47,-.115,.028,.01,'x'))]);
  part('ecu', [polymer, block(-.4,.542,-.09,.115,.066,.046,.005)],
    [rubber, row(7, i => block(-.44+i*.013,.542,-.114,.005,.049,.007))]);
  part('ecu-plug', [rubber, block(-.464,.544,-.09,.027,.046,.038)],
    [steel, row(6, i => block(-.473,.528+i*.006,-.09,.019,.002,.002))]);
  part('fuse-box', [polymer, block(-.352,.598,-.101,.102,.034,.047)],
    [rubber, row(7, i => block(-.4+i*.016,.598,-.129,.003,.034,.014))]);
  for (const [i,id] of ['fuse','efi-fuse','headlight-fuse','light-fuse','spare-fuse','spare-fuse'].entries()) {
    const x = -.312 - i*.016;
    part(id, [i % 4 ? red : blue, block(x,.598,-.135,.013,.023,.018)],
      [steel, [1,-1].map(s => block(x,.598+.006*s,-.119,.005,.004,.019))]);
  }
  part('tail-fuse', [steel, [-.344,-.319].map(x => round(x,.557,-.133,.005,.006,'x'))],
    [finish(0x9fc3c8), round(-.331,.557,-.133,.004,.02,'x')]);
  part('loom', [rubber,
    wire(.009, [-.45,.54,-.09],[-.32,.63,-.05],[-.15,.686,0],[.18,.745,-.025],[.349,.858,-.037],[.41,.926,0]),
    wire(.005, [-.31,.63,-.048],[-.415,.68,-.04],[-.722,.706,-.082],[-.94,.602,-.062]),
    wire(.005, [-.14,.694,0],[-.098,.46,.032],[.063,.367,.092]),
    wire(.004, [-.145,.69,0],[-.28,.516,0],[-.162,.287,-.096])]);
  part('regulator', [steel, block(-.259,.641,.023,.084,.048,.041),
    row(9,i => block(-.295+.009*i,.644,.05,.003,.054,.03))]);
  part('relay', [rubber, block(-.21,.596,.012,.034,.039,.031)], [polymer, block(-.21,.573,.012,.036,.016,.032)]);
  part('starter-relay', [rubber, round(-.08,.524,-.071,.023,.046,'y')],
    [steel, [-.09,-.07].map(x => round(x,.55,-.07,.006,.012,'y'))]);
  part('rollover', [polymer, block(-.27,.69,0,.051,.04,.027)],
    [steel, [-.302,-.238].map(x => round(x,.687,0,.008,.016))]);
  part('side-switch', [rubber, round(-.162,.286,-.095,.018,.015)], [steel, round(-.162,.286,-.103,.006,.008)]);
  part('brake-switch', [rubber, round(-.162,.31,.114,.009,.041,'y')],
    [steel, round(-.162,.275,.114,.002,.047,'y')]);
}
