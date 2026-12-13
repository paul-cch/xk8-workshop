#!/usr/bin/env node
// Offline catalogue and model checks. node tools/test-garage.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {createRegistry} from '../src/car/registry.js';
import {setDetail} from '../src/car/kit.js';
import {carKey, checkKey, currentPack, partIds, vehicleSpec} from '../src/garage/catalogue.js';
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
function translated(pair, label) {
  assert.ok(Array.isArray(pair) && pair.length === 2, label);
  const [en, fr] = pair;
  text(en, label);
  text(fr, label);
  assert.notEqual(en.trim(), fr.trim(), label + ' untranslated');
  const numbers = (s) => (s.match(/\d+(?:\.\d+)?/g) ?? []).sort();
  const english = en.replace(/(\d),(?=\d{3}\b)/g, '$1');
  const french = fr.replace(/(\d)[ \u00a0\u202f](?=\d{3}\b)/g, '$1').replace(/(\d),(?=\d)/g, '$1.');
  assert.deepEqual(numbers(english), numbers(french), label + ' numbers');
}

function catalogue(pack) {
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
  for (const entry of [...specs, ...jobs, ...tutorials, ...pack.manuals, ...pack.diagnostics, ...pack.service]) {
    const label = id + ' ' + (entry.key ?? entry.id);
    assert.ok(Object.hasOwn(sources, entry.src), label + ' source');
    assert.ok(['official', 'specialist', 'community'].includes(entry.conf), label + ' confidence');
  }
  for (const {key, value} of specs) {
    if (key === 'layout' || key === 'tyres') translated(value, id + ' ' + key);
    else if (key === 'cylinders') assert.equal(value, id === 'r50' ? 4 : 6, id + ' cylinders');
    else positive(value, id + ' ' + key);
  }
  for (const group of [jobs, tutorials, pack.manuals, pack.service]) {
    unique(group.map((x) => x.id), id + ' duplicate ID');
    for (const x of group) {
      assert.match(x.id, slug);
      assert.ok(partIds.includes(x.part), x.id + ' part ' + x.part);
      translated(x.title, x.id + ' title');
    }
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
  for (const job of jobs) {
    assert.ok(job.steps.length && job.tutorials.length, job.id);
    job.steps.forEach((step, i) => translated(step, job.id + ' step ' + (i + 1)));
    unique(job.tutorials, job.id + ' duplicate tutorial');
    for (const ref of job.tutorials) assert.ok(tutorials.some((t) => t.id === ref), job.id + ' tutorial ' + ref);
  }
  assert.ok(jobs.length >= 4 && tutorials.length >= 8 && tutorials.filter((t) => t.kind === 'video').length >= 3, id + ' workshop content');
}

function geometry(pack, buildBody, detail) {
  setDetail(detail);
  const spec = vehicleSpec(pack);
  const registry = createRegistry();
  for (const k of [...sizeKeys, 'radius', 'rearTrack']) positive(spec[k], spec.id + ' ' + k);
  assert.ok(spec.track < spec.width && spec.wheelbase < spec.length, pack.id + ' dimensions');
  buildBody(spec, registry.add);
  buildGear(spec, registry.add);
  assert.deepEqual(registry.all().map((p) => p.id).sort(), [...partIds].sort(), pack.id + ' selectable assemblies');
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
  const wheels = registry.partBox('wheels');
  assert.ok(Math.abs(wheels.min.y) < 0.005, pack.id + ' tyre contact');
  assert.ok(Math.abs(wheels.max.x - wheels.min.x - 2 * spec.radius - spec.wheelbase) < 0.005, pack.id + ' wheelbase');
  const body = registry.partBox('body').getSize(new Vector3());
  assert.ok(Math.abs(body.z - spec.width) < 0.01, pack.id + ' body width excluding mirrors');
}

// A shared link takes precedence over the stored vehicle. A Jaguar link has no garage prefix.
assert.notEqual(checkKey('r50'), checkKey('996'));
const stored = {getItem: async (key) => key === carKey ? 'r50' : null};
const resolve = async (path, storage = stored) => (await currentPack(storage, new URL(path, 'https://example.test/')))?.id;
assert.equal(await resolve(''), 'r50');
assert.equal(await resolve('?car=996'), '996');
assert.equal(await resolve('#/garage/996'), '996');
assert.equal(await resolve('#/part/engine'), undefined);
assert.equal(await resolve('?car=unknown'), undefined);
assert.equal(await resolve('', {getItem: async () => { throw new Error('Storage unavailable'); }}), undefined);

for (const [file, id, build] of [['mini', 'r50', miniBody], ['porsche', '996', porscheBody]]) {
  const pack = JSON.parse(readFileSync(new URL('../data/' + file + '.json', import.meta.url), 'utf8'));
  assert.equal(pack.id, id);
  catalogue(pack);
  for (const detail of [1, 0.6]) geometry(pack, build, detail);
  console.log(id, pack.jobs.length, 'jobs,', pack.tutorials.length, 'tutorials,', partIds.length, 'assemblies at both detail levels');
}
