import { bindTexture } from './glToolkit.js';

const HIT = { perSecond: 2, fade: 5 };
const hitAt = (time) => Math.exp(-((Math.max(0, time) * HIT.perSecond) % 1) * HIT.fade);

const NO_COLOUR = [1, 1, 1];
const rgbOf = (colour) => [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16) / 255);

export function setOverlay(gl, at, { size, time, colour, amount }) {
  gl.uniform2f(at('uRes'), size.width, size.height);
  gl.uniform1f(at('uTime'), Math.max(0, time));
  gl.uniform1f(at('uAmount'), amount);
  gl.uniform3fv(at('uColour'), colour ? rgbOf(colour) : NO_COLOUR);
}

export function setEffect(gl, at, { texture, size, time, effect, amount }) {
  bindTexture(gl, 0, at('uTex'), texture);
  gl.uniform2f(at('uRes'), size.width, size.height);
  gl.uniform1f(at('uTime'), Math.max(0, time));
  gl.uniform1f(at('uAmount'), amount);
  gl.uniform1f(at('uHit'), effect.onBeat ? 1 : hitAt(time));
  gl.uniform3fv(at('uColour'), effect.colour ? rgbOf(effect.colour) : NO_COLOUR);
}
