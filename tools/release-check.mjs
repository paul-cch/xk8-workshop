// After mobile:sync and site, check what would be packaged. No credentials, signing or uploads.
// npm run release:check runs the tests and builds first.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {packs as garage} from './garage-data.mjs';
import {partsFor} from '../src/garage/catalogue.js';
import {apk, verifyApk} from './android-download.mjs';
import {APP_NAME} from '../src/brand.js';

const root = new URL('../', import.meta.url);
const bytes = (file) => fs.readFileSync(new URL(file, root));
const text = (file) => bytes(file).toString();
const json = (file) => JSON.parse(text(file));
const config = json('capacitor.config.json');
const {version} = json('package.json');
const id = 'com.paulcouach.garage'; // already registered
assert.equal(config.appId, id);
assert.equal(config.appName, APP_NAME);
assert.equal(config.webDir, 'dist');
assert.ok(!config.server?.url, 'The workshop must boot from bundled files');
assert.equal(json('package-lock.json').packages[''].version, version);

const android = 'android/app/src/main';
const ios = 'ios/App/App';
const gradle = text('android/app/build.gradle');
const project = text('ios/App/App.xcodeproj/project.pbxproj');
const iosValue = (key) => {
  const all = [...project.matchAll(new RegExp('^\\s*' + key + ' = ([^;]+);', 'gm'))].map((m) => m[1]);
  assert.ok(all.length >= 2 && new Set(all).size === 1, 'Check iOS Debug and Release ' + key);
  return all[0];
};
assert.equal(iosValue('PRODUCT_BUNDLE_IDENTIFIER'), id);
assert.equal(iosValue('MARKETING_VERSION'), version);
assert.equal(iosValue('TARGETED_DEVICE_FAMILY'), '"1,2"', 'Build for both iPhone and iPad');
const info = text(ios + '/Info.plist');
const ipad = info.match(/<key>UISupportedInterfaceOrientations~ipad<\/key>\s*<array>([\s\S]*?)<\/array>/)?.[1] ?? '';
for (const orientation of ['Portrait', 'PortraitUpsideDown', 'LandscapeLeft', 'LandscapeRight']) {
  assert.ok(ipad.includes('UIInterfaceOrientation' + orientation + '</string>'), 'Missing iPad orientation ' + orientation);
}
assert.doesNotMatch(info, /<key>UIRequiresFullScreen<\/key>\s*<true/);
assert.equal(gradle.match(/applicationId\s+"([^"]+)"/)?.[1], id);
assert.equal(gradle.match(/versionName\s+"([^"]+)"/)?.[1], version);
const build = iosValue('CURRENT_PROJECT_VERSION');
const code = gradle.match(/versionCode\s+(\d+)/)?.[1];
assert.match(build, /^[1-9]\d*$/);
assert.match(code, /^[1-9]\d*$/);
assert.match(project, /PrivacyInfo\.xcprivacy in Resources/);
assert.match(text(ios + '/PrivacyInfo.xcprivacy'), /NSPrivacyAccessedAPICategoryUserDefaults/);
assert.match(text('ios/ExportOptions.plist'), /<key>destination<\/key>\s*<string>export<\/string>/);
const manifest = text(android + '/AndroidManifest.xml');
assert.match(manifest, /android:allowBackup="false"/);
assert.ok(manifest.includes('android:fullBackupContent="@xml/backup_rules"'));
assert.ok(manifest.includes('android:dataExtractionRules="@xml/data_extraction_rules"'));
const rules = text(android + '/res/xml/data_extraction_rules.xml');
for (const kind of ['full-backup-content', 'cloud-backup', 'device-transfer']) {
  const xml = kind === 'full-backup-content' ? text(android + '/res/xml/backup_rules.xml') : rules;
  const exclusions = xml.split('<' + kind + '>')[1]?.split('</' + kind + '>')[0];
  for (const domain of ['sharedpref', 'root', 'database', 'file', 'external']) {
    assert.ok(exclusions?.includes('<exclude domain="' + domain + '" path="."'), 'Check ' + kind + ': ' + domain);
  }
}
console.log(`${APP_NAME} ${version}, iOS build ${build}, Android versionCode ${code}`);

