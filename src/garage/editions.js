// Keep the original IDs stable so a richer catalogue can still read existing progress and links.
import miniJobs from '../../data/r50-jobs.json' with {type: 'json'};
import carreraJobs from '../../data/996-jobs.json' with {type: 'json'};
import miniSpecs from '../../data/r50-specs.json' with {type: 'json'};
import carreraSpecs from '../../data/996-specs.json' with {type: 'json'};
import miniTutorials from '../../data/r50-tutorials.json' with {type: 'json'};
import carreraTutorials from '../../data/996-tutorials.json' with {type: 'json'};

const supplements = {r50: [miniJobs, miniSpecs, miniTutorials], '996': [carreraJobs, carreraSpecs, carreraTutorials]};

export function enrich(pack) {
  const [tasks, figures, media] = supplements[pack.id];
  const jobs = [...pack.jobs, ...tasks.jobs].map((job) => ({
    ...job, tutorials: [...job.tutorials, ...(media.links[job.id] ?? [])],
  }));
  return {...pack, jobs, tutorials: [...pack.tutorials, ...media.tutorials],
    torques: figures.torques, fluids: figures.fluids, numbers: figures.numbers,
    sources: {...pack.sources, ...figures.sources, ...tasks.sources, ...media.sources},
    gaps: [...pack.gaps, ...figures.gaps, ...tasks.gaps]};
}
