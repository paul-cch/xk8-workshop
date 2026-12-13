import {t} from '../i18n.js';
import {h, fill, toast} from '../ui/widgets.js';
import {words} from './catalogue.js';
import {serviceKey} from './routes.js';

export async function maintenance(app) {
  const {pack, storage} = app;
  let records = {}, writable = true;
  let pending = Promise.resolve();
  try {
    records = JSON.parse(await storage.getItem(serviceKey(pack.id)) ?? '{}');
    if (!records || Array.isArray(records) || typeof records !== 'object') { records = {}; writable = false; }
  } catch { writable = false; }
  return () => [h('h2', t('Service record')), h('p.g-hint', words(pack.serviceScope)),
    !writable && h('p', {role: 'status'}, t('Could not load progress. Reopen the app to edit this checklist.')),
    pack.service.map((task) => {
      const saved = records[task.id];
      const status = h('span', {role: 'status'});
      const changed = () => fill(status);
      const date = h('input', {type: 'date', value: typeof saved?.date === 'string' ? saved.date : '', disabled: !writable, oninput: changed});
      const miles = h('input', {type: 'number', min: 0, max: Number.MAX_SAFE_INTEGER, step: 1, inputmode: 'numeric', value: Number.isSafeInteger(saved?.miles) ? String(saved.miles) : '', disabled: !writable, oninput: changed});
      const save = h('button.btn', {type: 'submit', disabled: !writable}, t('Save'));
      const form = h('form.g-service', {onsubmit: async (e) => {
        e.preventDefault();
        if (!writable || !form.reportValidity()) return;
        save.disabled = true;
        const entry = {date: date.value, miles: miles.value === '' ? null : Number(miles.value)};
        fill(status);
        // Different forms can save while the native preferences bridge is still writing.
        pending = pending.then(async () => {
          const next = {...records, [task.id]: entry};
          try { await storage.setItem(serviceKey(pack.id), JSON.stringify(next)); records = next; fill(status, t('Saved')); }
          catch { toast(t('Progress could not be saved on this device.')); }
          finally { save.disabled = false; }
        });
        await pending;
      }}, [h('h3', words(task.title)), h('p', words(task.interval)),
        h('label', [t('Last completed'), date]), h('label', [t('Odometer in miles'), miles]), save, status]);
      return form;
    }), h('a.g-source', {href: pack.sources['service-book'].url, target: '_blank', rel: 'noopener noreferrer'}, pack.sources['service-book'].title)];
}

export function diagnostics(pack) {
  const list = h('div'), status = h('p.g-hint', {role: 'status'});
  let limit = 40;
  const more = h('button.btn', {type: 'button', onclick: () => { limit += 40; update(); }}, t('Show more'));
  function update() {
    const query = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const matches = pack.diagnostics.filter((x) => x.code.includes(query));
    fill(status, t('Showing {n} of {total}', {n: Math.min(limit, matches.length), total: matches.length}));
    fill(list, matches.slice(0, limit).map((x) => h('a.g-tutorial', {href: x.url, target: '_blank', rel: 'noopener noreferrer'}, x.code)));
    more.hidden = limit >= matches.length;
  }
  const input = h('input.g-search', {type: 'search', 'aria-label': t('Search fault codes'), placeholder: 'P0301', oninput: () => { limit = 40; update(); }});
  update();
  return [h('h2', t('Fault code references')), h('p.g-hint', t('Archived {year} reference. Confirm the engine and control unit. A code is a starting point for testing, not a diagnosis. The linked procedures require an internet connection.', {year: pack.referenceYear})), input, status, list, more];
}
