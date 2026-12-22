import { CUTTING_EFFECTS as CUTS, findEffect } from '../../config/effects.js';
import { createEffect } from '../../core/projectModel.js';
import { chips, panelFrame, slider } from '../controls.js';
import { el } from '../elementBuilder.js';
import { cutOutByHand } from '../cutoutDialog.js';
import { colourAt } from '../pictureColour.js';
import { itemContext, percent } from './panelContext.js';

const NOTHING = 'none';
const WAYS = [
  { id: NOTHING, label: 'None' }, { id: 'cutWhite', label: 'White paper' }, { id: 'cutGreen', label: 'Green screen' }, { id: 'cutColour', label: 'Any colour' },
];

export function createCutoutPanel(app) {
  const { item, localT, change, done } = itemContext(app);
  const { session, notices } = app;
  const cut = () => item()?.effects.find((effect) => CUTS.has(effect.type));
  const setCut = (effect) => change((it) => ({ ...it, mirrorEdges: it.mirrorEdges && !effect, effects: [effect, ...it.effects.filter((other) => !CUTS.has(other.type))].filter(Boolean) }));

  function pickColour() {
    session.askForPoint(async (point) => {
      if (!item()) return;
      const colour = await colourAt(app, item(), localT(), point).catch(() => null);
      if (!colour) { notices.problem('Tap on the picture itself to choose a colour from it.'); return; }
      setCut({ ...createEffect('cutColour', cut()?.type === 'cutColour' ? cut().amount : findEffect('cutColour').amount), colour });
    });
    refresh();
  }

  const ways = chips({ options: WAYS, read: () => (session.state.asking ? 'cutColour' : cut()?.type ?? NOTHING), choose(id) {
    session.askForPoint(null);
    if (id === 'cutColour') { pickColour(); return; }
    setCut(id === NOTHING ? null : createEffect(id, findEffect(id).amount));
  } });
  const strength = slider({ label: 'How much', min: 0, max: 1, format: percent, done, read: () => cut()?.amount ?? 0,
    write: (amount) => change((it) => ({ ...it, effects: it.effects.map((effect) => (CUTS.has(effect.type) ? { ...effect, amount } : effect)) }), 'cut-amount') });
  const again = el('button', { type: 'button', className: 'soft-button', onClick: pickColour }, 'Pick another colour');
  const byHand = el('button', { type: 'button', className: 'soft-button', onClick() {
    session.askForPoint(null);
    cutOutByHand(app, item(), localT()).catch((error) => { console.error(error); notices.problem('This picture could not be opened.'); });
  } }, item().pages ? 'Cut out this drawing by hand' : 'Cut out by hand');
  const hint = el('p', { className: 'hint' });

  function refresh() {
    if (!item()) return;
    const { asking } = session.state;
    ways.refresh();
    strength.refresh();
    strength.node.hidden = asking || !cut();
    byHand.hidden = asking || item().kind !== 'image';
    again.hidden = asking || cut()?.type !== 'cutColour';
    hint.textContent = asking ? 'Now tap the colour you want gone, on the picture.'
      : cut() ? 'Slide until only the part you want is left.'
        : item().kind === 'video' ? 'Works best when the background is one plain colour. To cut one moment out by hand, tap Freeze first.'
          : 'For one plain colour, pick it above. For anything else, cut it out by hand.';
  }
  const unsubscribe = session.subscribe(refresh);
  refresh();
  return {
    node: panelFrame({ title: 'Cutout', onClose: session.closePanel, body: [ways.node, strength.node, again, byHand, hint] }),
    refresh,
    destroy() { unsubscribe(); session.askForPoint(null); },
  };
}