const assets = [...garage.map((p) => p.id + '.json'), 'fr.js', 'fr-ui.js', 'index.html', 'licenses.txt', 'workshop.js', 'workshop.json'].sort();
for (const pack of garage) assert.deepEqual(json('dist/' + pack.id + '.json'), pack);
assert.deepEqual(fs.readdirSync(new URL('dist/', root)).sort(), assets);
assert.ok(text('dist/licenses.txt').includes(text('LICENSE')), 'Missing app licence');
for (const dir of [ios, android + '/assets']) {
  const native = json(dir + '/capacitor.config.json');
  assert.equal(native.appId, id);
  assert.equal(native.appName, APP_NAME);
  assert.deepEqual(native.server, config.server);
  for (const name of assets) {
    assert.ok(bytes(dir + '/public/' + name).equals(bytes('dist/' + name)), 'Stale file in ' + dir + ': ' + name);
  }
}
const site = fs.readdirSync(new URL('dist-site/', root));
for (const file of ['privacy.html', 'support.html', 'confidentialite.html', 'assistance.html', 'sw.js', '_worker.js', '_routes.json']) {
  assert.ok(site.includes(file) && bytes('dist-site/' + file).length, 'Missing site file: ' + file);
}
for (const name of assets.filter((n) => n !== 'index.html')) assert.ok(!site.includes(name), 'App asset in site: ' + name);
verifyApk(bytes('dist-site/' + apk.file));
for (const page of ['index', 'accueil']) {
  const html = text('dist-site/' + page + '.html');
  assert.ok(html.includes(`href="/${apk.file}" download`), 'Missing Android download on ' + page);
  for (const [, asset] of html.matchAll(/<img [^>]*src="\/([^"]+)"/g)) {
    assert.ok(site.includes(asset), 'Missing workshop image: ' + asset);
  }
}
assert.ok(!text('dist-site/index.html').includes('workshop.js'), 'Workshop in site home page');
const data = json('dist/workshop.json');
const codes = new Set(data.dtc.items.map((r) => r.code)).size;

const checklists = garage.flatMap((pack) => pack.jobs);
const tutorials = garage.flatMap((pack) => pack.tutorials);
const listing = text('docs/app-store/listing.md');
const descriptions = [...listing.matchAll(/\*\*Description:\*\*\s+```\n([\s\S]*?)\n```/g)].map((m) => m[1]);
assert.equal(descriptions.length, 2, 'Check the English and French descriptions');
const [english, french] = descriptions;
for (const description of descriptions) assert.ok([...description].length <= 4000, 'Shorten the store description');
const coverage = text('docs/app-store/garage.md');
for (const row of [
  garage.map((p) => partsFor(p).length),
  garage.map((p) => p.jobs.length + ' jobs, ' + p.jobs.reduce((n, j) => n + j.steps.length, 0) + ' steps'),
  garage.map((p) => [p.torques.length, p.fluids.length, p.numbers.length].join(', ')),
]) assert.ok(coverage.includes('| ' + row.join(' | ') + ' |'), 'Update vehicle coverage for ' + row.join(' / '));
for (const [number, en, fr] of [
  ...garage.map((p) => [partsFor(p).length, 'selectable', 'éléments']),
  [checklists.length, 'offline checklists', 'listes de contrôle hors ligne'],
  [tutorials.length, 'tutorial links', 'liens vers des tutoriels'],
  [tutorials.filter((t) => t.kind === 'video').length, 'videos', 'vidéos'],
  [codes, 'codes', 'codes'],
  [data.jobs.items.length, 'repair jobs', 'interventions'],
  [data.torques.items.length, 'torque figures', 'couples de serrage'],
]) {
  assert.ok(english.includes(number + ' ' + en), 'Check English listing: ' + en);
  assert.ok(french.includes(number + ' ' + fr), 'Check French listing: ' + fr);
}
console.log('Both native projects match the offline build. Help, privacy and feedback assets are separate.');
console.log(`${data.jobs.items.length} jobs, ${codes} distinct codes across ${data.dtc.items.length} records`);
