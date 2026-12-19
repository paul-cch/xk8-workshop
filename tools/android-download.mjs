// The same signed APK must survive a site rebuild on another machine. A new
// release comes from disk. Later rebuilds can reuse the verified public file.
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {SITE} from '../src/pages/site.js';

export const apk = {
  file: 'Cutaway-Garage-1.0.0-1.apk',
  sha256: 'caee224e9683424c04a70617b5ebdd3e6ca5f3fd3e805a436170fbff3e4ca545',
  version: '1.0.0',
  bytes: 4641113,
};

export function verifyApk(bytes) {
  if (bytes.length !== apk.bytes || createHash('sha256').update(bytes).digest('hex') !== apk.sha256) {
    throw new Error('Android download does not match the pinned release');
  }
}

export async function writeApk(dir) {
  let bytes;
  if (process.env.XK8_APK) bytes = readFileSync(process.env.XK8_APK);
  else {
    const response = await fetch(SITE + '/' + apk.file, {signal: AbortSignal.timeout(30000)});
    if (!response.ok) throw new Error('Cannot fetch the released APK. Set XK8_APK to its local path.');
    bytes = Buffer.from(await response.arrayBuffer());
  }
  verifyApk(bytes);
  writeFileSync(join(dir, apk.file), bytes);
}
