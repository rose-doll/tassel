export const CREDITS = [
  { title: 'Transitions', by: 'The gl-transitions project and its contributors', about: 'Most of the transitions. They are shared under the MIT licence, except the page curl (BSD 3 Clause) and the picture viewer (BSD 2 Clause).',
    site: 'https://gl-transitions.com', files: [['MIT licence', './transitions/LICENSE-gl-transitions.txt'], ['Two BSD licences', './transitions/LICENSE-bsd.txt']] },
  { title: 'Video reading and writing', by: 'Mediabunny, by Vanilagy and contributors', about: 'Opens videos and writes the finished one. Used unchanged, under the Mozilla Public License 2.0.',
    site: 'https://github.com/Vanilagy/mediabunny', files: [['Mozilla Public License', './vendor/LICENSE-mediabunny.txt']] },
  { title: 'Sound on older iPhones', by: 'FFmpeg, packed by Mediabunny', about: 'Writes AAC sound where the phone cannot. It is the copy inside version 1.66.8 of Mediabunny\'s AAC encoder, whose source is at the Mediabunny address above. Used unchanged, under the GNU Lesser General Public License 2.1.',
    site: 'https://ffmpeg.org', files: [['GNU LGPL 2.1', './vendor/LICENSE-ffmpeg-LGPL-2.1.txt']] },
];

export const FONT_CREDIT = 'Fonts from Google Fonts, each shared by its designers under the SIL Open Font License or the Apache License 2.0.';
export const OWN_WORK = 'The drawings, icons, sounds, effects and everything else were made for Tassel.';

const APACHE_FONTS = new Set(['Chewy', 'Luckiest Guy', 'Permanent Marker', 'Rock Salt', 'Satisfy', 'Special Elite']);
export const fontLicence = (family) => `./fonts/${family.toLowerCase().replaceAll(' ', '-')}-${APACHE_FONTS.has(family) ? 'APACHE' : 'OFL'}.txt`;
