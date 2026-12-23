const TAG_HEADER = 10;
const TAG_HAS_FOOTER = 0x10;
const LOOK_WITHIN = 8192;
const LAYER_THREE = 1;
const MONO = 3;
const COUNTS_FRAMES = 1;
const KINDS = {
  3: { rates: [44100, 48000, 32000], samples: 1152, sideBytes: { mono: 17, stereo: 32 } },
  2: { rates: [22050, 24000, 16000], samples: 576, sideBytes: { mono: 9, stereo: 17 } },
  0: { rates: [11025, 12000, 8000], samples: 576, sideBytes: { mono: 9, stereo: 17 } },
};
const VBRI_AT = 36;
const VBRI_FRAMES_AT = 14;

const textAt = (view, at) => (at + 4 <= view.byteLength ? String.fromCharCode(...[0, 1, 2, 3].map((i) => view.getUint8(at + i))) : '');
const numberAt = (view, at) => (at + 4 <= view.byteLength ? view.getUint32(at) : 0);
const viewOf = async (file, from, length) => new DataView(await file.slice(from, from + length).arrayBuffer());

async function soundStart(file) {
  const view = await viewOf(file, 0, TAG_HEADER);
  if (view.byteLength < TAG_HEADER || !textAt(view, 0).startsWith('ID3')) return 0;
  const size = [6, 7, 8, 9].reduce((total, at) => total * 128 + (view.getUint8(at) & 127), 0);
  return size + TAG_HEADER * (view.getUint8(5) & TAG_HAS_FOOTER ? 2 : 1);
}

function framesFrom(view, at, { sideBytes }, isMono) {
  const xing = at + 4 + (isMono ? sideBytes.mono : sideBytes.stereo);
  if (['Xing', 'Info'].includes(textAt(view, xing)) && numberAt(view, xing + 4) & COUNTS_FRAMES) return numberAt(view, xing + 8);
  return textAt(view, at + VBRI_AT) === 'VBRI' ? numberAt(view, at + VBRI_AT + VBRI_FRAMES_AT) : 0;
}

export async function statedMp3Seconds(file) {
  const view = await viewOf(file, await soundStart(file), LOOK_WITHIN);
  for (let at = 0; at + 4 <= view.byteLength; at += 1) {
    const second = view.getUint8(at + 1);
    if (view.getUint8(at) !== 0xff || second < 0xe0) continue;
    const kind = KINDS[(second >> 3) & 3];
    const rate = kind?.rates[(view.getUint8(at + 2) >> 2) & 3];
    if (!rate || ((second >> 1) & 3) !== LAYER_THREE) continue;
    const frames = framesFrom(view, at, kind, view.getUint8(at + 3) >> 6 === MONO);
    if (frames) return (frames * kind.samples) / rate;
  }
  return 0;
}
