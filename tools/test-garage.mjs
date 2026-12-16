#!/usr/bin/env node
// Offline catalogue and model checks. node tools/test-garage.mjs
import assert from 'node:assert/strict';
import {converted} from '../src/garage/reference.js';
import {driveFigures} from '../src/garage/drive.js';
import {dueFor, serviceTasks, reference, readVin} from '../src/garage/intervals.js';
import {Vector3} from 'three';
import {createRegistry} from '../src/car/registry.js';
import {setDetail} from '../src/car/kit.js';
import {packs} from './garage-data.mjs';
import {carKey, checkKey, currentPackId, partsFor, vehicleSpec} from '../src/garage/catalogue.js';
import {buildBody as miniBody} from '../src/garage/mini.js';
import {buildBody as porscheBody} from '../src/garage/porsche.js';
import {buildGear} from '../src/garage/running-gear.js';

const sizeKeys = ['length', 'width', 'height', 'wheelbase', 'track'];
const keys = [...sizeKeys, 'displacement', 'cylinders', 'power', 'layout', 'tyres'];
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const text = (s, label) => assert.ok(typeof s === 'string' && s.trim(), label);
const unique = (values, label) => assert.equal(values.length, new Set(values).size, label);
const positive = (n, label) => assert.ok(Number.isFinite(n) && n > 0, label);

// English thousands can use commas, French thousands spaces. Compare decimals without discarding precision.
function translated(pair, label, literal = false) {
  assert.ok(Array.isArray(pair) && pair.length === 2, label);
  const [en, fr] = pair;
  text(en, label);
  text(fr, label);
  if (!literal) assert.notEqual(en.trim(), fr.trim(), label + ' untranslated');
  if (literal && en === fr) return;
  const numbers = (s) => (s.match(/\d+(?:\.\d+)?/g) ?? []).sort();
  const english = en.replace(/(\d)[, \u00a0\u202f](?=\d{3}\b)/g, '$1');
  const french = fr.replace(/(\d)[ \u00a0\u202f](?=\d{3}\b)/g, '$1').replace(/(\d),(?=\d)/g, '$1.');
  assert.deepEqual(numbers(english), numbers(french), label + ' numbers');
}

