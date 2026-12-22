import { FONTS } from '../config/fonts.js';
import { isOwnFont } from '../core/projectMedia.js';

const SAMPLE = 'Aa\u00e9';
const FIRST_FILE_ENDS = '\u00ff';
const settled = new Set();
const loading = new Map();

const JAPANESE = /[\u3000-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;
let japanese = null;

function japaneseLetters() {
  japanese ??= new Promise((resolve) => {
    const sheet = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'letters/japanese.css' });
    sheet.addEventListener('load', resolve);
    sheet.addEventListener('error', () => { sheet.remove(); japanese = null; resolve(); });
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

export function loadFont(id, text = '') {
  const key = keyFor(id, text);
  if (!loading.has(key)) {
    loading.set(key, (JAPANESE.test(text) ? japaneseLetters() : Promise.resolve()).then(() => document.fonts.load(fontCss(id, 20), SAMPLE + text)).catch(() => {}).then(() => { settled.add(key); }));
  }
  return loading.get(key);
}

export const fontReady = (id, text = '') => settled.has(keyFor(id, text));

export const loadProjectFonts = (project) => Promise.all(project.layers
  .filter((item) => item.kind === 'text').map((item) => loadFont(item.style.font, item.text)));
