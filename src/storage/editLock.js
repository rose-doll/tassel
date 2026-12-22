const NAME = 'tassel-edit-';
const ANY_EDIT = 'tassel-any-edit';

export function holdEdit(id) {
  if (!navigator.locks) return Promise.resolve(async () => {});
  return new Promise((resolve) => {
    const finished = navigator.locks.request(ANY_EDIT, { mode: 'shared' },
      () => navigator.locks.request(`${NAME}${id}`, { ifAvailable: true }, (lock) => {
        if (!lock) { resolve(null); return null; }
        return new Promise((free) => { resolve(() => { free(); return finished; }); });
      })).catch(() => resolve(async () => {}));
  });
}

export async function whileNoEditIsOpen(tidy) {
  await navigator.locks?.request(ANY_EDIT, { ifAvailable: true }, (lock) => (lock ? tidy() : null));
}