function catalogue(pack) {
  const partIds = partsFor(pack);
  unique(partIds, pack.id + ' duplicate component');
  const {id, specs, jobs, tutorials, sources, gaps} = pack;
  for (const key of ['name', 'series', 'years']) text(pack[key], id + ' ' + key);
  assert.ok(Array.isArray(gaps) && gaps.every((s) => typeof s === 'string' && s.trim()), id + ' gaps');
  const urls = Object.entries(sources).map(([key, source]) => {
    assert.match(key, slug);
    text(source.title, key);
    const url = new URL(source.url);
    assert.ok(url.protocol === 'https:' && !url.username && !url.password, source.url);
    return url.href;
  });
  unique(urls, id + ' duplicate source URL');
  assert.deepEqual(specs.map((s) => s.key).sort(), [...keys].sort(), id + ' expected one of each spec');
  for (const entry of [...specs, ...jobs, ...tutorials, ...pack.manuals, ...pack.diagnostics, ...pack.service, ...pack.torques, ...pack.fluids, ...pack.numbers, pack.engineMotion, pack.transmission, pack.drivenTyre]) {
    const label = id + ' ' + (entry.key ?? entry.id);
    assert.ok(Object.hasOwn(sources, entry.src), label + ' source');
    assert.ok(['official', 'specialist', 'community'].includes(entry.conf), label + ' confidence');
  }
  for (const {key, value} of specs) {
    if (key === 'layout' || key === 'tyres') translated(value, id + ' ' + key);
    else if (key === 'cylinders') assert.equal(value, id === 'r50' ? 4 : 6, id + ' cylinders');
    else positive(value, id + ' ' + key);
  }
  for (const group of [jobs, tutorials, pack.manuals, pack.service, pack.torques, pack.fluids, pack.numbers]) {
    unique(group.map((x) => x.id), id + ' duplicate ID');
    for (const x of group) {
      assert.match(x.id, slug);
      assert.ok(partIds.includes(x.part), x.id + ' part ' + x.part);
      translated(x.title, x.id + ' title');
    }
  }
  for (const row of [...pack.torques, ...pack.fluids, ...pack.numbers]) {
    translated(row.value, id + ' ' + row.id, true);
    if (row.note) translated(row.note, row.id);
  }
  for (const row of pack.manuals) {
    assert.equal(row.url, sources[row.src].url);
    assert.equal(row.year, pack.referenceYear);
  }
  unique(pack.diagnostics.map((x) => x.code), id + ' diagnostic codes');
  for (const row of pack.diagnostics) {
    assert.match(row.code, /^[PBCU][0-9]{4}$/);
    assert.ok(row.url.startsWith(sources['diagnostic-index'].url));
    assert.ok(row.url.includes('/' + row.code + '/'));
  }
  for (const row of pack.service) translated(row.interval, row.id + ' interval');
  translated(pack.serviceScope, id + ' service scope');
  unique(tutorials.map((x) => x.url), id + ' duplicate tutorial URL');
  for (const item of tutorials) {
    assert.equal(item.url, sources[item.src].url, item.id + ' source URL');
    text(item.by, item.id + ' author');
    translated(item.note, item.id + ' scope');
    assert.ok(['video', 'guide'].includes(item.kind), item.id);
    const url = new URL(item.url);
    if (url.hostname === 'www.youtube.com') {
      assert.equal(item.kind, 'video');
      assert.equal(url.pathname, '/watch');
      assert.match(url.searchParams.get('v') ?? '', /^[\w-]{11}$/);
    }
  }
  const tools = new Map();
  for (const job of jobs) {
    assert.ok(job.steps.length && job.tutorials.every((id) => typeof id === 'string'), job.id);
    unique(job.steps.map((s) => s.id), job.id + ' duplicate step ID');
    for (const step of job.steps) {
      assert.match(step.id, slug);
      assert.ok(partIds.includes(step.part), job.id + ' step part ' + step.part);
      translated(step.text, job.id + ' step ' + step.id);
    }
    for (const ref of job.relatedSources ?? []) assert.ok(sources[ref], job.id + ' extra source ' + ref);
    for (const tool of job.tools) {
      assert.match(tool.id, slug);
      translated(tool.text, job.id + ' tools', true);
      if (tools.has(tool.id)) assert.deepEqual(tools.get(tool.id), tool.text, 'conflicting tool ' + tool.id);
      tools.set(tool.id, tool.text);
    }
    unique(job.tutorials, job.id + ' duplicate tutorial');
    for (const ref of job.tutorials) assert.ok(tutorials.some((t) => t.id === ref), job.id + ' tutorial ' + ref);
  }
  assert.ok(jobs.length && tutorials.length && pack.torques.length && pack.fluids.length && pack.numbers.length);
  for (const job of jobs) assert.ok(job.tutorials.length, id + ' ' + job.id + ' missing tutorial');
  unique([...pack.torques, ...pack.fluids, ...pack.numbers].map((x) => x.id), id + ' ambiguous reference');
  unique([...pack.tutorials, ...pack.manuals].map((x) => x.id), id + ' ambiguous tutorial');
  for (const [task, ids] of Object.entries(pack.plan.jobs)) {
    assert.ok(pack.plan.rules[task], task);
    for (const key of ids) assert.ok(jobs.some((j) => j.id === key), task + ' ' + key);
  }
  for (const year of pack.plan.vin.years) for (const market of ['us', 'uk', 'ca', 'other']) {
    for (const task of serviceTasks(pack, {year, market, annual: 4000, early: true})) {
      assert.ok(reference(pack, task.src)?.url.startsWith('https://'), task.src);
    }
  }
}

