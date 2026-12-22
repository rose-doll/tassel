import { findTransition } from '../config/transitions.js';

const ADDRESS = new URL('../../transitions/collection.json', import.meta.url);

let byId = new Map();
let loading = null;

export function loadTransitions() {
  loading ??= fetch(ADDRESS).then(async (answer) => {
    if (!answer.ok) throw new Error(`Transitions did not load (${answer.status})`);
    const collection = await answer.json();
    byId = new Map(collection.transitions.map((transition) => [transition.id, transition]));
    return collection;
  }).catch((error) => { loading = null; throw error; });
  return loading;
}

export const collectedTransition = (id) => byId.get(id);

export async function readyTransitions(project) {
  if (project.clips.some(({ transition }) => transition && !findTransition(transition.type))) await loadTransitions();
}
