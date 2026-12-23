import {N, t, fold, fixed} from '../i18n.js';
import {h, fill, seg} from '../ui/widgets.js';
import {partLabel, parentPart, partQuery, words} from './catalogue.js';

const sections = {torques: N('Tightening torques'), fluids: N('Fluids'), numbers: N('Part numbers')};

// Keep the factory notation intact. A plain value can also be displayed in pound-feet.
// A tolerance, range, angle or multi-stage instruction needs to stay together in its original units.
export function converted(value, units) {
  const hit = /^(\d+(?:[.,]\d+)?)\s*Nm$/.exec(value.trim());
  return units === 'lbft' && hit ? fixed(Number(hit[1].replace(',', '.')) * 0.737562149, 2) + ' ' + 'lb ft' + ' · ' + value : value;
}

export function reference({pack, store}, go, source, shopping) {
  const label = (id) => partLabel(pack, id);
  const title = (key) => t(sections[key]);
  const value = (row, key) => key === 'torques' ? converted(words(row.value), store.get().units) : words(row.value);
  const scope = () => h('p.g-hint', pack.id === 'c5'
    ? t('Check the frame number, part number and manual for your motorcycle. The earlier Classic workshop tables may differ from your model. Confirm the fastener and tightening sequence before use.')
    : pack.id === '996'
    ? t('Check your VIN and gearbox. The archived figures cover the 1999 Carrera 3.4. Confirm superseded numbers, new fasteners and the full tightening sequence before use.')
    : t('Check your VIN and gearbox. The archived figures cover the 2004 Cooper W10. Confirm superseded numbers, new fasteners and the full tightening sequence before use.'));
  const matched = (rows, id) => rows.filter((r) => r.part === id || parentPart(r.part, pack) === id);
  const entry = (row, key) => h('div.g-spec', {dataset: {ref: row.id}}, [
    h('h3', words(row.title)), h('strong', value(row, key)), row.note && h('p', words(row.note)),
    source(row), h('div.g-inline', [
      h('button.btn', {type: 'button', onclick: () => go('parts', row.part)}, label(row.part) + ' ›'),
      key === 'numbers' && shopping.part(row),
    ]),
  ]);
  function related(id) {
    const groups = Object.keys(sections).map((key) => [key, matched(pack[key], id)]).filter(([, rows]) => rows.length);
    return groups.length > 0 && [scope(), groups.map(([key, rows]) =>
      h('details.g-box', [h('summary', [title(key), ' · ', rows.length]), rows.map((r) => entry(r, key))]))];
  }
  function catalogue(overview, selected) {
    const area = h('div');
    const options = [{value: 'overview', label: t('Overview')},
      ...Object.keys(sections).map((key) => ({value: key, label: title(key)}))];
    const filters = seg({label: t('Specs'), value: 'overview', className: 'seg-wide', options, onChange: (key) => {
      if (key === 'overview') { fill(area, overview()); return; }
      const output = h('div');
      const input = h('input.g-search', {type: 'search', placeholder: title(key), 'aria-label': title(key), oninput: update});
      function update() {
        const normalise = key === 'numbers' ? partQuery : (s) => fold(s).replace(/\s+/g, '');
        const query = normalise(input.value);
        const rows = pack[key].filter((r) => normalise([words(r.title), value(r, key), label(r.part), words(r.note)].join(' ')).includes(query));
        fill(output, rows.length ? rows.map((r) => entry(r, key)) : h('p', {role: 'status'}, t('No matches')));
      }
      const hit = pack[key].find((x) => x.id === selected);
      if (hit) input.value = words(hit.title);
      update();
      fill(area, input, scope(), output);
    }});
    filters.classList.add('g-filters');
    const key = selected && Object.keys(sections).find((k) => pack[k].some((x) => x.id === selected));
    if (key) filters.querySelector('[data-v="' + key + '"]').click();
    else fill(area, overview());
    return [filters, area];
  }
  return {catalogue, related};
}
