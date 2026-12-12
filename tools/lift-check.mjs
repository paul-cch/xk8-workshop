#!/usr/bin/env node
// Run node tools/lift-check.mjs to sweep the real car in Node, without waiting for cameras, the UI or WebGL.
// Same rays and 3% cutoff as job-walk. No camera tunnel here: the lift must still work from the other side.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as three from 'three';
import {applies, brakesAreOption, carDims, data, initData, jobSteps, specFor} from '../src/data.js';
import {initialState} from '../src/state.js';
import {buildCar, updateCar} from '../src/car/index.js';
import {setDetail} from '../src/car/kit.js';
import {LAYER, registry} from '../src/car/registry.js';
import {ACCENT, accent, materials} from '../src/car/materials.js';
import {newClock} from '../src/sim/kin.js';
import {applyPose, pose, preparePose} from '../src/stage/pose.js';
import './ray-scene.js';

// The registry and built meshes live for the lifetime of the app. Give each mesh density a fresh process.
const phone = process.argv.includes('--phone');
if (!phone) execFileSync(process.execPath, [process.argv[1], '--phone'], {stdio: 'inherit'});
setDetail(phone ? 0.6 : 1);
const dir = new URL('../data/', import.meta.url);
initData(Object.fromEntries(fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) =>
  [f.slice(0, -5), JSON.parse(fs.readFileSync(new URL(f, dir)))])));
registry.setData(data.parts);
const base = initialState();
const ctx = {registry, data, materials, variant: base.variant, spec: specFor(base.variant), dims: carDims(base.variant)};
await buildCar(ctx);
preparePose(registry);
const clock = newClock();
const failures = new Map();
const orange = new three.Color(ACCENT);
let lifts = 0, highlighted = 0;
const cars = data.variants.items.flatMap(({id, engine, induction, body, myFrom, myTo}) => {
  const variant = {engine, induction, body, my: Math.min(myFrom + 1, myTo), market: 'uk'};
  const list = [{car: id, variant}];
  if (brakesAreOption(variant)) list.push({car: `${id}-brembo`, variant: {...variant, brakes: 'brembo'}});
  return list;
});
for (const {car, variant} of cars) {
  ctx.spec = specFor(variant);
  const state = {...base, variant, sim: {...base.sim, open: {bonnet: 1, boot: 1, doorL: 0, doorR: 0}}};
  const rest = pose(state, clock, ctx);
  applyPose(rest, registry, state, 0);
  updateCar(rest.sim);
  const scene = globalThis.createRayScene({registry, three});
  for (const job of data.jobs.items) {
    if (!applies(job.appliesTo, variant)) continue;
    for (const [step, st] of jobSteps(job, variant).entries()) {
      if (!st.remove.length) continue;
      const s = {...state, mode: 'jobs', job: {id: job.id, step}};
      const result = pose(s, clock, ctx);
      applyPose(result, registry, s, 0);
      // A change in the ray classification alone must not pass. Inspect the material actually sent to WebGL.
      for (const id of result.focus) for (const {inst} of scene.byId(id)) {
        if (result.end && registry.get(id).ends.size > 1 && inst.end !== result.end) continue;
        if (result.offCar.has(id)) {
          assert.ok(inst.meshes.every((m) => m.material === accent()), `${id} lost its solid highlight`);
        } else if (inst.look === 'ghost') {
          assert.ok(inst.meshes.length && inst.meshes.every((m) => m.layers.isEnabled(LAYER.GHOST) &&
            m.material.transparent && !m.material.depthWrite && m.material.uniforms.color.value.equals(orange)),
          `${id} lost its translucent highlight`);
          highlighted++;
        }
      }
      for (const id of st.remove) {
        const sweep = scene.sweep(result, id);
        if (!sweep?.rays) continue;
        lifts++;
        for (const [blocker, hits] of Object.entries(sweep.solid)) {
          if (hits < 0.03 * sweep.rays) continue;
          const key = `${id} through ${blocker}`;
          if (!failures.has(key)) failures.set(key, `${car} ${job.id} step ${step + 1}, ${hits}/${sweep.rays} rays`);
        }
      }
    }
  }
}
console.log(`${phone ? 'phone' : 'desktop'}: ${lifts} lifts on ${cars.length} configurations, ${failures.size} solid crossings`);
assert.ok(lifts, 'No lifts tested');
assert.ok(highlighted, 'No translucent targets tested');
for (const [pair, where] of failures) console.error(`${pair} (${where})`);
if (failures.size) process.exitCode = 1;
