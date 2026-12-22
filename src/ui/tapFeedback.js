import { TAP_RULES } from '../config/uiSounds.js';

const SLIDER_NOTCHES = 24;

export function attachTapFeedback(root, sounds) {
  const notches = new WeakMap();

  function onClick(event) {
    const target = event.target.closest?.('[data-sound], button, a, .bar');
    if (!target || target.disabled) return;
    const named = target.dataset.sound;
    if (named === 'none') return;
    if (target.getAttribute('role') === 'switch') {
      sounds.play(target.getAttribute('aria-checked') === 'true' ? 'off' : 'on');
      return;
    }
    sounds.play(named ?? TAP_RULES.find((rule) => target.matches(rule.match))?.sound);
  }

  function onInput(event) {
    const { target } = event;
    if (target.type !== 'range') return;
    const notch = Math.round(((target.value - target.min) / (target.max - target.min)) * SLIDER_NOTCHES);
    if (notches.get(target) === notch) return;
    notches.set(target, notch);
    sounds.play('tick');
  }

  root.addEventListener('click', onClick, true);
  root.addEventListener('input', onInput, true);
  return () => {
    root.removeEventListener('click', onClick, true);
    root.removeEventListener('input', onInput, true);
  };
}
