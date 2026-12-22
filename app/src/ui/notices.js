import { el } from './elementBuilder.js';
import { tassel } from './ornaments.js';

const SHOW_MS = 2000;
const READING_MS_PER_LETTER = 50;

export function createNotices(host, sounds) {
  const line = el('div', { className: 'notice', role: 'status' });
  const busyText = el('p', {});
  const busy = el('div', { className: 'busy', hidden: true }, tassel('tassel-loader'), busyText);
  host.append(line, busy);
  let timer = 0;
  let quieted = [];

  function place(node) {
    const dialog = [...document.querySelectorAll('dialog[open]')].at(-1);
    const home = dialog ?? host;
    if (node.parentNode === home) return;
    home.append(node);
    dialog?.addEventListener('close', () => host.append(node), { once: true });
  }
  function quiet() {
    quieted = [...busy.parentNode.children].filter((node) => node !== busy && node !== line && !node.inert);
    quieted.forEach((node) => { node.inert = true; });
  }
  function unquiet() {
    quieted.forEach((node) => { node.inert = false; });
    quieted = [];
  }
  const onCancel = (event) => { if (!busy.hidden) { event.preventDefault(); event.stopImmediatePropagation(); } };
  document.addEventListener('cancel', onCancel, true);

  return {
    get isBusy() { return !busy.hidden; },
    problem(message) {
      sounds.play('problem');
      this.say(message);
    },
    say(message) {
      clearTimeout(timer);
      line.textContent = message;
      place(line);
      line.classList.add('showing');
      timer = setTimeout(() => { line.classList.remove('showing'); }, SHOW_MS + message.length * READING_MS_PER_LETTER);
    },
    busy(message) {
      if (busy.hidden !== !message) {
        busy.hidden = !message;
        if (message) { place(busy); quiet(); } else unquiet();
      }
      busyText.textContent = message ?? '';
    },
    destroy() {
      clearTimeout(timer);
      document.removeEventListener('cancel', onCancel, true);
      unquiet();
      line.remove();
      busy.remove();
    },
  };
}
