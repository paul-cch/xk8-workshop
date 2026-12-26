import {timingLabels, timingFamilies, timingExclusive} from './timing-detail.js';
import {transmissionLabels, transmissionFamilies, transmissionExclusive} from './transmission-detail.js';
import {fuelLabels, fuelFamilies, fuelExclusive} from './fuel-detail.js';
import {thermalLabels, thermalFamilies} from './thermal-detail.js';
import {electricalLabels, electricalFamilies} from './electrical-detail.js';
import {axleNames} from './axles.js';
import {engineFamilies, engineLabels} from './engine-labels.js';
import {bodyFamilies, bodyLabels} from './body-detail.js';
import {cabinFamilies, cabinLabels} from './cabin-detail.js';
import {N, isFrench, t, fold} from '../i18n.js';
import {carKey, garageIds, garagePath} from './routes.js';

// Keep the printed catalogue format, allow typing a reference without its separators.
export const partQuery = (s) => fold(s).replace(/[.\s-]/g, '');
export {carKey, checkKey} from './routes.js';
export const words = (pair) => Array.isArray(pair) ? pair[isFrench() ? 1 : 0] : pair;

const names = {
  ...electricalLabels, ...thermalLabels, ...fuelLabels, ...transmissionLabels, ...timingLabels,
  ...engineLabels, ...bodyLabels, ...cabinLabels,
  engine: N('Engine'), intake: N('Air intake'), cooling: N('Cooling system'), belt: N('Auxiliary belt'),
  gearbox: N('Gearbox'), shaft: N('Drive shafts'), exhaust: N('Exhaust'), fuel: N('Fuel tank'),
  wheels: N('Wheels'), steering: N('Steering'),
  battery: N('Battery'), lamps: N('Lights'), interior: N('Interior'), floor: N('Floorpan'),
  body: N('Body'), doors: N('Doors'), bonnet: N('Bonnet'), boot: N('Tailgate'), grille: N('Grille'), glass: N('Windows'),
  'crankshaft': N('Crankshaft'),
  'piston': N('Pistons'),
  'connecting-rod': N('Connecting rods'),
  'camshaft': N('Camshafts'),
  'valve': N('Inlet and exhaust valves'),
  'head': N('Cylinder heads'),
  'valve-cover': N('Cam covers'),
  'coil': N('Ignition coils'),
  'ignition-wiring': N('Ignition wiring'),
  'spark-plug': N('Spark plugs'),
  'engine-mount': N('Engine mounts'),
  'sump': N('Oil sump'),
  'oil-filter': N('Oil filter'),
  'oil-housing': N('Oil filter housing'),
  'oil-cap': N('Oil filler cap'),
  'oil-plug': N('Oil drain plug'),
  'dipstick': N('Engine oil dipstick'),
  'oil-pump': N('Oil pump'),
  'air-box': N('Air filter housing'),
  'air-lid': N('Air filter cover'),
  'air-filter': N('Engine air filter'),
  'intake-hose': N('Intake hose'),
  'throttle': N('Throttle body'),
  'fuel-rail': N('Fuel rail'),
  'injector': N('Fuel injectors'),
  'fuel-filter': N('Fuel filter'),
  'fuel-pump': N('Fuel pump'),
  'filler-neck': N('Fuel filler neck'),
  'radiator': N('Radiators'),
  'fan': N('Radiator fans'),
  'hoses': N('Coolant hoses'),
  'coolant-tank': N('Coolant expansion tank'),
  'coolant-cap': N('Expansion tank cap'),
  'water-pump': N('Water pump'),
  'thermostat': N('Coolant thermostat'),
  'pulley': N('Crank pulley'),
  'idler': N('Accessory pulleys'),
  'compressor': N('Air conditioning compressor'),
  'alternator': N('Alternator'),
  'starter': N('Starter motor'),
  'terminals': N('Battery terminals'),
  'battery-clamp': N('Battery clamp'),
  'fuse-box': N('Fuse box'),
  'differential': N('Differential'),
  'flywheel': N('Flywheel'),
  'clutch': N('Clutch'),
  'cv-joint': N('CV joints'),
  'cv-boot': N('Drive shaft boots'),
  'manifold': N('Exhaust manifolds'),
  'catalyst': N('Catalytic converters'),
  'silencer': N('Exhaust silencers'),
  'tailpipe': N('Tailpipes'),
  'oxygen-sensor': N('Oxygen sensors'),
  'tyre': N('Tyres'),
  'wheel-bolt': N('Wheel bolts'),
  'centre-cap': N('Wheel centre caps'),
  'brake-fluid': N('Brake fluid reservoir'),
  'master-cylinder': N('Brake master cylinder'),
  'servo': N('Brake servo'),
  'tie-rod': N('Steering tie rods'),
  'column': N('Steering column'),
  'handwheel': N('Steering wheel'),
  'steering-pump': N('Power steering pump'),
  'steering-fluid': N('Power steering reservoir'),
  'headlight': N('Headlamps'),
  'tail-light': N('Rear light clusters'),
  'wiper': N('Wiper blades and arms'),
  'washer': N('Screenwash tank'),
  'rear-view': N('Rear-view mirror'),
  'mirror': N('Door mirrors'),
  'door-handle': N('Exterior door handles'),
  'cabin-filter': N('Cabin air filter'),
  'blower': N('Heater blower'),
  'gear-lever': N('Gear lever'),
  'handbrake': N('Handbrake lever'),
  'instrument': N('Instruments'),
  'seats': N('Front seats'),
  'rear-seats': N('Rear seats'),
  'sill': N('Sills'),
  'firewall': N('Bulkheads'),
  'wheel-arch': N('Wheel arch liners'),
  'tyre-valve': N('Tyre valves'),
  'abs-block': N('ABS hydraulic unit'),
  'abs-module': N('ABS control unit'),
  'brake-line': N('Rigid brake lines'),
  'brake-cap': N('Brake fluid reservoir cap'),
  'tie-end': N('Track rod ends'),
  'rack-boot': N('Steering rack gaiters'),
  'cv-clamp': N('Drive shaft boot clamps'),
  'luggage-floor': N('Luggage compartment floor'),
};
const cooper = {
  'camshaft': N('Camshaft'),
  'head': N('Cylinder head'),
  'valve-cover': N('Cam cover'),
  'coil': N('Ignition coil pack'),
  'radiator': N('Cooling radiator'),
  'fan': N('Radiator fan'),
  'manifold': N('Exhaust manifold'),
  'catalyst': N('Catalytic converter'),
  'tailpipe': N('Tailpipe'),
};