function geometry(pack, buildBody, detail) {
  setDetail(detail);
  const spec = vehicleSpec(pack);
  const registry = createRegistry();
  for (const k of [...sizeKeys, 'radius', 'rearTrack']) positive(spec[k], spec.id + ' ' + k);
  assert.ok(spec.track < spec.width && spec.wheelbase < spec.length, pack.id + ' dimensions');
  buildBody(spec, registry.add);
  const pose = buildGear(spec, registry.add);
  const pistons = registry.get('piston').instances;
  assert.equal(pistons.length, pack.id === '996' ? 6 : 4);
  assert.equal(registry.get('camshaft').instances.length, pack.id === '996' ? 4 : 1);
  const crown = pistons[0].object.children[0];
  pose(0, 0);
  const top = crown.position.y;
  pose(Math.PI, Math.PI / 4);
  assert.ok(Math.abs(Math.abs(top - crown.position.y) * 1000 - spec.engineMotion.strokeMm) < 0.01, pack.id + ' piston travel');
  // The two axles must be independently selectable. Check the steering geometry on both locks.
  const front = registry.get('caliper').instances;
  const rear = registry.get('rear-caliper').instances;
  for (const side of [-1, 1]) {
    pose(Math.PI / 2, .4, side, .035 * side);
    const yaw = (i) => Math.abs(i.object.rotation.y);
    assert.ok(rear.every((inst) => yaw(inst) < .0001));
    const inside = front.find((inst) => inst.object.position.z * side > 0);
    assert.ok(yaw(inside) > yaw(front.find((inst) => inst !== inside)), 'inside wheel turns farther');
  }
  for (const [i, ratio] of pack.transmission.ratios.entries()) {
    const figures = driveFigures(pack, 2600, i + 1);
    assert.ok(Math.abs(figures.wheelRpm * pack.transmission.finalDrive * ratio - 2600) < 1e-6);
  }
  pose(0, 0, 0, 0);
  assert.deepEqual(registry.all().map((p) => p.id).sort(), partsFor(pack).sort(), pack.id + ' selectable assemblies');
  for (const part of registry.all()) {
    const label = pack.id + ' ' + part.id + ' detail ' + detail;
    for (const inst of part.instances) {
      assert.ok(inst.meshes.length, label + ' missing meshes');
      for (const {geometry: g} of inst.meshes) {
        const {position, normal} = g.attributes;
        assert.ok(position.count > 0 && position.count === normal.count, label + ' vertices');
        assert.ok(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite), label + ' geometry');
        if (g.index) assert.ok(g.index.array.every((i) => i < position.count), label + ' vertex index');
      }
      const size = registry.restBox(inst).getSize(new Vector3());
      for (const d of size.toArray()) positive(d, label + ' bounds');
    }
  }
  // Metres, x positive towards the front. The engine and driven axle change ends between the two cars.
  const end = pack.id === 'r50' ? 1 : -1;
  for (const part of ['engine', 'shaft']) assert.ok(end * registry.partBox(part).getCenter(new Vector3()).x > 0, pack.id + ' ' + part);
  const wheels = registry.partBox('tyre');
  assert.ok(Math.abs(wheels.min.y) < 0.005, pack.id + ' tyre contact');
  assert.ok(Math.abs(wheels.max.x - wheels.min.x - 2 * spec.radius - spec.wheelbase) < 0.005, pack.id + ' wheelbase');
  const body = registry.partBox('body').getSize(new Vector3());
  assert.ok(Math.abs(body.z - spec.width) < 0.01, pack.id + ' body width excluding mirrors');
}

for (const value of ['25 ± 1 Nm', '20 Nm + 90°', '10–12 Nm']) assert.equal(converted(value, 'lbft'), value);
assert.equal(converted('100 Nm', 'lbft'), '73.76 lb ft · 100 Nm');
assert.ok(!partsFor(packs[0]).includes('ims-bearing'));
assert.ok(!partsFor(packs[0]).includes('gear-sixth'));
assert.ok(!partsFor(packs[1]).includes('tmap-sensor'));

// A shared link takes precedence over the stored vehicle. A Jaguar link has no garage prefix.
assert.notEqual(checkKey('r50'), checkKey('996'));
const stored = {getItem: async (key) => key === carKey ? 'r50' : null};
const resolve = async (path, storage = stored) => currentPackId(storage, new URL(path, 'https://example.test/'));
assert.equal(await resolve(''), 'r50');
assert.equal(await resolve('?car=996'), '996');
assert.equal(await resolve('#/garage/996'), '996');
assert.equal(await resolve('#/part/engine'), undefined);
assert.equal(await resolve('?car=unknown'), undefined);
assert.equal(await resolve('', {getItem: async () => { throw new Error('Storage unavailable'); }}), undefined);

