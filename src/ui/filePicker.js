import { el } from './elementBuilder.js';

export const ACCEPT = { visuals: 'video/*,image/*', pictures: 'image/*', sounds: 'audio/*,video/*', fonts: '.ttf,.otf,.woff,.woff2,.zip,font/*' };

export function pickFiles(accept, multiple = true) {
  return new Promise((resolve) => {
    const input = el('input', { type: 'file', accept, multiple, className: 'file-input' });
    const finish = () => {
      resolve([...input.files]);
      input.remove();
    };
    input.addEventListener('change', finish, { once: true });
    input.addEventListener('cancel', finish, { once: true });
    document.body.append(input);
    input.click();
  });
}
