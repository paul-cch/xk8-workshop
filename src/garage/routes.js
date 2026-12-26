// Keep route and preference names independent of the renderer and the Jaguar data loader.
export const garageIds = ['r50', '996', 'c5'];
export const carKey = 'xk8-workshop-car';
export const checkKey = (id) => 'xk8-workshop-checks-' + id;

export function garagePath(hash) {
  const [root, id, tab, item, step] = hash.split('?')[0].split('/').slice(1);
  return root === 'garage' && garageIds.includes(id) ? {id, tab, item, step} : null;
}

export const serviceKey = (id) => 'xk8-workshop-service-' + id;
export const listKey = (id) => 'xk8-workshop-supplies-' + id;