// Retain the original assembly IDs for shared links, job sources and progress.
export const childrenOf = {
  engine: ['crankshaft', 'piston', 'connecting-rod', 'camshaft', 'valve', 'head', 'valve-cover', 'coil', 'ignition-wiring', 'spark-plug', 'engine-mount', 'sump', 'oil-filter', 'oil-housing', 'oil-cap', 'oil-plug', 'dipstick', 'oil-pump'],
  intake: ['air-box', 'air-lid', 'air-filter', 'intake-hose', 'throttle'],
  fuel: ['fuel-rail', 'injector', 'fuel-filter', 'fuel-pump', 'filler-neck'],
  cooling: ['radiator', 'fan', 'hoses', 'coolant-tank', 'coolant-cap', 'water-pump', 'thermostat'],
  belt: ['pulley', 'idler', 'compressor'],
  battery: ['alternator', 'starter', 'terminals', 'battery-clamp', 'fuse-box'],
  gearbox: ['differential', 'flywheel', 'clutch'],
  shaft: ['cv-clamp', 'cv-joint', 'cv-boot'],
  exhaust: ['manifold', 'catalyst', 'silencer', 'tailpipe', 'oxygen-sensor'],
  wheels: ['tyre-valve', 'bearing-seal', 'tyre', 'wheel-bolt', 'centre-cap', 'hub', 'bearing'],
  brakes: ['disc-screw', 'pad-backing', 'brake-piston', 'bleed-screw', 'caliper-bolt', 'speed-sensor', 'abs-block', 'abs-module', 'brake-line', 'brake-cap', 'caliper', 'brake-pad', 'brake-hose', 'brake-fluid', 'master-cylinder', 'servo', 'brake-shield'],
  suspension: ['subframe', 'subframe-bolt', 'arb-bush', 'arb-clamp', 'ball-boot', 'damper-rod', 'damper-boot', 'spring-seat', 'bump-stop', 'strut-nut', 'spring', 'damper', 'strut-top', 'control-arm', 'arm-bush', 'ball-joint', 'anti-roll-bar', 'drop-link'],
  steering: ['tie-end', 'rack-boot', 'tie-rod', 'column', 'handwheel', 'steering-pump', 'steering-fluid'],
  lamps: ['headlight', 'tail-light'],
  glass: ['wiper', 'washer', 'rear-view'],
  doors: ['mirror', 'door-handle'],
  interior: ['cabin-filter', 'blower', 'gear-lever', 'handbrake', 'instrument', 'seats', 'rear-seats'],
  floor: ['sill', 'firewall', 'wheel-arch', 'luggage-floor'],
};
for (const families of [engineFamilies, cabinFamilies, bodyFamilies,
  electricalFamilies, thermalFamilies, fuelFamilies, transmissionFamilies, timingFamilies]) {
  for (const [parent, ids] of Object.entries(families)) (childrenOf[parent] ??= []).push(...ids);
}
for (const [id, [family, front, rear]] of Object.entries(axleNames)) {
  names[id] = front;
  names['rear-' + id] = rear;
  childrenOf[family].push('rear-' + id);
}
const parents = new Map(Object.entries(childrenOf).flatMap(([id, list]) => list.map((child) => [child, id])));
export const parentPart = (id, pack) => pack?.parts?.[id]?.parent ?? parents.get(id) ?? id;
export const groups = [
  [N('Engine and drive'), ['engine', 'intake', 'cooling', 'belt', 'gearbox', 'shaft', 'exhaust', 'fuel']],
  [N('Running gear'), ['wheels', 'brakes', 'suspension', 'steering']],
  [N('Body and cabin'), ['battery', 'lamps', 'interior', 'floor', 'body', 'doors', 'bonnet', 'boot', 'grille', 'glass']],
].map(([label, ids]) => [label, ids.flatMap((id) => [id, ...(childrenOf[id] ?? [])])]);
// Model-only hardware must stay out of the other car's picker, search, links and guided steps.
const exclusive = [fuelExclusive, transmissionExclusive, timingExclusive];
const available = (pack, id) => !exclusive.some((scope) => scope[pack.id === 'r50' ? '996' : 'r50'].includes(id));
export const groupsFor = (pack) => pack.parts ? [
  [N('Engine and drive'), 'engine'], [N('Frame and running gear'), 'chassis'], [N('Electrics'), 'electrics'],
].map(([label, area]) => [label, Object.keys(pack.parts).filter((id) => pack.parts[id].area === area)]) : groups.map(([label, ids]) => [label, ids.filter((id) => available(pack, id))]);
export const partsFor = (pack) => groupsFor(pack).flatMap(([, ids]) => ids);
export const childrenFor = (pack, id) => pack.parts
  ? Object.keys(pack.parts).filter((child) => child !== id && pack.parts[child].parent === id)
  : (childrenOf[id] ?? []).filter((child) => available(pack, child));
