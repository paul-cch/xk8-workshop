import {h} from '../ui/widgets.js';
import {t} from '../i18n.js';
import {carKey, packs} from './catalogue.js';

const cars = [{id: 'x100', name: 'XK8/XKR', series: 'X100', years: '1997–2006'}, ...packs];
// Small side profiles in the picker. The drawings use a shared baseline.
const profiles = {
  x100: ['#307058', 'M3 28L5 21L24 17Q35 7 54 9Q64 9 78 18Q110 20 117 26L117 31H3Z', 'M31 17Q48 2 72 18Z', 24, 94],
  r50: ['#c0232c', 'M14 31V20L18 8Q31 6 75 8L85 18L102 21L107 30L104 32Z', 'M20 10H44V18H19ZM47 10H73L81 18H47Z', 30, 91],
  '996': ['#36689c', 'M3 30L7 21Q21 20 41 10Q58 2 78 17L106 21Q111 17 116 29L114 32H5Z', 'M32 18Q55 1 73 18Z', 25, 93],
};
function profile(id) {
  const [color, body, glass, ...axles] = profiles[id];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 120 42');
  svg.setAttribute('aria-hidden', 'true');
  const draw = (tag, attrs) => {
    const el = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    svg.append(el);
  };
  draw('path', {d: body, fill: color});
  draw('path', {d: glass, fill: '#dce5ec'});
  for (const cx of axles) {
    draw('circle', {cx, cy: 30, r: 9, fill: '#252931', stroke: '#999'});
    draw('circle', {cx, cy: 30, r: 5, fill: '#c8cdd4'});
  }
  return svg;
}

export function chooser(app) {
  const current = app.pack?.id ?? 'x100';
  async function switchTo(id) {
    const next = new URL(location.href);
    next.hash = '';
    next.searchParams.set('car', id);
    // Wait for outstanding Preferences writes (including the last checked step) before destroying the WebView document.
    try { await app.storage.setItem(carKey, id); } catch { /* a query still selects the car for this session */ }
    // A Jaguar link opened on a garage URL can retain the same query. Force a fresh document in that case too.
    if (next.search === location.search) {
      history.replaceState(null, '', next.href);
      location.reload();
    } else location.replace(next.href);
  }
  return h('div.car-choices', {role: 'group', 'aria-label': t('Your car')}, cars.map(({id, name, series, years}) =>
    h('button', {type: 'button', dataset: {car: id}, 'aria-pressed': String(id === current), disabled: id === current,
      onclick: () => switchTo(id)}, [profile(id), h('strong', name), h('span', series), h('span', years)])));
}
