import {N} from '../i18n.js';

export const engineLabels = {
  'compression-ring': N('Compression rings'),
  'oil-control-ring': N('Oil control rings'),
  'gudgeon-pin': N('Gudgeon pins'),
  'rod-cap': N('Connecting rod caps'),
  'rod-bolt': N('Connecting rod bolts'),
  'rod-bearing': N('Big-end bearing shells'),
  'main-bearing': N('Crankshaft main bearings'),
  'valve-spring': N('Valve springs'),
  'valve-retainer': N('Valve spring retainers'),
  'valve-collet': N('Valve collets'),
  'valve-guide': N('Valve guides'),
  'valve-stem-seal': N('Valve stem seals'),
  'valve-seat': N('Valve seats'),
  'valve-follower': N('Valve followers'),
  'rear-main-seal': N('Flywheel end crankshaft seal'),
  'crank-seal': N('Pulley end crankshaft seal'),
  'head-gasket': N('Cylinder head gaskets'),
  'head-fastener': N('Cylinder head fasteners'),
  'cover-seal': N('Cam cover sealing joints'),
  'sump-seal': N('Sump sealing joint'),
  'sump-bolt': N('Sump bolts'),
  'oil-strainer': N('Oil pick-up strainer'),
  'oil-filter-seal': N('Oil filter housing O-ring'),
  'filler-seal': N('Oil filler cap seal'),
  'intake-seal': N('Intake manifold seals'),
  'throttle-seal': N('Throttle body seal'),
  'manifold-seal': N('Exhaust manifold seals'),
  'injector-seal': N('Fuel injector seals'),
  'thermostat-seal': N('Thermostat seal'),
};

// The cutaway includes stationary bearings, valve seats and guides around the moving assembly.
export const engineCutaway = [
  'compression-ring', 'oil-control-ring', 'gudgeon-pin', 'rod-cap', 'rod-bolt', 'rod-bearing', 'main-bearing',
  'valve-spring', 'valve-retainer', 'valve-collet', 'valve-guide', 'valve-stem-seal', 'valve-seat', 'valve-follower',
];
export const engineFamilies = {
  engine: [...engineCutaway, 'rear-main-seal', 'crank-seal', 'head-gasket', 'head-fastener', 'cover-seal',
    'sump-seal', 'sump-bolt', 'oil-strainer', 'oil-filter-seal', 'filler-seal'],
  intake: ['intake-seal', 'throttle-seal'],
  exhaust: ['manifold-seal'],
  fuel: ['injector-seal'],
  cooling: ['thermostat-seal'],
};
