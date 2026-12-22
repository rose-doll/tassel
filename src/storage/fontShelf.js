import { newId } from '../core/projectModel.js';
import { OWN_FONT } from '../core/projectMedia.js';
import { projectDatabase } from './projectDatabase.js';

const tidyName = (fileName) => fileName.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ').trim().slice(0, 40) || 'My font';

export const fontShelf = {
  list: async () => (await projectDatabase.listMedia(OWN_FONT)).sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0)),
  async add(file) {
    const record = { id: `${OWN_FONT}${newId()}`, name: tidyName(file.name), blob: file, addedAt: Date.now() };
    await projectDatabase.saveMedia(record);
    return record;
  },
  async remove(id) {
    const using = (await projectDatabase.listProjects()).filter((project) => project.media?.[id]).map(({ name }) => name);
    if (!using.length) await projectDatabase.deleteMedia(id);
    return using;
  },
};
