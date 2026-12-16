// Assemble the two extra workshops at build time. The app reads only the selected car's file.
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

export const packs = [
  enrich(mini, miniJobs, miniSpecs, miniTutorials, miniDiagnosis),
  enrich(porsche, carreraJobs, carreraSpecs, carreraTutorials, carreraDiagnosis),
];

function enrich(pack, tasks, figures, media, diagnosis) {
  const plan = {...planning[pack.id], vinRules: planning.vin, sources: planning.sources};
  plan.inspection = [...planning.common, ...plan.inspection];
  const jobs = [...pack.jobs, ...tasks.jobs].map((job) => ({
    ...job, tutorials: [...job.tutorials, ...(media.links[job.id] ?? [])],
  }));
  return {...pack, jobs, plan, diagnosis, tutorials: [...pack.tutorials, ...media.tutorials],
    torques: figures.torques, fluids: figures.fluids, numbers: figures.numbers,
    sources: {...pack.sources, ...figures.sources, ...tasks.sources, ...media.sources},
    gaps: [...pack.gaps, ...figures.gaps, ...tasks.gaps]};
}