// Synthetic VINs cover both regional formats and both sides of the plug schedule change.
assert.equal(readVin(packs[1], 'WP0AA2999YS600000', 'us').year, 2000);
assert.equal(readVin(packs[1], 'WP0AA2999YS600000', 'us').plant, 'Stuttgart-Zuffenhausen');
assert.equal(readVin(packs[1], 'WP0AA29911S600000', 'us').engine, 'M96.04');
assert.equal(readVin(packs[0], 'WMWRC33494T000000', 'us').year, 2004);
assert.equal(readVin(packs[0], 'WMWRC33494T000000', 'us').plant, 'Oxford');
assert.equal(readVin(packs[0], 'WMWRE33464T000000', 'us').error, 'type');
assert.equal(readVin(packs[0], 'WMWRC33404T000000', 'us').error, 'digit');
assert.equal(readVin(packs[0], 'WMWRC33494T000000', 'uk').error, 'manual');
assert.equal(readVin(packs[1], 'WP0ZZZ99ZWS600000', 'uk').year, 1998);
for (const year of [2003, 2004, 2005]) {
  const tasks = serviceTasks(packs.find((p) => p.id === 'r50'), {year, market: 'us'});
  assert.equal(tasks.find((x) => x.id === 'oil').rule.years, 1);
  assert.equal(tasks.find((x) => x.id === 'coolant').rule.years, 4);
}
const late = {market: 'us', year: 2001, miles: 45000, annual: 8999};
const schedule = serviceTasks(packs.find((p) => p.id === '996'), late);
assert.ok(!schedule.some((x) => x.id === 'plugs-early'));
assert.equal(schedule.find((x) => x.id === 'plugs-late').rule.miles, 60000);
assert.equal(dueFor(schedule.find((x) => x.id === 'minor'), {miles: 15000}, late, '2026-02-28').remaining, 0);

for (const [id, build] of [['r50', miniBody], ['996', porscheBody]]) {
  const pack = packs.find((p) => p.id === id);
  assert.equal(pack.id, id);
  const partIds = partsFor(pack);
  catalogue(pack);
  const {codes, symptoms, groups, sources} = pack.diagnosis;
  assert.deepEqual(Object.keys(codes).sort(), pack.diagnostics.map((d) => d.code).sort());
  for (const [code, row] of Object.entries(codes)) {
    translated(row.title, code, true);
    assert.ok(groups[row.group], code);
  }
  for (const flow of symptoms) {
    translated(flow.title, flow.id);
    translated(flow.question, flow.id);
    assert.ok(flow.src.length && flow.src.every((s) => sources[s] || codes[s]), flow.id + ' source');
    assert.ok(flow.answers.length > 1);
    if (flow.job) assert.ok(pack.jobs.some((x) => x.id === flow.job), flow.job);
    for (const answer of flow.answers) {
      assert.ok(!answer.part || partIds.includes(answer.part), answer.part);
      translated(answer.title, flow.id);
      translated(answer.action, flow.id);
    }
  }
  for (const group of Object.values(groups)) {
    assert.ok(!group.part || partIds.includes(group.part), group.part);
    if (group.route) assert.ok(symptoms.some((s) => s.id === group.route), group.route);
    translated(group.advice, group.part);
  }
  const tests = pack.plan.inspection;
  unique(tests.map((x) => x.id), 'inspection');
  for (const probe of tests) {
    assert.ok(reference(pack, probe.src)?.url, probe.id);
    translated(probe.title, probe.id);
  }
  const figures = driveFigures(pack, 3000, 3);
  assert.ok(Math.abs(figures.piston - (id === 'r50' ? 8.58 : 7.8)) < .01);
  assert.ok(Math.abs(figures.kmh - (id === 'r50' ? 65.52 : 68.76)) < .1, figures.kmh);
  assert.ok(driveFigures(pack, 3000, 2).mph < figures.mph);
  const profile = {market: 'us', year: pack.referenceYear};
  const fluid = serviceTasks(pack, profile).find((x) => x.id === 'brake-fluid');
  assert.equal(dueFor(fluid, {date: '2024-02-29'}, profile, '2026-02-27').due, false);
  assert.equal(dueFor(fluid, {date: '2024-02-29'}, profile, '2026-02-28').due, true);
  assert.ok(readVin(pack, 'O'.repeat(17), 'us').error);
  for (const detail of [1, 0.6]) geometry(pack, build, detail);
  console.log(id, pack.jobs.length, 'jobs,', pack.tutorials.length, 'tutorials,', partIds.length, 'assemblies at both detail levels');
}
