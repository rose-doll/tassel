import { APP } from '../config/appConfig.js';
import { isShowing } from '../core/effectSpans.js';
import { baseSize, inverseMatrix, WHOLE } from '../core/layerTransform.js';
import { drawnPose, startsOver, surroundings } from '../core/itemMotion.js';
import { beatPulse, sceneAt, sceneEntries } from '../core/timelineMath.js';
import { bindTexture, createTarget, createTexture, deleteTarget, drawPass, openContext, prepareContext, uploadSource } from './glToolkit.js';
import { setEffect } from './effectSettings.js';
import { createPassLibrary } from './passLibrary.js';
import { collectedTransition } from './transitionCollection.js';

const BLUR_STEPS = 14;
const SHUTTER_SECONDS = 1 / 24;
const BAND_PIXELS = 160000;
const QUICK_SHARE = 0.4;

export function createSceneRenderer(canvas, { onRestored = () => {}, ...contextOptions } = {}) {
  const gl = openContext(canvas, contextOptions);
  const passes = createPassLibrary(gl);
  const pictures = new Map();
  let targets = [];
  let quick = null;
  let turn = 0;
  let size = { width: 0, height: 0 };

  const onLost = (event) => event.preventDefault();
  function onReturned() {
    prepareContext(gl);
    passes.forget();
    pictures.clear();
    targets = [];
    quick = null;
    size = { width: 0, height: 0 };
    onRestored();
  }
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onReturned);

  function resize(width, height) {
    if (gl.isContextLost()) return;
    if (size.width === width && size.height === height) return;
    canvas.width = width;
    canvas.height = height;
    size = { width, height };
    targets.forEach((target) => deleteTarget(gl, target));
    targets = [0, 1, 2, 3].map(() => createTarget(gl, width, height));
    if (quick) deleteTarget(gl, quick);
    quick = createTarget(gl, Math.ceil(width * QUICK_SHARE), Math.ceil(height * QUICK_SHARE));
  }

  function drop(id) {
    gl.deleteTexture(pictures.get(id).texture);
    pictures.delete(id);
  }

  function dropOldPictures() {
    const past = [...pictures].filter(([, { drawn }]) => drawn !== turn).sort(([, a], [, b]) => b.drawn - a.drawn);
    past.slice(APP.keptPictures).forEach(([id]) => drop(id));
  }

  function pictureFor(entry, getSource) {
    const { id, mediaId } = entry.item;
    const found = getSource(entry.item, entry.localT, size);
    let picture = pictures.get(id);
    if (picture && picture.mediaId !== mediaId) { drop(id); picture = null; }
    if (picture) picture.drawn = turn;
    if (!found || (found.standIn && picture && !picture.standIn)) return picture ?? null;
    if (!picture) {
      picture = { texture: createTexture(gl), stamp: null, mediaId, drawn: turn };
      pictures.set(id, picture);
    }
    if (found.stamp === undefined || found.stamp !== picture.stamp) uploadSource(gl, picture.texture, found.source);
    Object.assign(picture, { stamp: found.stamp, standIn: Boolean(found.standIn), width: found.width, height: found.height });
    return picture;
  }

  const clear = (target) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.buffer);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };

  function drawItem(entry, getSource, [front, back], beat, opacity = 1) {
    const { item, localT } = entry;
    clear(front);
    const picture = pictureFor(entry, getSource);
    if (!picture) return front;
    const box = baseSize(item, picture, size);
    const when = beat.whenFor(entry);
    const open = SHUTTER_SECONDS * item.motionBlur;
    const shutter = open && startsOver(item, localT - open / 2, localT + open / 2, when) ? 0 : open;
    const matrixAt = (t) => inverseMatrix(drawnPose(item, t, when), box, size, item);
    drawPass(gl, passes.layer(), front, size, (at) => {
      bindTexture(gl, 0, at('uTex'), picture.texture);
      gl.uniform2f(at('uRes'), size.width, size.height);
      gl.uniformMatrix3fv(at('uFrom'), false, matrixAt(localT - shutter / 2));
      gl.uniformMatrix3fv(at('uTo'), false, matrixAt(localT + shutter / 2));
      gl.uniform1f(at('uAmount'), opacity);
      gl.uniform4f(at('uCrop'), ...(item.crop ?? WHOLE));
      gl.uniform1i(at('uMirror'), item.mirrorEdges ? 1 : 0);
      gl.uniform1i(at('uSteps'), shutter ? BLUR_STEPS : 1);
    });
    for (const effect of item.effects) {
      const pass = passes.effect(effect.type);
      if (!pass || !isShowing(effect, localT)) continue;
      const [texture, amount] = [front.texture, effect.amount * (effect.onBeat ? beat.pulse : 1)];
      drawPass(gl, pass, back, size, (at) => setEffect(gl, at, { texture, size, time: localT, effect, amount }));
      [front, back] = [back, front];
    }
    return front;
  }

  const BLENDS = {
    normal: [gl.ONE, gl.ONE_MINUS_SRC_ALPHA],
    screen: [gl.ONE, gl.ONE_MINUS_SRC_COLOR],
    add: [gl.ONE, gl.ONE],
    multiply: [gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA],
  };

  function layOver(texture, target, opacity, blend) {
    gl.enable(gl.BLEND);
    gl.blendFunc(...(BLENDS[blend] ?? BLENDS.normal));
    drawPass(gl, passes.copy(), target, size, (at) => {
      bindTexture(gl, 0, at('uTex'), texture);
      gl.uniform1f(at('uAmount'), opacity);
    });
    gl.disable(gl.BLEND);
  }

  function blendOver(drawn, stage, free, opacity, blend) {
    const pass = passes.blend(blend);
    if (!pass) { layOver(drawn.texture, stage, opacity, blend); return; }
    drawPass(gl, passes.copy(), free, size, (at) => { bindTexture(gl, 0, at('uTex'), stage.texture); gl.uniform1f(at('uAmount'), 1); });
    drawPass(gl, pass, stage, size, (at) => {
      bindTexture(gl, 0, at('uTex'), drawn.texture);
      bindTexture(gl, 1, at('uNext'), free.texture);
      gl.uniform1f(at('uAmount'), opacity);
    });
    gl.activeTexture(gl.TEXTURE0);
  }

  const opacityOf = (entry, beat) => Math.min(Math.max(drawnPose(entry.item, entry.localT, beat.whenFor(entry)).opacity[0], 0), 1);

  function drawMain(scene, getSource, beat, playing) {
    const [stage, a, b, spare] = targets;
    const from = drawItem(scene.from, getSource, [a, spare], beat, opacityOf(scene.from, beat));
    const pass = scene.to && passes.transition(scene.transition.type);
    if (!pass) {
      layOver(from.texture, stage, 1, 'normal');
      return;
    }
    const free = [a, spare].find((target) => target !== from);
    const to = drawItem(scene.to, getSource, [b, free], beat, opacityOf(scene.to, beat));
    const heavy = Boolean(collectedTransition(scene.transition.type)?.heavy);
    const target = heavy && playing ? quick : stage;
    const bands = heavy ? Math.ceil((target.width * target.height) / BAND_PIXELS) : 1;
    drawPass(gl, pass, target, target, (at) => {
      bindTexture(gl, 0, at('uTex'), from.texture);
      bindTexture(gl, 1, at('uNext'), to.texture);
      gl.uniform2f(at('uRes'), size.width, size.height);
      gl.uniform1f(at('uProgress'), scene.progress);
    }, bands);
    gl.activeTexture(gl.TEXTURE0);
    if (target !== stage) layOver(target.texture, stage, 1, 'normal');
  }

  function render(project, t, getSource, { playing = false } = {}) {
    const scene = sceneAt(project, t);
    if (gl.isContextLost() || !targets.length) return sceneEntries(scene);
    turn += 1;
    const around = surroundings(project);
    const beat = { pulse: beatPulse(around.beats, t, APP.beatPulseSeconds), whenFor: ({ localT }) => ({ ...around, startsAt: t - localT }) };
    const [stage, a, b] = targets;
    clear(stage);
    if (scene.from) drawMain(scene, getSource, beat, playing);
    for (const layer of scene.layers) {
      const drawn = drawItem(layer, getSource, [a, b], beat);
      blendOver(drawn, stage, drawn === a ? b : a, opacityOf(layer, beat), layer.item.blend);
    }
    dropOldPictures();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    drawPass(gl, passes.copy(), null, size, (at) => {
      bindTexture(gl, 0, at('uTex'), stage.texture);
      gl.uniform1f(at('uAmount'), 1);
    });
    return sceneEntries(scene);
  }

  function prepareNext(project) {
    if (gl.isContextLost()) return false;
    const transition = project.clips.find((clip) => clip.transition && !passes.has('transition', clip.transition.type));
    const known = transition && passes.transition(transition.transition.type);
    if (known && passes.has('transition', transition.transition.type)) return true;
    const effect = [...project.clips, ...project.layers].flatMap((item) => item.effects).find(({ type }) => !passes.has('effect', type) && passes.effect(type));
    return Boolean(effect);
  }

  return {
    resize,
    render,
    prepareNext,
    get size() { return size; },
    get lost() { return gl.isContextLost(); },
    boxOf(item) {
      const picture = pictures.get(item.id);
      return picture ? baseSize(item, picture, size) : null;
    },
    forget(keepIds) {
      [...pictures.keys()].filter((id) => !keepIds.has(id)).forEach(drop);
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onReturned);
      pictures.forEach(({ texture }) => gl.deleteTexture(texture));
      [...targets, quick].filter(Boolean).forEach((target) => deleteTarget(gl, target));
      passes.destroy();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
