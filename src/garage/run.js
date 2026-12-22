import {N, dec, fixed, pct, t} from '../i18n.js';
import {fill, h, seg, toggle} from '../ui/widgets.js';
import {STROKES, strokeName} from '../sim/kin.js';
import {driveFigures} from './drive.js';
import {bikeControls} from './c5-run.js';
import {words} from './catalogue.js';

const strokes = {
  power: [N('Power stroke'), N('Expanding gas pushes the piston away from the cylinder head.')],
  exhaust: [N('Exhaust'), N('The piston returns towards the head and pushes burnt gas out.')],
  inlet: [N('Intake stroke'), N('The inlet valves open and the moving piston draws in a fresh charge.')],
  compression: [N('Compression stroke'), N('The piston compresses the charge before ignition.')],
};

export function runPanel(pack, viewer, source, page) {
  const {transmission: box, engineMotion} = pack;
  const bike = pack.id === 'c5' && !!viewer;
  let {mode = 'engine', gear = bike ? 0 : 1, detail = false, scale = 1 / 40, running = false} = page;
  const dial = h('output.g-revs', {for: 'g-rpm'});
  const metrics = h('dl.g-gauges');
  const row = (title, value) => h('div', [h('dt', title), h('dd', value)]);
  const start = h('button.btn.g-primary', {type: 'button', onclick: () => { running = !running; update(); }});
  const controls = bike && bikeControls(pack, page, start, () => { running = true; update(); });
  const track = controls ? controls.track : h('input', {id: 'g-rpm', type: 'range', min: engineMotion.idleRpm ?? 800, max: engineMotion.ratedRpm ?? 6000, step: 50, value: page.rpm ?? 1500, oninput: update});
  const sound = bike && window.AudioContext && toggle({
    label: t('Engine sound'), on: page.sound, onChange: (on) => {
      page.sound = on;
      viewer.enableSound(on);
      if (on) { running = true; update(); }
    },
  });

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
      note.textContent = now === 'inlet' && pack.id === 'c5'
        ? t('The inlet valve opens and the moving piston draws in a fresh charge.') : t(strokes[now][1]);
    }
    if (running) raf = requestAnimationFrame(() => { if (cycle.isConnected) readCycle(); });
  }
  const slider = (title, value = 0) => h('input', {type: 'range', min: -100, max: 100, step: 1, value,
    'aria-label': title, oninput: update});
  const steer = slider(t('Steering'), page.steer), travel = slider(bike ? t('Front suspension') : t('Suspension travel'), page.travel);
  const rear = bike && slider(t('Rear suspension'), page.rearTravel);
  const steering = h('output'), frontTravel = h('output'), rearTravel = h('output');
  const caption = (left, right) => h('div.g-axis', [h('span', left), h('span', right)]);
  const chassis = h('section.g-chassis', [
    h('h3', [t('Steering'), bike && [' · ', steering]]), steer, caption(t('Left'), t('Right')),
    h('h3', bike ? [t('Front suspension'), ' · ', frontTravel] : t('Suspension travel')), travel, caption(t('Rebound'), t('Compression|suspension')),
    bike && [h('h3', [t('Rear suspension'), ' · ', rearTravel]), rear, caption(t('Rebound'), t('Compression|suspension'))],
    h('button.btn', {type: 'button', onclick: () => { steer.value = travel.value = '0'; if (rear) rear.value = '0'; update(); }}, t('Centre controls')),
    h('p.g-hint', t('Illustrative movement. Steering angles and suspension travel are approximate.')),
  ]);
  const content = h('div');
  function update() {
    cancelAnimationFrame(raf);
    Object.assign(page, {mode, detail, gear, scale, running, rpm: +track.value, steer: +steer.value, travel: +travel.value});
    if (mode === 'chassis') {
      if (bike) {
        page.rearTravel = +rear.value;
        steering.value = page.steer ? t(page.steer < 0 ? '{n} of lock left' : '{n} of lock right', {n: pct(Math.abs(page.steer))}) : t('Straight');
        frontTravel.value = pct(page.travel);
        rearTravel.value = pct(page.rearTravel);
      }
      viewer.chassis(page.steer / 100, page.travel / 100, bike ? page.rearTravel / 100 : undefined);
      return;
    }
    const rpm = bike ? (running ? controls.revs() : 0) : Number(track.value);
    const figures = driveFigures(pack, rpm, gear);
    if (bike) controls.show(running, figures);
    const focus = detail ? (mode === 'engine' ? 'timing' : 'chains') : mode;
    viewer?.run(running ? rpm : 0, focus, figures.wheelRpm, scale);
    if (viewer && mode === 'engine' && !detail) readCycle();
    fill(start, running ? t('Stop|engine') : bike ? t('Start') : t('Start engine'));
    start.setAttribute('aria-pressed', String(running));
    if (!bike) fill(dial, rpm + ' ' + t('rpm'));
    fill(metrics, row(t('Road speed'), fixed(figures.mph, 1) + ' mph' + ' · ' + fixed(figures.kmh, 1) + ' km/h'),
      row(t('Average piston speed'), fixed(figures.piston, 2) + ' m/s'),
      bike && row(t('Camshafts'), t('{n} rpm', {n: dec(rpm / 2)})),
      row(t('Gear ratio'), gear === 0 ? t('Neutral') : [box.primary, figures.ratio, box.finalDrive].filter(Boolean).map((r) => dec(r)).join(' × ')));
  }
  const view = seg({label: t('View'), value: mode, className: 'seg-wide', options: [
    {value: 'engine', label: t('Engine')}, {value: 'drive', label: t('Drivetrain')}, {value: 'chassis', label: t('Chassis')},
  ], onChange: (v) => {
    detail = false;
    mode = v;
    if (mode === 'chassis') {
      running = page.sound = false;
      if (sound) sound.set(false);
    }
    draw();
  }});
  const gears = seg({label: t('Gear'), value: String(gear), className: 'seg-gear',
    options: [...(bike ? [{value: '0', label: 'N', aria: t('Neutral')}] : []),
      ...box.ratios.map((_, i) => ({value: String(i + 1), label: String(i + 1), aria: bike ? t('Gear {n}', {n: i + 1}) : undefined}))],
    onChange: (v) => { gear = Number(v); if (bike) controls.shift(gear); update(); }});
  const speed = seg({label: t('Playback speed'), value: String(1 / scale), className: 'seg-wide',
    options: (pack.id === 'c5' ? [80, 40, 20, 4, 1] : [80, 40, 20]).map((s) => ({value: String(s), label: s === 1 ? '1 ×' : '1/' + s + ' ×'})),
    onChange: (v) => { scale = 1 / Number(v); update(); }});
  const throttle = bike ? controls.controls : h('label.g-throttle', [t('Engine speed'), dial, track]);
  const ratios = h('details.g-box', [h('summary', t('Gear ratios')), h('dl.g-gauges', [
    box.primary && row(t('Primary drive'), dec(box.primary)),
    ...box.ratios.map((ratio, i) => row(String(i + 1), dec(ratio))),
    row(t(pack.id === 'c5' ? 'Final drive|motorcycle' : 'Final drive'), dec(box.finalDrive)),
    row(t('Bore and stroke'), dec(engineMotion.boreMm) + ' × ' + dec(engineMotion.strokeMm) + ' mm')]),
  h('p', words(pack.specs.find((s) => s.key === 'tyres').value)), source(box), source(engineMotion), source(pack.drivenTyre)]);
  function draw() {
    const engine = mode === 'engine';
    if (bike) viewer.cutaway(engine && !detail && !!page.cut);
    const section = bike && engine && toggle({
      label: t('Cut the engine open'), className: 'g-cut', on: !detail && !!page.cut,
      onChange: (on) => {
        page.cut = on;
        detail = false;
        draw();
      },
    });
    const isolate = bike && toggle({
      label: engine ? t('Just the valve gear') : t('Just the chains'), on: detail,
      onChange: (on) => {
        detail = on;
        if (on) {
          running = true;
          scale = 1 / 40;
          speed.set('40');
        }
        draw();
      },
    });
    fill(content, mode === 'chassis' ? chassis : [
      bike ? [controls.dash, h('div.run-btns', [isolate, section || sound])] : viewer && h('div.g-play', start),
      detail && h('p.g-hint', engine ? t('The crankshaft drives the cams. Follow the pushrods to see the rockers open each valve.')
        : t('The primary chain turns the clutch. Select a gear to drive the rear wheel through the second chain.')),
      viewer && engine && !detail && cycle, !bike && throttle,
      h('h3', [t('Gear'), ' · ', box.name]), gears,
      bike && throttle, metrics, viewer && [h('h3', t('Playback speed')), speed],
      bike && engine && sound && h('div.g-play', sound),
      h('p.g-hint', pack.id === 'c5' ? t('Road speed assumes no slip or tyre deformation. The synthesised engine sound follows the playback speed.')
        : t('Calculated for the manual gearbox and tyre size shown. The animation is slowed down. Road speed assumes no slip or tyre deformation.')),
      ratios,
    ]);
    update();
  }
  draw();
  return [h('h2', words(pack.specs.find((s) => s.key === 'layout').value)), viewer && h('div.g-play', view), content];
}
