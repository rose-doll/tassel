import { el } from './elementBuilder.js';

const picture = (name, className) => el('img', { src: `art/${name}.webp`, className, alt: '', draggable: 'false', decoding: 'async' });

export const tassel = (className) =>
  el('div', { className: `tassel ${className}`, 'aria-hidden': 'true' }, picture('silk', 'silk'), picture('charm', 'charm'));

export const hoop = (content) =>
  el('span', { className: 'hoop', 'aria-hidden': 'true' }, picture('hoop', ''), content);

export const eyepatch = () => el('div', { className: 'eyepatch', 'aria-hidden': 'true' }, picture('eyepatch', ''));
