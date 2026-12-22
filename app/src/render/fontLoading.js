import { FONTS } from '../config/fonts.js';
import { isOwnFont } from '../core/projectMedia.js';
import { createSignal } from '../state/changeSignal.js';

const SAMPLE = 'Aa\u00e9';
const FIRST_FILE_ENDS = '\u00ff';
const settled = new Set();
const loading = new Map();
export const fontTrouble = createSignal();

const JAPANESE = /[\u3000-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;
let japanese = null;

function japaneseLetters() {
  japanese ??= new Promise((resolve) => {
    const sheet = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'letters/japanese.css' });
    sheet.addEventListener('load', () => resolve(true));
    sheet.addEventListener('error', () => { sheet.remove(); japanese = null; resolve(false); });
    document.head.append(sheet);
  });
  return japanese;
}

const ownFaces = new Map();

export async function openOwnFont(id, blob) {
  if (ownFaces.has(id)) return;
  const face = await new FontFace(id, await blob.arrayBuffer()).load();
  if (!isOwnFont(id)) return;
  document.fonts.add(face);
  ownFaces.set(id, face);
}

export const fontCss = (id, pixels) => (isOwnFont(id) ? `400 ${pixels}px "${id}", sans-serif` : (FONTS.find((font) => font.id === id) ?? FONTS[0]).css.replace('1px', `${pixels}px`));

const keyFor = (id, text) => `${id}|${[...new Set(text)].filter((letter) => letter > FIRST_FILE_ENDS).sort().join('')}`;

async function fetchLetters(id, text) {
  const complete = !JAPANESE.test(text) || await japaneseLetters();
  await document.fonts.load(fontCss(id, 20), SAMPLE + text);
  if (!complete || (isOwnFont(id) && !ownFaces.has(id))) throw new Error(`Some letters of the font ${id} did not load`);
}

export function loadFont(id, text = '') {
  const key = keyFor(id, text);
  if (!loading.has(key)) {
    loading.set(key, fetchLetters(id, text).then(() => { settled.add(key); }, (error) => {
      console.warn(error);
      settled.add(key);
      fontTrouble.notify(id);
    }));
  }
  return loading.get(key);
}

export const fontReady = (id, text = '') => settled.has(keyFor(id, text));

export const loadProjectFonts = (project) => Promise.all(project.layers
  .filter((item) => item.kind === 'text').map((item) => loadFont(item.style.font, item.text)));
