import { ASPECTS } from '../../config/appConfig.js';
import { aspectIcon, chips, panelFrame, toggle } from '../controls.js';
import { el } from '../elementBuilder.js';

export function createSetupPanel({ store, session, preferences }) {
  const shapes = chips({
    className: 'even', options: ASPECTS.map((aspect) => ({ ...aspect, content: aspectIcon(aspect.ratio) })),
    read: () => store.project.aspect, choose: (aspect) => store.apply((p) => ({ ...p, aspect })),
  });
  const tapSounds = toggle({
    label: 'Tap sounds', read: () => preferences.values.tapSounds, write: (on) => preferences.set('tapSounds', on),
  });
  const unsubscribe = preferences.subscribe(tapSounds.refresh);
  return {
    node: panelFrame({ title: 'Size and sounds', onClose: session.closePanel, body: [
      el('h3', {}, 'Video size'), shapes.node, tapSounds.node,
      el('p', { className: 'hint' }, 'Tap sounds are only for you. They are never in your saved video.'),
    ] }),
    refresh: shapes.refresh, destroy: unsubscribe,
  };
}
