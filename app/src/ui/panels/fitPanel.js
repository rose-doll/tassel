import { BLEND_MODES } from '../../config/blendModes.js';
import { ownPoseInProject } from '../../core/itemMotion.js';
import { isSeeThrough } from '../../core/laneMoves.js';
import { changeJoint } from '../../core/linkEdits.js';
import { flipItem } from '../../core/pivot.js';
import { chips, toggle } from '../controls.js';
import { el } from '../elementBuilder.js';
import { assemblePanel, itemContext } from './panelContext.js';

const FRAMINGS = [{ id: 'fill', label: 'Fill the frame' }, { id: 'fit', label: 'Show all of it' }];

export function createFitPanel(app) {
  const { id, item, change, lane, localT } = itemContext(app);
  const flip = toggle({
    label: 'Flip left to right', read: () => item()?.flipped,
    write() {
      const box = app.player.boxOf(item());
      if (box) app.store.apply((p) => changeJoint(p, id, (it) => flipItem(it, localT(), box, app.player.frame, ownPoseInProject(p, it, localT(), app.player.time)), app.player.time));
    },
  });
  if (lane() === 'layers') {
    const blend = chips({ options: BLEND_MODES, className: 'blends', read: () => item()?.blend, choose: (id) => change((it) => ({ ...it, blend: id })) });
    return assemblePanel(app, 'Blend with the picture below', [blend, flip]);
  }
  const framing = chips({
    options: FRAMINGS, read: () => item()?.framing, choose: (id) => change((it) => ({ ...it, framing: id, mirrorEdges: id === 'fill' && !isSeeThrough(app.store.project, it) })),
  });
  const mirror = toggle({ label: 'Mirror the edges', read: () => item()?.mirrorEdges, write: (on) => change((it) => ({ ...it, mirrorEdges: on })) });
  return assemblePanel(app, 'Fit', [
    framing, flip, mirror, { node: el('p', { className: 'hint' }, 'Mirrored edges hide the black gaps when a clip shakes, turns or shrinks.') },
  ]);
}
