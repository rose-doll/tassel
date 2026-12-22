const MIT = { label: 'MIT', href: './transitions/LICENSE-gl-transitions.txt' };
const BSD = { label: 'BSD', href: './transitions/LICENSE-bsd.txt' };

export const CREDITS = [
  { id: 'transitions', name: 'gl-transitions', site: 'https://gl-transitions.com', licences: [MIT, BSD] },
  { id: 'video', name: 'Mediabunny', site: 'https://github.com/Vanilagy/mediabunny', licences: [{ label: 'Mozilla Public License 2.0', href: './vendor/LICENSE-mediabunny.txt' }] },
  { id: 'sound', name: 'FFmpeg, in Mediabunny AAC encoder 1.66.8', site: 'https://ffmpeg.org', licences: [{ label: 'GNU LGPL 2.1', href: './vendor/LICENSE-ffmpeg-LGPL-2.1.txt' }] },
];

export const APP_FONT = 'Zen Kaku Gothic New';
export const OWN_WORK = 'Everything else was made for Tassel.';

const APACHE_FONTS = new Set(['Chewy', 'Luckiest Guy', 'Permanent Marker', 'Rock Salt', 'Satisfy', 'Special Elite']);
export const FONT_LICENCES = [
  { label: 'Fonts, SIL Open Font License', covers: (family) => !APACHE_FONTS.has(family) },
  { label: 'Fonts, Apache License 2.0', covers: (family) => APACHE_FONTS.has(family) },
];
export const fontLicence = (family) => `./fonts/${family.toLowerCase().replaceAll(' ', '-')}-${APACHE_FONTS.has(family) ? 'APACHE' : 'OFL'}.txt`;