const carrera = {boot: N('Engine lid'), bonnet: N('Front luggage lid'), grille: N('Air vents')};
const systemNames = {brakes: N('Brakes'), suspension: N('Suspension')};
export const systemLabel = (pack, id) => systemNames[id] ? t(systemNames[id]) : partLabel(pack, id);
export const partLabel = (pack, id) => pack.parts ? words(pack.parts[id].name) : t((pack.id === '996' ? carrera : cooper)[id] ?? names[id]);
export function edition(pack) {
  if (pack.id === 'c5') return t('India · Twin spark · Rear drum brake');
  return pack.id === '996' ? t('Carrera 3.4 · Rear-wheel drive · Coupé') : t('1.6 hatchback · Naturally aspirated');
}

// Use catalogue dimensions. Paint, tyre radius and the rear wheel placement are illustrative.
export function vehicleSpec(pack) {
  if (pack.id === 'c5') {
    const radius = (tyre) => (tyre.rimIn * 12.7 + tyre.widthMm * tyre.aspect / 100) / 1000;
    return {id: pack.id, parts: pack.parts, color: '#23493b', track: 0, rearTrack: 0,
      engineMotion: pack.engineMotion, transmission: pack.transmission,
      radius: radius(pack.drivenTyre), frontRadius: radius(pack.frontTyre),
      ...Object.fromEntries(pack.specs.filter((s) => typeof s.value === 'number').map((s) => [s.key, s.value]))};
  }
  const shape = pack.id === '996' ? {color: '#36689c', rearTrack: 1.500, radius: 0.3184}
    : {color: '#bf1721', rearTrack: 1.466, radius: 0.30425};
  const dimensions = ['length', 'width', 'height', 'wheelbase', 'track'];
  return {id: pack.id, engineMotion: pack.engineMotion, transmission: pack.transmission, ...shape, ...Object.fromEntries(dimensions.map((key) =>
    [key, pack.specs.find((s) => s.key === key).value]))};
}

// Older Jaguar links must still open the Jaguar even after a switch. Links never change the saved vehicle.
export async function currentPackId(storage, url) {
  let id = url.searchParams.get('car');
  if (url.hash) id = garagePath(url.hash)?.id;
  else if (!id) {
    try { id = await storage.getItem(carKey); } catch { /* first launch can continue without preferences */ }
  }
  return garageIds.includes(id) ? id : undefined;
}
