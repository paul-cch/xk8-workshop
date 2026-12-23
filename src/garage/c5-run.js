// The set speed stays put while the throttle is held. A gear change at speed
// moves that setting, so that the road speed stays continuous through a shift.
import {dec, pct, t} from '../i18n.js';
import {h, range} from '../ui/widgets.js';
import {driveFigures, rpmForSpeed} from './drive.js';

export function bikeControls(pack, page, start, change) {
  const {idleRpm, ratedRpm} = pack.engineMotion;
  let gear = page.gear ?? 0;
  const dial = h('output.dash-rpm', {for: 'g-rpm'});
  const bar = h('i.bar-fill');
  const dash = h('div.dash', [
    h('div.dash-top', [h('div.dash-rev', [dial, h('span.dash-unit', t('rpm'))]), h('div.g-play', start)]),
    h('div.bar', {'aria-hidden': 'true'}, bar),
    h('div.bar-scale', [h('span', '0'), h('span', t('{n} slider end', {n: ratedRpm}))]),
  ]);
  const rpm = range({label: t('Engine speed'), name: 'rpm', min: idleRpm, max: ratedRpm, step: 1,
    value: page.rpm ?? idleRpm, format: n => t('{n} rpm', {n}), onInput: () => { throttle.set(0); change(); }});
  rpm.input.id = 'g-rpm';
  const throttle = range({label: t('Accelerator'), name: 'throttle', min: 0, max: 100, format: pct, onInput: change});
  function release() {
    if (!throttle.get()) return;
    throttle.set(0);
    change();
  }
  throttle.input.addEventListener('pointerdown', e => throttle.input.setPointerCapture(e.pointerId));
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'keyup']) throttle.input.addEventListener(event, release);
  const speed = range({label: t('Road speed in gear|motorcycle'), name: 'speed', min: 0, max: 1, step: .1,
    format: n => !gear ? t('In neutral') : !page.running ? t('Engine off') : t('{n} mph', {n: dec(n)}),
    onInput: n => { throttle.set(0); rpm.set(rpmForSpeed(pack, n, gear)); change(); }});

  function revs() {
    return Math.round(rpm.get() + (ratedRpm - rpm.get()) * throttle.get() / 100);
  }
  function shift(next) {
    if (page.running && gear && next) {
      rpm.set(rpmForSpeed(pack, driveFigures(pack, revs(), gear).mph, next));
      throttle.set(0);
    }
    gear = next;
  }
  function show(running, figures) {
    if (!running) throttle.set(0);
    const value = running ? revs() : 0;
    dash.classList.toggle('is-off', !running);
    dial.value = value;
    bar.style.transform = 'scaleX(' + value / ratedRpm + ')';
    speed.input.disabled = !gear;
    speed.setRange(0, gear ? Math.ceil(driveFigures(pack, ratedRpm, gear).mph) : 1);
    speed.set(figures.mph);
  }
  return {dash, track: rpm.input, controls: [rpm, throttle, speed], shift, revs, show};
}
