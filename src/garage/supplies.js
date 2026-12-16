import {t} from '../i18n.js';
import {h, fill, toast} from '../ui/widgets.js';
import {words} from './catalogue.js';
import {shareCard} from '../mobile.js';
import {listKey} from './routes.js';

// Keep selected catalogue ids and tool references so the list can switch languages offline.
export async function supplies({pack, storage}) {
  const key = listKey(pack.id);
  const entries = new Map();
  for (const part of pack.numbers) entries.set('part/' + part.id, () => words(part.title) + ' · ' + words(part.value));
  const toolIds = (job) => job.tools.map((tool) => 'tool/' + tool.id);
  for (const job of pack.jobs) for (const tool of job.tools) entries.set('tool/' + tool.id, () => words(tool.text));
  // The original list stored the entire English label. Its slug is the permanent ID
  // assigned to that tool in the first catalogue, even after a wording change.
  function migrate(item) {
    if (!item.id.startsWith('tool/') || entries.has(item.id)) return item;
    const id = 'tool/' + item.id.slice(5).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return entries.has(id) ? {...item, id} : item;
  }
  let items = [], writable = true;
  try {
    const saved = JSON.parse(await storage.getItem(key) ?? '[]');
    if (Array.isArray(saved) && saved.every((s) => s && typeof s.id === 'string' && typeof s.done === 'boolean')) items = saved.map(migrate);
    else writable = false;
  } catch { writable = false; }
  const title = (s) => entries.get(s.id)?.() ?? s.id.replace(/^note\//, '');
  const has = (id) => items.some((s) => s.id === id);
  async function save(next) {
    const previous = items;
    items = next;
    try { await storage.setItem(key, JSON.stringify(next)); return true; }
    catch {
      if (items === next) items = previous;
      toast(t('Progress could not be saved on this device.'));
      return false;
    }
  }
  const add = (ids) => save([...items, ...[...new Set(ids)].filter((id) => !has(id)).map((id) => ({id, done: false}))]);
  function addButton(ids, label) {
    if (!ids.length) return null;
    const btn = h('button.btn.g-add', {type: 'button', onclick: async () => {
      btn.disabled = true;
      await add(ids);
      refresh();
    }});
    function refresh() {
      const added = ids.every(has);
      btn.disabled = !writable || added;
      fill(btn, added ? t('On the list') : label);
    }
    refresh();
    return btn;
  }
  function list() {
    const field = h('input.g-search', {type: 'text', required: true, maxlength: 150, disabled: !writable,
      'aria-label': t('Part or tool'), placeholder: t('Part or tool')});
    const rows = h('div');
    const pdf = h('button.btn', {type: 'button', onclick: async () => {
      try {
        await shareCard(h('article.ws-card', [h('h1', [pack.name, ' · ', t('Shopping list')]),
          h('ul', items.map((s) => h('li', [(s.done ? '[x] ' : '[  ] '), title(s)])))]));
      } catch { toast(t('Could not share the job card.')); }
    }}, t('Share PDF'));
    function paint() {
      pdf.hidden = items.length === 0;
      fill(rows, items.map((s) => h('div.g-supply', [
        h('label.g-step', [h('input', {type: 'checkbox', checked: s.done, disabled: !writable, onchange: async (e) => {
          const done = e.target.checked;
          if (!await save(items.map((r) => r.id === s.id ? {...r, done} : r))) paint();
        }}), h('span', title(s))]),
        h('button.btn', {type: 'button', disabled: !writable, 'aria-label': t('Remove') + ' · ' + title(s),
          onclick: async () => { await save(items.filter((r) => r.id !== s.id)); paint(); }}, '×'),
      ])));
    }
    paint();
    const form = h('form.g-inline', {onsubmit: async (e) => {
      e.preventDefault();
      if (!writable || !field.value.trim()) return;
      if (await add(['note/' + field.value.trim()])) { field.value = ''; paint(); }
    }}, [field, h('button.btn', {type: 'submit', disabled: !writable}, t('Add'))]);
    return [h('div.g-tools', [h('h2', t('Shopping list')), pdf]), form,
      !writable && h('p', {role: 'status'}, t('Could not load the list. Reopen the app before editing it.')),
      h('p.g-hint', t('Add tools from a job or part numbers from Specs. Confirm fitment before ordering.')), rows];
  }
  return {list, tools: (job) => addButton(toolIds(job), t('Add tools to list')),
    part: (row) => addButton(['part/' + row.id], t('Add to shopping list'))};
}
