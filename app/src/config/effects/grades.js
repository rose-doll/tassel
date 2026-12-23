import { gradeShader, splashShader } from './gradeShader.js';

const AMOUNT = 0.8;
const FULL_WHEN_COLOUR_UNDER = 0.4;

const RECIPES = {
  everyday: [
    ['clear', 'Clear', 'clean sharp simple', { gamma: 0.94, contrast: 0.3, colour: 1.08 }],
    ['bright', 'Bright', 'light white day', { gamma: 0.76, contrast: 0.15, colour: 1.06 }],
    ['crisp', 'Crisp', 'contrast strong', { contrast: 0.7, colour: 1.05 }],
    ['fresh', 'Fresh', 'green clean spring', { gamma: 0.88, contrast: 0.2, colour: 1.2, dark: [0.82, 1.08, 1], light: [0.95, 1.06, 0.97] }],
    ['punchy', 'Punchy', 'vivid colourful colorful strong', { contrast: 0.5, colour: 1.4 }],
    ['rich', 'Rich', 'deep dark colour', { gamma: 1.14, contrast: 0.4, colour: 1.25, light: [1.03, 1, 0.97] }],
    ['airy', 'Airy', 'light white soft', { gamma: 0.72, colour: 0.88, black: [0.07, 0.07, 0.08] }],
    ['quiet', 'Quiet', 'calm muted plain', { colour: 0.7, contrast: 0.12, black: [0.03, 0.03, 0.03], white: [0.97, 0.97, 0.96] }],
  ],
  warm: [
    ['honey', 'Honey', 'yellow gold sweet', { gamma: 0.92, contrast: 0.2, dark: [1.02, 0.92, 0.72], light: [1.08, 1.02, 0.82] }],
    ['amber', 'Amber', 'orange gold', { contrast: 0.35, dark: [1.05, 0.82, 0.6], light: [1.12, 1, 0.76] }],
    ['peach', 'Peach', 'pink orange skin soft', { gamma: 0.86, colour: 0.95, dark: [1.12, 0.88, 0.74], light: [1.12, 0.97, 0.83], black: [0.05, 0.03, 0.03] }],
    ['autumn', 'Autumn', 'fall leaves brown orange', { contrast: 0.3, colour: 0.9, dark: [1.05, 0.88, 0.7], light: [1.1, 0.98, 0.8], black: [0.03, 0.015, 0] }],
    ['sunset', 'Sunset', 'orange pink evening sky', { contrast: 0.25, colour: 1.15, dark: [1.05, 0.75, 0.95], light: [1.14, 0.95, 0.74] }],
    ['candle', 'Candlelight', 'dark orange night cosy', { gamma: 1.12, contrast: 0.3, dark: [1, 0.68, 0.42], light: [1.12, 0.96, 0.66], edges: 0.4 }],
    ['desert', 'Desert', 'sand dry brown', { colour: 0.7, contrast: 0.3, dark: [1, 0.88, 0.72], light: [1.08, 1, 0.84], black: [0.06, 0.04, 0.02] }],
    ['cocoa', 'Cocoa', 'brown coffee chocolate', { colour: 0.55, contrast: 0.25, dark: [1, 0.82, 0.7], light: [1.05, 0.97, 0.87], black: [0.07, 0.04, 0.03] }],
  ],
  cool: [
    ['ocean', 'Ocean', 'blue sea water', { contrast: 0.25, dark: [0.62, 0.9, 1.1], light: [0.92, 1.02, 1.08] }],
    ['ice', 'Ice', 'cold white blue frozen', { gamma: 0.82, colour: 0.75, dark: [0.82, 0.96, 1.12], light: [0.94, 1.01, 1.08] }],
    ['mint', 'Mint', 'green light fresh', { gamma: 0.86, colour: 0.9, dark: [0.84, 1.05, 0.98], light: [0.93, 1.05, 0.99], black: [0.02, 0.05, 0.04] }],
    ['winter', 'Winter', 'snow cold blue pale', { gamma: 0.9, colour: 0.6, contrast: 0.2, dark: [0.85, 0.95, 1.12], light: [0.97, 1, 1.05] }],
    ['rainyDay', 'Rainy day', 'sad grey blue', { gamma: 1.05, colour: 0.55, dark: [0.82, 0.95, 1.08], light: [0.93, 0.98, 1.03], black: [0.04, 0.05, 0.07] }],
    ['steel', 'Steel', 'grey metal cold hard', { colour: 0.35, contrast: 0.5, dark: [0.85, 0.95, 1.1], light: [0.97, 1, 1.04] }],
    ['lagoon', 'Lagoon', 'teal turquoise green blue', { contrast: 0.3, colour: 1.1, dark: [0.55, 1.02, 1.02], light: [0.95, 1.04, 1] }],
    ['deepBlue', 'Deep blue', 'dark sea sad', { gamma: 1.12, contrast: 0.35, colour: 0.7, dark: [0.5, 0.72, 1.25], light: [0.88, 0.97, 1.1] }],
  ],
  film: [
    ['tealOrange', 'Teal and orange', 'movie cinema film blockbuster', { contrast: 0.4, colour: 1.1, dark: [0.6, 1, 1.1], light: [1.12, 0.99, 0.84] }],
    ['cinema', 'Cinema', 'movie film dark', { gamma: 1.06, contrast: 0.45, colour: 0.85, dark: [0.85, 0.98, 1.05], light: [1.04, 1, 0.93], edges: 0.3 }],
    ['seventies', '70s film', 'retro old vintage warm seventies', { colour: 0.85, dark: [1.05, 0.9, 0.72], light: [1.08, 1, 0.8], black: [0.1, 0.065, 0.04], white: [0.98, 0.95, 0.87], grain: 0.07 }],
    ['nineties', '90s film', 'retro vintage nineties camera vhs aesthetic', { contrast: 0.35, colour: 1.1, dark: [0.88, 1.02, 0.96], light: [1.05, 1, 0.9], black: [0.05, 0.06, 0.05], grain: 0.08 }],
    ['instant', 'Instant photo', 'retro vintage aesthetic old camera', { gamma: 0.86, contrast: 0.3, colour: 0.9, black: [0.06, 0.1, 0.16], white: [1, 0.95, 0.8], edges: 0.3 }],
    ['matte', 'Matte', 'flat faded soft grey', { colour: 0.6, black: [0.18, 0.18, 0.19], white: [0.9, 0.9, 0.89] }],
    ['sepia', 'Sepia', 'old brown photo antique history vintage retro', { colour: 0, contrast: 0.15, black: [0.1, 0.055, 0.02], white: [1, 0.93, 0.78] }],
    ['bleached', 'Bleached', 'war washed silver strong', { colour: 0.42, contrast: 0.75, gamma: 0.92 }],
    ['camcorder', 'Camcorder', 'retro vintage video home y2k vhs tape aesthetic', { contrast: 0.2, colour: 1.2, dark: [0.92, 0.95, 1.12], light: [1.02, 1, 0.97], black: [0.05, 0.05, 0.08], grain: 0.09 }],
    ['greenFilm', 'Green film', 'movie code hacker sick', { contrast: 0.4, colour: 0.6, dark: [0.72, 1.08, 0.78], light: [0.95, 1.05, 0.9] }],
    ['thriller', 'Thriller', 'dark scary horror movie', { gamma: 1.25, contrast: 0.45, colour: 0.45, dark: [0.8, 0.95, 1.02], light: [1, 1, 0.95], edges: 0.5 }],
  ],
  ink: [
    ['softGrey', 'Soft grey', 'bw black white mono gray light', { colour: 0, gamma: 0.85, black: [0.08, 0.08, 0.08], white: [0.97, 0.97, 0.97] }],
    ['strongBlack', 'Strong black', 'bw black white mono contrast', { colour: 0, contrast: 1, gamma: 1.1 }],
    ['silver', 'Silver', 'bw black white mono shiny cold', { colour: 0, contrast: 0.4, white: [0.95, 0.98, 1], black: [0.02, 0.025, 0.035], glow: 0.2 }],
    ['charcoal', 'Charcoal', 'bw black white mono dark grey', { colour: 0, gamma: 1.3, contrast: 0.25, black: [0.035, 0.035, 0.035], grain: 0.08 }],
    ['oldPhoto', 'Old photo', 'bw black white mono warm retro vintage', { colour: 0, black: [0.11, 0.09, 0.07], white: [0.97, 0.94, 0.88], grain: 0.1, edges: 0.35 }],
    ['darkSky', 'Dark sky', 'bw black white mono red filter', { colour: 0, grey: [0.85, 0.2, -0.05], contrast: 0.55 }],
    ['blueInk', 'Blue ink', 'mono pen navy', { colour: 0, contrast: 0.4, black: [0.03, 0.07, 0.24], white: [0.95, 0.97, 1] }],
    ['redInk', 'Red ink', 'mono anger crimson', { colour: 0, contrast: 0.5, black: [0.14, 0, 0.02], white: [1, 0.93, 0.9] }],
  ],
  anime: [
    ['blueSkies', 'Blue skies', 'anime summer clear day bright', { gamma: 0.82, contrast: 0.25, colour: 1.3, dark: [0.85, 0.98, 1.15], light: [0.99, 1.02, 1.03], glow: 0.15 }],
    ['cherryBlossom', 'Cherry blossom', 'anime sakura pink spring aesthetic', { gamma: 0.82, colour: 1.05, dark: [1.03, 0.88, 1], light: [1.05, 0.95, 1], black: [0.05, 0.02, 0.05], glow: 0.18 }],
    ['afterSchool', 'After school', 'anime evening orange warm', { contrast: 0.25, colour: 1.15, dark: [0.92, 0.8, 1.02], light: [1.12, 1, 0.8], glow: 0.18 }],
    ['summerAir', 'Summer air', 'anime green blue bright sun', { gamma: 0.82, contrast: 0.2, colour: 1.3, dark: [0.85, 1.05, 1.08], light: [1.09, 1.05, 0.8], glow: 0.15 }],
    ['flashback', 'Flashback', 'anime memory past dream', { gamma: 0.85, colour: 0.45, black: [0.1, 0.08, 0.06], white: [1, 0.97, 0.9], glow: 0.3, edges: 0.2 }],
    ['rival', 'Rival', 'anime fight red dark villain', { gamma: 1.12, contrast: 0.7, colour: 0.75, dark: [1.1, 0.62, 0.68], light: [1.06, 0.97, 0.94], edges: 0.3 }],
    ['battle', 'Battle', 'anime fight strong contrast', { contrast: 0.85, colour: 1.3, dark: [0.9, 0.92, 1.1], light: [1.06, 1, 0.93] }],
    ['storm', 'Storm', 'anime dark sad grey blue', { gamma: 1.12, contrast: 0.45, colour: 0.5, dark: [0.76, 0.88, 1.12], light: [0.95, 1, 1.03], edges: 0.25 }],
    ['celColour', 'Clean colour', 'anime cel flat bright', { gamma: 0.88, contrast: 0.4, colour: 1.45, white: [1, 0.995, 0.98] }],
  ],
  night: [
    ['midnight', 'Midnight', 'dark blue black', { gamma: 1.3, contrast: 0.3, colour: 0.6, dark: [0.5, 0.65, 1.15], light: [0.85, 0.94, 1.08] }],
    ['cityLights', 'City lights', 'street teal orange', { contrast: 0.4, colour: 1.3, dark: [0.62, 0.92, 1.2], light: [1.1, 0.98, 0.85], glow: 0.25 }],
    ['purpleNight', 'Purple night', 'violet dark neon', { gamma: 1.08, contrast: 0.35, dark: [0.82, 0.55, 1.25], light: [1.02, 0.92, 1.08] }],
    ['blueHour', 'Blue hour', 'evening dusk sky', { colour: 0.85, dark: [0.62, 0.78, 1.2], light: [1.02, 0.96, 1.03], black: [0.02, 0.03, 0.08] }],
    ['redRoom', 'Red room', 'dark scary light', { colour: 0.15, contrast: 0.4, black: [0.07, 0, 0.01], white: [1, 0.4, 0.34] }],
    ['blueRoom', 'Blue room', 'dark light club', { colour: 0.15, contrast: 0.4, black: [0, 0.01, 0.09], white: [0.45, 0.68, 1] }],
    ['greenGlow', 'Green glow', 'neon toxic night vision', { colour: 0.2, contrast: 0.4, black: [0, 0.05, 0.02], white: [0.62, 1, 0.66], glow: 0.2 }],
    ['afterDark', 'After dark', 'black dim', { gamma: 1.4, contrast: 0.35, colour: 0.85, edges: 0.45 }],
  ],
  soft: [
    ['rose', 'Rose', 'pink soft love aesthetic', { gamma: 0.86, colour: 0.85, dark: [1.1, 0.72, 0.9], light: [1.08, 0.88, 0.96], black: [0.05, 0.02, 0.03] }],
    ['lavender', 'Lavender', 'purple soft light', { gamma: 0.84, colour: 0.85, dark: [0.97, 0.88, 1.1], light: [1, 0.96, 1.05], black: [0.05, 0.04, 0.08] }],
    ['cream', 'Cream', 'soft yellow white light', { gamma: 0.82, colour: 0.8, black: [0.08, 0.07, 0.05], white: [1, 0.98, 0.92] }],
    ['cottonCandy', 'Cotton candy', 'pink blue cute kawaii aesthetic', { gamma: 0.82, colour: 1.05, dark: [0.92, 0.88, 1.14], light: [1.06, 0.93, 1.01], black: [0.07, 0.05, 0.12], glow: 0.15 }],
    ['milk', 'Milk', 'white pale soft', { gamma: 0.7, colour: 0.65, black: [0.12, 0.12, 0.12], glow: 0.2 }],
    ['blush', 'Blush', 'pink warm skin pale light', { gamma: 0.72, colour: 0.75, dark: [1.06, 0.92, 0.92], light: [1.03, 0.98, 0.97], black: [0.13, 0.05, 0.06], glow: 0.2 }],
    ['mist', 'Mist', 'fog white grey pale', { gamma: 0.85, colour: 0.6, black: [0.17, 0.18, 0.2], white: [0.96, 0.97, 0.98] }],
    ['softGlow', 'Warm glow', 'light dreamy shine', { gamma: 0.9, colour: 1.02, dark: [1.02, 0.94, 0.9], light: [1.05, 1, 0.93], glow: 0.45 }],
  ],
  bold: [
    ['cherryRed', 'Cherry red', 'red strong', { contrast: 0.4, dark: [1.15, 0.6, 0.66], light: [1.08, 0.93, 0.92] }],
    ['electric', 'Electric', 'blue purple neon bright', { contrast: 0.45, colour: 1.5, dark: [0.72, 0.8, 1.3], light: [0.98, 0.98, 1.08] }],
    ['candy', 'Candy', 'pink bright cute', { gamma: 0.86, contrast: 0.3, colour: 1.5, dark: [1.05, 0.85, 1.08], light: [1.04, 0.97, 1.02] }],
    ['tropical', 'Tropical', 'green blue yellow summer', { gamma: 0.9, contrast: 0.3, colour: 1.45, dark: [0.82, 1.05, 1.05], light: [1.05, 1.03, 0.88] }],
    ['ultraviolet', 'Ultraviolet', 'purple black light neon', { colour: 0.25, contrast: 0.45, black: [0.07, 0, 0.2], white: [0.92, 0.74, 1], glow: 0.2 }],
    ['fire', 'Fire', 'red orange yellow hot', { colour: 0, contrast: 0.45, dark: [1.35, 0.45, 0.2], light: [1.25, 1.02, 0.55], black: [0.06, 0, 0] }],
    ['acid', 'Acid', 'green yellow toxic', { contrast: 0.4, colour: 1.3, dark: [0.78, 1.1, 0.6], light: [1.03, 1.08, 0.72] }],
    ['pinkAndBlue', 'Pink and blue', 'neon vaporwave aesthetic', { colour: 0.35, contrast: 0.35, dark: [0.55, 0.62, 1.4], light: [1.15, 0.85, 1.02], black: [0.02, 0.02, 0.12] }],
  ],
};

const SPLASHES = [['onlyOrange', 'Only orange', 28], ['onlyYellow', 'Only yellow', 56], ['onlyGreen', 'Only green', 120], ['onlyBlue', 'Only blue', 215], ['onlyPurple', 'Only purple', 275], ['onlyPink', 'Only pink', 325]];

export const GRADES = [
  ...Object.entries(RECIPES).flatMap(([family, recipes]) => recipes.map(([id, label, words, recipe]) => ({ id, label, group: 'filters', family, amount: recipe.colour < FULL_WHEN_COLOUR_UNDER ? 1 : AMOUNT, words, glsl: gradeShader(recipe) }))),
  ...SPLASHES.map(([id, label, hue]) => ({ id, label, group: 'filters', family: 'oneColour', amount: 1, words: 'black white splash one colour color', glsl: splashShader(hue) })),
];
