// The same name can describe incompatible parts on different axles.
// Keep the old link for the front instance and give each rear assembly a dedicated destination.
import {N} from '../i18n.js';

export const axleNames = {
  'hub': ['wheels', N('Front wheel hubs'), N('Rear wheel hubs')],
  'bearing': ['wheels', N('Front wheel bearings'), N('Rear wheel bearings')],
  'bearing-seal': ['wheels', N('Front wheel bearing seals'), N('Rear wheel bearing seals')],
  'brakes': ['brakes', N('Front brake discs'), N('Rear brake discs')],
  'disc-screw': ['brakes', N('Front disc retaining screws'), N('Rear disc retaining screws')],
  'caliper': ['brakes', N('Front brake calipers'), N('Rear brake calipers')],
  'caliper-bolt': ['brakes', N('Front caliper bolts'), N('Rear caliper bolts')],
  'brake-piston': ['brakes', N('Front caliper pistons'), N('Rear caliper pistons')],
  'brake-pad': ['brakes', N('Front brake pads'), N('Rear brake pads')],
  'pad-backing': ['brakes', N('Front pad backing plates'), N('Rear pad backing plates')],
  'brake-shield': ['brakes', N('Front brake shields'), N('Rear brake shields')],
  'brake-hose': ['brakes', N('Front brake hoses'), N('Rear brake hoses')],
  'bleed-screw': ['brakes', N('Front bleed screws'), N('Rear bleed screws')],
  'speed-sensor': ['brakes', N('Front wheel speed sensors'), N('Rear wheel speed sensors')],
  'suspension': ['suspension', N('Front wheel carriers'), N('Rear wheel carriers')],
  'control-arm': ['suspension', N('Front suspension arms'), N('Rear suspension arms')],
  'arm-bush': ['suspension', N('Front control arm bushes'), N('Rear control arm bushes')],
  'ball-joint': ['suspension', N('Front ball joints'), N('Rear ball joints')],
  'ball-boot': ['suspension', N('Front ball joint boots'), N('Rear ball joint boots')],
  'damper': ['suspension', N('Front dampers'), N('Rear dampers')],
  'damper-rod': ['suspension', N('Front damper rods'), N('Rear damper rods')],
  'damper-boot': ['suspension', N('Front damper boots'), N('Rear damper boots')],
  'strut-top': ['suspension', N('Front strut top mounts'), N('Rear strut top mounts')],
  'strut-nut': ['suspension', N('Front top mount nuts'), N('Rear top mount nuts')],
  'spring': ['suspension', N('Front coil springs'), N('Rear coil springs')],
  'spring-seat': ['suspension', N('Front spring seats'), N('Rear spring seats')],
  'bump-stop': ['suspension', N('Front bump stops'), N('Rear bump stops')],
  'anti-roll-bar': ['suspension', N('Front anti-roll bar'), N('Rear anti-roll bar')],
  'drop-link': ['suspension', N('Front anti-roll bar links'), N('Rear anti-roll bar links')],
  'arb-bush': ['suspension', N('Front anti-roll bar bushes'), N('Rear anti-roll bar bushes')],
  'arb-clamp': ['suspension', N('Front anti-roll bar clamps'), N('Rear anti-roll bar clamps')],
  'subframe': ['suspension', N('Front subframe'), N('Rear subframe')],
  'subframe-bolt': ['suspension', N('Front subframe bolts'), N('Rear subframe bolts')],
};
export const axlePart = (id, rear) => rear && Object.hasOwn(axleNames, id) ? 'rear-' + id : id;
export const axleBase = (id) => id?.startsWith('rear-') && Object.hasOwn(axleNames, id.slice(5)) ? id.slice(5) : id;
