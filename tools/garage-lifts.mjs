#!/usr/bin/env node
// Same triangle sweep and 3% cutoff as lift-check, using the garage's actual draw layers.
import assert from 'node:assert/strict';
import * as three from 'three';
import {LAYER} from '../src/car/registry.js';
import {setDetail} from '../src/car/kit.js';
import {packs} from './garage-data.mjs';
import {partsFor, vehicleSpec} from '../src/garage/catalogue.js';
import {createWorkshopModel} from '../src/garage/viewer.js';
import './ray-scene.js';

for (const detail of [0.6, 1]) for (const pack of packs) {
  setDetail(detail);
  const {registry, pieces, paint} = createWorkshopModel(vehicleSpec(pack));
  const scene = globalThis.createRayScene({registry, three});
  const parts = new Map();
  for (const {inst, lift, id} of pieces) {
    assert.ok(lift.length() > 0, pack.id + ' ' + id + ' missing lift');
    inst.liftVec = lift.toArray();
    parts.set(id, {visible: true});
  }
  const failures = [];
  let lifts = 0, ghost = 0;
  for (const target of partsFor(pack)) {
    for (const piece of pieces) piece.goal = Number(piece.id === target);
    paint(target, null, false);
    for (const {id, inst} of pieces) {
      parts.get(id).visible = inst.rig.visible;
      const faint = inst.meshes.every((m) => m.layers.isEnabled(LAYER.GHOST) && m.material.transparent && !m.material.depthWrite);
      inst.look = faint ? 'ghost' : 'solid';
      if (id === target) assert.ok(inst.rig.visible && !faint, pack.id + ' ' + id + ' obscured target');
    }
    const result = scene.sweep({parts, end: 0}, target);
    assert.ok(result?.rays, pack.id + ' ' + target + ' missing sweep');
    lifts++;
    if (Object.values(result.ghost).some((hits) => hits >= result.rays * .03)) ghost++;
    for (const [id, hits] of Object.entries(result.solid)) {
      if (hits >= result.rays * .03) failures.push(target + ' through ' + id + ' (' + hits + '/' + result.rays + ')');
    }
  }
  // A covered lamp seal stays highlighted in cutaway. The obstruction fades throughout
  // its return, and the lamp becomes selectable again as soon as the animation settles.
  const covered = pack.id === 'c5' ? 'c5-headlight-bulb' : 'headlight-seal';
  const seal = pieces.filter((p) => p.id === covered);
  const lamp = pieces.find((p) => p.id === (pack.id === 'c5' ? 'c5-headlight-lens' : 'headlight'));
  for (const p of pieces) p.goal = Number(p.id === covered);
  paint(covered, null, true);
  assert.ok(seal.length && seal.every((p) => p.inst.meshes.every((m) => !m.layers.isEnabled(LAYER.GHOST))));
  for (const p of seal) { p.goal = 0; p.separated = .5; }
  paint(covered, null, false);
  assert.ok(lamp.inst.meshes.every((m) => m.layers.isEnabled(LAYER.GHOST)));
  for (const p of seal) p.separated = 0;
  paint(pack.id === 'c5' ? null : covered, null, false);
  assert.ok(lamp.inst.meshes.every((m) => !m.layers.isEnabled(LAYER.GHOST)));
  console.log(pack.id, detail, lifts, 'lifts,', ghost, 'cross translucent parts,', failures.length, 'solid crossings');
  if (failures.length) {
    console.error(failures.join('\n'));
    process.exitCode = 1;
  }
}
