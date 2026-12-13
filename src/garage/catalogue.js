import {N, isFrench, t} from '../i18n.js';
import {carKey, garagePath} from './routes.js';
import mini from '../../data/mini.json' with {type: 'json'};
import porsche from '../../data/porsche.json' with {type: 'json'};

export const packs = [mini, porsche];
export {carKey, checkKey} from './routes.js';
export const words = (pair) => Array.isArray(pair) ? pair[isFrench() ? 1 : 0] : pair;

const names = {
  engine: N('Engine'), intake: N('Air intake'), cooling: N('Cooling system'), belt: N('Auxiliary belt'),
  gearbox: N('Gearbox'), shaft: N('Drive shafts'), exhaust: N('Exhaust'), fuel: N('Fuel tank'),
  wheels: N('Wheels'), brakes: N('Brakes'), suspension: N('Suspension'), steering: N('Steering'),
  battery: N('Battery'), lamps: N('Lights'), interior: N('Interior'), floor: N('Floorpan'),
  body: N('Body'), doors: N('Doors'), bonnet: N('Bonnet'), boot: N('Tailgate'), grille: N('Grille'), glass: N('Windows'),
};
export const groups = [
  [N('Engine and drive'), ['engine', 'intake', 'cooling', 'belt', 'gearbox', 'shaft', 'exhaust', 'fuel']],
  [N('Running gear'), ['wheels', 'brakes', 'suspension', 'steering']],
  [N('Body and cabin'), ['battery', 'lamps', 'interior', 'floor', 'body', 'doors', 'bonnet', 'boot', 'grille', 'glass']],
];
export const partIds = groups.flatMap(([, ids]) => ids);
const carrera = {boot: N('Engine lid'), bonnet: N('Front luggage lid'), grille: N('Air vents')};
export const partLabel = (pack, id) => t((pack.id === '996' && carrera[id]) || names[id]);
export function edition(pack) {
  return pack.id === '996' ? t('Carrera 3.4 · Rear-wheel drive · Coupé') : t('1.6 hatchback · Naturally aspirated');
}

// Use catalogue dimensions. Paint, tyre radius and the rear wheel placement are illustrative.
export function vehicleSpec(pack) {
  const shape = pack.id === '996' ? {color: '#36689c', rearTrack: 1.500, radius: 0.3184}
    : {color: '#bf1721', rearTrack: 1.466, radius: 0.30425};
  const dimensions = ['length', 'width', 'height', 'wheelbase', 'track'];
  return {id: pack.id, ...shape, ...Object.fromEntries(dimensions.map((key) =>
    [key, pack.specs.find((s) => s.key === key).value]))};
}

// Older Jaguar links must still open the Jaguar even after a switch. Links never change the saved vehicle.
export async function currentPack(storage, url) {
  let id = url.searchParams.get('car');
  if (url.hash) id = garagePath(url.hash)?.id;
  else if (!id) {
    try { id = await storage.getItem(carKey); } catch { /* first launch can continue without preferences */ }
  }
  return packs.find((p) => p.id === id);
}
