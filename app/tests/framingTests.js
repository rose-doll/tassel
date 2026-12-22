import { test, same } from './testRunner.js';
import { changeVideoSize, keepUsualFraming } from '../src/core/framingUpkeep.js';
import { replaceMedia } from '../src/core/footageEdits.js';
import { addMedia, insertClip, updateItem } from '../src/core/projectEdits.js';
import { createCard, createClip, createProject } from '../src/core/projectModel.js';
import { aspectRatio } from '../src/core/videoShape.js';

const media = (id, width, height, extra = {}) => ({ id, kind: 'video', duration: 5, width, height, ...extra });
const wide = media('wide', 1920, 1080);
const tall = media('tall', 1080, 1920);
const holding = (aspect, details, change = {}) => {
  const clip = { ...createClip(details, aspectRatio(aspect)), ...change };
  return insertClip(addMedia(createProject('x', aspect), details), clip);
};
const placing = ({ clips: [{ framing, mirrorEdges }] }) => [framing, mirrorEdges];

test('a clip of another shape is shown whole, and one of the same shape fills the picture', () => {
  same([[wide, '9:16'], [tall, '16:9'], [wide, '4:3'], [tall, '9:16'], [media('phone', 1088, 1920), '9:16'], [media('drawn', 1080, 1920, { seeThrough: true }), '9:16']].map(([details, aspect]) => placing(holding(aspect, details))),
    [['fit', false], ['fit', false], ['fit', false], ['fill', true], ['fill', true], ['fill', false]]);
});
test('a new video size shows clips whole again, but keeps what she chose in Fit', () => {
  same(placing(changeVideoSize(holding('9:16', tall), '16:9')), ['fit', false]);
  same(placing(changeVideoSize(changeVideoSize(holding('9:16', tall), '16:9'), '9:16')), ['fill', true]);
  same(placing(changeVideoSize(holding('9:16', wide, { framing: 'fill', mirrorEdges: true }), '1:1')), ['fill', true]);
});
test('cropping or replacing a clip never hides part of the new picture', () => {
  const before = holding('9:16', tall);
  const [{ id }] = before.clips;
  same(placing(keepUsualFraming(before, updateItem(before, id, (clip) => ({ ...clip, crop: [0, 0, 1, 0.5] })))), ['fit', false]);
  same(placing(keepUsualFraming(before, replaceMedia(before, id, wide))), ['fit', false]);
  const card = insertClip(createProject('x', '9:16'), createCard({}));
  same([placing(changeVideoSize(card, '16:9')), placing(keepUsualFraming(card, replaceMedia(card, card.clips[0].id, wide)))], [['fill', true], ['fit', false]]);
});
