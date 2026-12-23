import { TOOLS } from '../../config/tools.js';
import { findItem } from '../../core/timelineMath.js';
import { cleanUp, el } from '../elementBuilder.js';
import { icon } from '../icons.js';
import { createAnimatePanel } from './animatePanel.js';
import { createBeatPanel } from './beatPanel.js';
import { createDancePanel } from './dancePanel.js';
import { createRecordPanel } from './recordPanel.js';
import { createCardPanel } from './cardPanel.js';
import { createCutoutPanel } from './cutoutPanel.js';
import { createEffectsPanel } from './effectsPanel.js';
import { createFiltersPanel } from './filtersPanel.js';
import { createFitPanel } from './fitPanel.js';
import { createFlipbookPanel } from './flipbookPanel.js';
import { createLinkPanel } from './linkPanel.js';
import { createLyricsPanel } from './lyricsPanel.js';
import { createOverlayPanel } from './overlayPanel.js';
import { createSetupPanel } from './setupPanel.js';
import { createSongPanel } from './songPanel.js';
import { createSoundPanel } from './soundPanel.js';
import { createSpeedPanel } from './speedPanel.js';
import { createTapBeatPanel } from './tapBeatPanel.js';
import { createTextPanel } from './textPanel.js';
import { createTransitionsPanel } from './transitionsPanel.js';

const PANELS = {
  card: createCardPanel, flipbook: createFlipbookPanel, link: createLinkPanel,
  beat: createBeatPanel, cutout: createCutoutPanel, dance: createDancePanel, record: createRecordPanel, animate: createAnimatePanel, effects: createEffectsPanel, filters: createFiltersPanel, transitions: createTransitionsPanel, speed: createSpeedPanel,
  volume: createSoundPanel, lyrics: createLyricsPanel, fit: createFitPanel, text: createTextPanel, setup: createSetupPanel, overlay: createOverlayPanel, song: createSongPanel, tapBeat: createTapBeatPanel,
};
const NEEDS_ITEM = new Set(['card', 'flipbook', 'link', 'beat', 'cutout', 'dance', 'record', 'animate', 'effects', 'filters', 'speed', 'volume', 'fit', 'text']);
const KEEPS_OPEN = new Set(['overlay']);

export function createPanelHost(app, actions) {
  const { store, session, player } = app;
  const node = el('div', { className: 'tray' });
  let open = null;
  let shown = '';

  function toolbar(found, empty) {
    const tools = TOOLS[found?.lane ?? 'none'].filter((tool) => (!tool.kinds || tool.kinds.includes(found.item.kind)) && (!tool.pasting || app.keyClipboard.held) && (!tool.paged || found.item.pages));
    const buttons = tools.map((tool) => el('button', {
      type: 'button', 'data-sound': tool.sound ?? (tool.panel ? 'open' : null), className: `tool${tool.whenEmpty && empty ? ' strong' : ''}${tool.pinned ? ' pinned' : ''}`,
      onClick: () => (tool.panel ? session.openPanel(tool.panel) : actions[tool.action]()),
    }, icon(tool.icon), el('span', {}, tool.label)));
    const back = found && el('button', { type: 'button', className: 'tool-back', 'aria-label': 'Back to the main tools', 'data-sound': 'close', onClick: () => session.select(null) }, icon('back'));
    return el('nav', { className: `toolbar${found ? ' chosen' : ''}`, 'aria-label': 'Tools' }, back, buttons);
  }

  function update() {
    const { panel, selectedId, cutAfterId } = session.state;
    const found = findItem(store.project, selectedId);
    const cut = findItem(store.project, cutAfterId);
    const cutExists = cut && store.project.clips[cut.index + 1];
    const usable = panel && (panel === 'transitions' ? cutExists : !NEEDS_ITEM.has(panel) || found);
    const empty = !store.project.clips.length;
    const key = usable ? KEEPS_OPEN.has(panel) ? panel : `${panel}|${selectedId}|${cutAfterId}` : `tools|${found?.lane}|${found?.item.kind}|${Boolean(found?.item.pages)}|${empty}|${Boolean(app.keyClipboard.held)}`;
    if (key === shown) { open?.refresh(); return; }
    shown = key;
    open?.destroy?.();
    open = usable ? PANELS[panel](app, actions) : null;
    node.replaceChildren(open ? open.node : toolbar(found, empty));
    node.classList.toggle('open', Boolean(open));
    if (session.state.typing) open?.startTyping?.();
  }

  const jobs = [store.subscribe(update), session.subscribe(update), player.subscribe(() => open?.refresh()), app.keyClipboard.subscribe(update)];
  update();
  return { node, destroy() { cleanUp(jobs); open?.destroy?.(); } };
}
