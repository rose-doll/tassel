import { usedMediaIds } from '../core/projectMedia.js';
import { soundWindows } from '../core/soundPlan.js';
import { projectDatabase } from '../storage/projectDatabase.js';
import { createSignal } from '../state/changeSignal.js';
import { isBlankStrip, stripFromFootage } from './filmStrip.js';
import { beatsOf, importMedia, outlineOf } from './mediaImport.js';
import { createSoundShelf } from './soundShelf.js';

export function createMediaLibrary() {
  const loaded = new Map();
  const signal = createSignal();
  const mended = createSignal();
  let closed = false;
  const sounds = createSoundShelf((id) => loaded.get(id)?.audioBlob ?? null);

  function adopt(record) {
    loaded.set(record.id, { ...record, url: URL.createObjectURL(record.blob), picture: null });
  }

  async function mendStrips(project) {
    for (const details of Object.values(project.media)) {
      const entry = loaded.get(details.id);
      if (details.kind !== 'video' || !entry?.strip) continue;
      try {
        if (!(await isBlankStrip(entry.strip))) continue;
        const strip = await stripFromFootage(entry.blob, details);
        if (closed) return;
        entry.strip = strip;
        mended.notify(details.id);
        signal.notify(details.id);
      } catch (error) {
        console.warn('The small pictures of a clip could not be made again', error);
      }
      if (closed) return;
    }
  }

  return {
    subscribe: signal.subscribe,
    onStripMended: mended.subscribe,
    mendStrips,
    async open(project) {
      const missing = [];
      await Promise.all(Object.values(project.media).map(async (details) => {
        const record = await projectDatabase.loadMedia(details.id).catch(() => null);
        if (record) adopt(record); else missing.push(details.name);
      }));
      return missing;
    },
    async bring(id) {
      const record = loaded.has(id) ? null : await projectDatabase.loadMedia(id);
      if (record) adopt(record);
    },
    async add(file, options) {
      const { details, record } = await importMedia(file, options);
      await projectDatabase.saveMedia(record);
      adopt(record);
      return details;
    },
    missingFrom(project) {
      const used = usedMediaIds(project);
      return Object.values(project.media).filter(({ id }) => used.has(id) && !loaded.has(id)).map(({ name }) => name);
    },
    async unreadableSoundsIn(project) {
      const heard = await sounds.load(soundWindows(project));
      return [...heard].filter(([id, stretches]) => loaded.has(id) && stretches.some(({ buffer, isPartial }) => !buffer || isPartial)).map(([id]) => project.media[id].name);
    },
    urlOf: (id) => loaded.get(id)?.url ?? null,
    blobOf: (id) => loaded.get(id)?.blob ?? null,
    stripOf: (id) => loaded.get(id)?.strip ?? null,
    pictureOf(id) {
      const entry = loaded.get(id);
      if (!entry) return null;
      if (!entry.picture) {
        entry.picture = new Image();
        entry.picture.src = entry.url;
        entry.picture.decode().then(() => signal.notify(id)).catch(() => {});
      }
      return entry.picture.complete && entry.picture.naturalWidth ? entry.picture : null;
    },
    async picturesReady(ids) {
      await Promise.all(ids.map((id) => {
        const entry = loaded.get(id);
        const decode = () => { this.pictureOf(id); return entry?.picture.decode(); };
        return decode()?.catch(() => { entry.picture = null; return decode(); }).catch(() => {});
      }));
    },
    soundOutline: (id) => outlineOf(loaded.get(id).audioBlob),
    findBeats: (id) => beatsOf(loaded.get(id).audioBlob),
    loadSounds: sounds.load,
    destroy() {
      closed = true;
      mended.clear();
      sounds.clear();
      loaded.forEach(({ url }) => URL.revokeObjectURL(url));
      loaded.clear();
      signal.clear();
    },
  };
}
