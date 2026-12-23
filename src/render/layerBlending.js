import { bindTexture, drawPass } from './glToolkit.js';

export function createLayerBlending(gl, passes) {
  const BLENDS = {
    normal: [gl.ONE, gl.ONE_MINUS_SRC_ALPHA],
    screen: [gl.ONE, gl.ONE_MINUS_SRC_COLOR],
    add: [gl.ONE, gl.ONE],
    multiply: [gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA],
  };

  const copy = (texture, target, size, amount) => drawPass(gl, passes.copy(), target, size, (at) => {
    bindTexture(gl, 0, at('uTex'), texture);
    gl.uniform1f(at('uAmount'), amount);
  });

  function layOver(texture, target, { size, opacity = 1, blend = 'normal' }) {
    gl.enable(gl.BLEND);
    gl.blendFunc(...(BLENDS[blend] ?? BLENDS.normal));
    copy(texture, target, size, opacity);
    gl.disable(gl.BLEND);
  }

  return {
    copy,
    layOver,
    blendOver(texture, stage, free, { size, opacity, blend }) {
      const pass = passes.blend(blend);
      if (!pass) { layOver(texture, stage, { size, opacity, blend }); return; }
      copy(stage.texture, free, size, 1);
      drawPass(gl, pass, stage, size, (at) => {
        bindTexture(gl, 0, at('uTex'), texture);
        bindTexture(gl, 1, at('uNext'), free.texture);
        gl.uniform1f(at('uAmount'), opacity);
      });
      gl.activeTexture(gl.TEXTURE0);
    },
  };
}
