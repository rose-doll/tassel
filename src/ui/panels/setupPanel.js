import { ASPECTS } from '../../config/appConfig.js';
import { changeVideoSize } from '../../core/framingUpkeep.js';
import { aspectIcon, chips, panelFrame, toggle } from '../controls.js';
import { el } from '../elementBuilder.js';

export function createSetupPanel({ store, session, preferences }) {
  const shapes = chips({
    className: 'scrolling video-shapes', options: ASPECTS.map((aspect) => ({ ...aspect, content: aspectIcon(aspect.ratio) })),
    read: () => store.project.aspect, choose(aspect) { store.apply((project) => changeVideoSize(project, aspect)); showChosen(); },
  });
  const showChosen = () => shapes.node.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const opening = requestAnimationFrame(showChosen);
  const tapSounds = toggle({
    label: 'Tap sounds', read: () => preferences.values.tapSounds, write: (on) => preferences.set('tapSounds', on),
  });
  const unsubscribe = preferences.subscribe(tapSounds.refresh);
  return {
    node: panelFrame({ title: 'Size and sounds', onClose: session.closePanel, body: [
      el('h3', {}, 'Video size'), shapes.node, tapSounds.node,
      el('p', { className: 'hint' }, 'Tap sounds are not included in your saved video.'),
    ] }),
    refresh: shapes.refresh,
    destroy() { cancelAnimationFrame(opening); unsubscribe(); },
  };
}
