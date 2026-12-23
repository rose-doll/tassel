import { NEUTRAL } from '../config/effects.js';
import { openContext, bindTexture, createTarget, createTexture, drawPass, uploadSource } from './glToolkit.js';
import { createPassLibrary } from './passLibrary.js';
import { setEffect, setOverlay } from './effectSettings.js';
import { createLayerBlending } from './layerBlending.js';

export const TILE_SIDE = 216;
const SIDE = TILE_SIDE;
const FRAME_GAP_MS = 60;
const REST_SHARE = 2;
const TRANSITION_LOOP_SECONDS = 1.6;
const MOST_PROGRAMS = 70;
const CALM_SECONDS = 0.8;

export function createGallery(pictures, { covering = null } = {}) {
  const surface = document.createElement('canvas');
  surface.width = SIDE;
  surface.height = SIDE;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = openContext(surface, { preserveDrawingBuffer: true, alpha: true });
  const passes = createPassLibrary(gl, { most: MOST_PROGRAMS });
  const size = { width: SIDE, height: SIDE };
  const { copy, blendOver } = createLayerBlending(gl, passes);
  const shown = new Map();
  const [stage, ...spare] = [0, 1, 2].map(() => createTarget(gl, SIDE, SIDE));
  const textures = pictures.map((picture) => {
    const upload = createTexture(gl);
    uploadSource(gl, upload, picture);
    const target = createTarget(gl, SIDE, SIDE);
    copy(upload, target, size, 1);
    return target.texture;
  });

  function drawTransition({ transition }, time) {
    const loop = (time % TRANSITION_LOOP_SECONDS) / TRANSITION_LOOP_SECONDS;
    drawPass(gl, passes.transition(transition), null, size, (at) => {
      bindTexture(gl, 0, at('uTex'), textures[0]);
      bindTexture(gl, 1, at('uNext'), textures[1] ?? textures[0]);
      gl.uniform2f(at('uRes'), SIDE, SIDE);
      gl.uniform1f(at('uProgress'), Math.min(Math.max((loop - 0.2) / 0.6, 0), 1));
    });
  }

  function layOverlay({ id, colour, blend }, time) {
    drawPass(gl, passes.overlay(id), spare[0], size, (at) => setOverlay(gl, at, { size, time, colour, amount: NEUTRAL }));
    copy(textures[0], stage, size, 1);
    blendOver(spare[0].texture, stage, spare[1], { size, opacity: 1, blend });
  }

  function drawEffects({ effects }, time) {
    if (covering) layOverlay(covering, time);
    let from = covering ? stage.texture : textures[0];
    effects.forEach((effect, i) => {
      const pass = passes.effect(effect.type);
      if (!pass) return;
      const target = spare[i % 2];
      drawPass(gl, pass, target, size, (at) => setEffect(gl, at, { texture: from, size, time, effect, amount: effect.amount ?? NEUTRAL }));
      from = target.texture;
    });
    copy(from, null, size, 1);
  }

  function drawOverlay({ overlay }, time) {
    layOverlay(overlay, time);
    copy(stage.texture, null, size, 1);
  }

  const missing = (tile) => (tile.transition ? !passes.has('transition', tile.transition) : tile.overlay ? !passes.has('overlay', tile.overlay.id) : (tile.effects ?? []).some(({ type }) => !passes.has('effect', type)));

  let nextAt = 0;
  let handle = 0;
  function loop(now) {
    handle = requestAnimationFrame(loop);
    if (now < nextAt || gl.isContextLost()) return;
    const began = performance.now();
    let started = false;
    shown.forEach((entry) => {
      const { tile, context } = entry;
      if (calm && entry.drawn) return;
      if (missing(tile)) { if (started) return; started = true; }
      const time = calm ? CALM_SECONDS : now / 1000;
      if (tile.transition) drawTransition(tile, time); else if (tile.overlay) drawOverlay(tile, time); else drawEffects(tile, time);
      entry.drawn = true;
      context.clearRect(0, 0, SIDE, SIDE);
      context.drawImage(surface, 0, 0);
    });
    nextAt = now + Math.max(FRAME_GAP_MS, (performance.now() - began) * REST_SHARE);
  }
  handle = requestAnimationFrame(loop);

  return {
    show(canvas, tile) {
      canvas.width = SIDE;
      canvas.height = SIDE;
      shown.set(canvas, { tile, context: canvas.getContext('2d') });
    },
    hide(canvas) {
      if (!shown.delete(canvas)) return;
      canvas.width = 0;
      canvas.height = 0;
    },
    destroy() {
      cancelAnimationFrame(handle);
      shown.clear();
      passes.destroy();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
