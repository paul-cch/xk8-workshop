// Assemble the extra workshops at build time. The app reads only the selected car's file.
import mini from '../data/mini.json' with {type: 'json'};
import porsche from '../data/porsche.json' with {type: 'json'};
import miniDiagnosis from '../data/r50-diagnosis.json' with {type: 'json'};
import carreraDiagnosis from '../data/996-diagnosis.json' with {type: 'json'};
import planning from '../data/garage-planning.json' with {type: 'json'};
import miniJobs from '../data/r50-jobs.json' with {type: 'json'};
import carreraJobs from '../data/996-jobs.json' with {type: 'json'};
import miniSpecs from '../data/r50-specs.json' with {type: 'json'};
import carreraSpecs from '../data/996-specs.json' with {type: 'json'};
import miniTutorials from '../data/r50-tutorials.json' with {type: 'json'};
import carreraTutorials from '../data/996-tutorials.json' with {type: 'json'};

import classic from '../data/c5.json' with {type: 'json'};
import classicJobs from '../data/c5-jobs.json' with {type: 'json'};
import classicMedia from '../data/c5-tutorials.json' with {type: 'json'};
import classicSpecs from '../data/c5-specs.json' with {type: 'json'};
import classicDiagnosis from '../data/c5-diagnosis.json' with {type: 'json'};
import engine from '../data/c5-engine.json' with {type: 'json'};
import chassis from '../data/c5-chassis.json' with {type: 'json'};
import electrics from '../data/c5-electrics.json' with {type: 'json'};
import engineNotes from '../data/c5-engine-notes.json' with {type: 'json'};
import chassisNotes from '../data/c5-chassis-notes.json' with {type: 'json'};
import electricsNotes from '../data/c5-electrics-notes.json' with {type: 'json'};

// One definition per selectable item. Keep the motorcycle data out of the other catalogues.
const parts = {};
const notes = {...engineNotes, ...chassisNotes, ...electricsNotes};
for (const [area, entries] of Object.entries({engine, chassis, electrics})) {
  for (const [id, [parent, en, fr, travel, moving = false]] of Object.entries(entries)) {
    if (parts[id]) throw Error('Duplicate C5 part ' + id);
    if (!notes[id]) throw Error('Missing C5 description ' + id);
    parts[id] = {area, parent, name: [en, fr], travel, moving, note: notes[id]};
  }
}

export const packs = [
  enrich(mini, miniJobs, miniSpecs, miniTutorials, miniDiagnosis),
  enrich(porsche, carreraJobs, carreraSpecs, carreraTutorials, carreraDiagnosis),
  enrich({...classic, parts}, classicJobs, classicSpecs, classicMedia, classicDiagnosis),
];

function enrich(pack, tasks, figures, media, diagnosis) {
  const plan = pack.plan ?? {...planning[pack.id], vinRules: planning.vin, sources: planning.sources,
    inspection: [...planning.common, ...planning[pack.id].inspection]};
  const jobs = [...pack.jobs, ...tasks.jobs].map((job) => ({
    ...job, tutorials: [...job.tutorials, ...(media.links[job.id] ?? [])],
  }));
  return {...pack, jobs, plan, diagnosis, tutorials: [...pack.tutorials, ...media.tutorials],
    torques: figures.torques, fluids: figures.fluids, numbers: figures.numbers,
    sources: {...pack.sources, ...figures.sources, ...tasks.sources, ...media.sources},
    gaps: [...pack.gaps, ...figures.gaps, ...tasks.gaps]};
}
