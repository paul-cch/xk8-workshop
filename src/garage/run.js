import {N, dec, fixed, t} from '../i18n.js';
import {fill, h, seg} from '../ui/widgets.js';
import {STROKES, strokeName} from '../sim/kin.js';
import {driveFigures} from './drive.js';
import {words} from './catalogue.js';

const strokes = {
  power: [N('Power stroke'), N('Expanding gas pushes the piston away from the cylinder head.')],
  exhaust: [N('Exhaust'), N('The piston returns towards the head and pushes burnt gas out.')],
  inlet: [N('Intake stroke'), N('The inlet valves open and the moving piston draws in a fresh charge.')],
  compression: [N('Compression stroke'), N('The piston compresses the charge before ignition.')],
};

export function runPanel(pack, viewer, source, page) {
  const {transmission: box, engineMotion} = pack;
  let {mode = 'engine', gear = 1, scale = 1 / 40, running = false} = page;
  const dial = h('output.g-revs', {for: 'g-rpm'});
  const metrics = h('dl.g-gauges');
  const row = (title, value) => h('div', [h('dt', title), h('dd', value)]);
  const track = h('input', {id: 'g-rpm', type: 'range', min: 800, max: 6000, step: 50, value: page.rpm ?? 1500, oninput: update});
  const start = h('button.btn.g-primary', {type: 'button', onclick: () => { running = !running; update(); }});

  // Read the actual crank position, including on slower phones. Scrubbing freezes the selected pose.
  let raf = 0, phase = '', shown = -1;
  const degrees = h('span');
  const note = h('p.g-hint');
  const scrub = h('input', {type: 'range', min: 0, max: 719, step: 1, 'aria-label': t('Crank angle'),
    oninput: () => seek(+scrub.value)});
  const phases = STROKES.map((id, i) => h('button.btn', {type: 'button', onclick: () => seek(i * 180 + 90)}, t(strokes[id][0])));
  const cycle = h('section.g-cycle', [h('div', [t('Highlighted piston'), degrees]), scrub, h('div', phases), note]);
  function seek(angle) {
    running = false;
    viewer.angle(angle);
    update();
  }
  function readCycle() {
    const angle = Math.floor(viewer.angle());
    if (shown !== angle || +scrub.value !== angle) {
      shown = angle;
      scrub.value = String(angle);
      degrees.textContent = angle + '°';
    }
    const now = strokeName(angle);
    if (now !== phase) {
      phase = now;
      phases.forEach((b, i) => b.setAttribute('aria-pressed', String(STROKES[i] === now)));
      note.textContent = t(strokes[now][1]);
    }
    if (running) raf = requestAnimationFrame(() => { if (cycle.isConnected) readCycle(); });
  }
  const slider = (title, value = 0) => h('input', {type: 'range', min: -100, max: 100, step: 1, value,
    'aria-label': title, oninput: update});
  const steer = slider(t('Steering'), page.steer), travel = slider(t('Suspension travel'), page.travel);
  const caption = (left, right) => h('div.g-axis', [h('span', left), h('span', right)]);
  const chassis = h('section.g-chassis', [
    h('h3', t('Steering')), steer, caption(t('Left'), t('Right')),
    h('h3', t('Suspension travel')), travel, caption(t('Rebound'), t('Compression|suspension')),
    h('button.btn', {type: 'button', onclick: () => { steer.value = travel.value = '0'; update(); }}, t('Centre controls')),
    h('p.g-hint', t('Illustrative movement. Steering angles and suspension travel are approximate.')),
  ]);
  const content = h('div');
  function update() {
    cancelAnimationFrame(raf);
    Object.assign(page, {mode, gear, scale, running, rpm: +track.value, steer: +steer.value, travel: +travel.value});
    if (mode === 'chassis') {
      viewer.chassis(+steer.value / 100, +travel.value / 100);
      return;
    }
    const rpm = Number(track.value);
    const figures = driveFigures(pack, rpm, gear);
    viewer?.run(running ? rpm : 0, mode, figures.wheelRpm, scale);
    if (viewer && mode === 'engine') readCycle();
    fill(start, running ? t('Stop|engine') : t('Start engine'));
    start.setAttribute('aria-pressed', String(running));
    fill(dial, rpm + ' ' + t('rpm'));
    fill(metrics, row(t('Road speed'), fixed(figures.mph, 1) + ' mph' + ' · ' + fixed(figures.kmh, 1) + ' km/h'),
      row(t('Average piston speed'), fixed(figures.piston, 2) + ' m/s'),
      row(t('Gear ratio'), dec(figures.ratio) + ' × ' + dec(box.finalDrive)));
  }
  const view = seg({label: t('View'), value: mode, className: 'seg-wide', options: [
    {value: 'engine', label: t('Engine')}, {value: 'drive', label: t('Drivetrain')}, {value: 'chassis', label: t('Chassis')},
  ], onChange: (v) => {
    mode = v;
    if (mode === 'chassis') running = false;
    draw();
  }});
  const gears = seg({label: t('Gear'), value: String(gear), className: 'seg-gear',
    options: box.ratios.map((_, i) => ({value: String(i + 1), label: String(i + 1)})),
    onChange: (v) => { gear = Number(v); update(); }});
  const speed = seg({label: t('Playback speed'), value: String(1 / scale), className: 'seg-wide',
    options: [80, 40, 20].map((s) => ({value: String(s), label: '1/' + s + ' ×'})),
    onChange: (v) => { scale = 1 / Number(v); update(); }});
  const throttle = h('label.g-throttle', [t('Engine speed'), dial, track]);
  const ratios = h('details.g-box', [h('summary', t('Gear ratios')), h('dl.g-gauges', [
    ...box.ratios.map((ratio, i) => row(String(i + 1), dec(ratio))),
    row(t('Final drive'), dec(box.finalDrive)),
    row(t('Bore and stroke'), dec(engineMotion.boreMm) + ' × ' + dec(engineMotion.strokeMm) + ' mm')]),
  h('p', words(pack.specs.find((s) => s.key === 'tyres').value)), source(box), source(engineMotion), source(pack.drivenTyre)]);
  function draw() {
    fill(content, mode === 'chassis' ? chassis : [
      viewer && h('div.g-play', start), viewer && mode === 'engine' && cycle, throttle,
      h('h3', [t('Gear'), ' · ', box.name]), gears,
      metrics, viewer && [h('h3', t('Playback speed')), speed],
      h('p.g-hint', t('Calculated for the manual gearbox and tyre size shown. The animation is slowed down. Road speed assumes no slip or tyre deformation.')),
      ratios,
    ]);
    update();
  }
  draw();
  return [h('h2', words(pack.specs.find((s) => s.key === 'layout').value)), viewer && h('div.g-play', view), content];
}
