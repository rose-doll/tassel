const VERTEX = `#version 300 es
in vec2 aCorner; out vec2 vUv; uniform float uFlip;
void main() { vUv = aCorner; vec2 p = aCorner * 2.0 - 1.0; gl_Position = vec4(p.x, p.y * uFlip, 0.0, 1.0); }`;

export function openContext(canvas, options = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: true, ...options });
  if (!gl) throw new Error('This browser cannot draw video effects (WebGL2 is missing).');
  prepareContext(gl);
  return gl;
}

export function prepareContext(gl) {
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    throw new Error(`Effect failed to load: ${gl.getShaderInfoLog(shader)}`);
  }
  return shader;
}

export function createProgram(gl, fragment) {
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment));
  gl.bindAttribLocation(program, 0, 'aCorner');
  gl.linkProgram(program);
  const places = new Map();
  const at = (name) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name);
  };
  return { program, at };
}

export function createTexture(gl, wrap = gl.CLAMP_TO_EDGE) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return texture;
}

export function uploadSource(gl, texture, source) {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
}

export function createTarget(gl, width, height) {
  const texture = createTexture(gl, gl.MIRRORED_REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const buffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  return { texture, buffer, width, height };
}

export function deleteTarget(gl, target) {
  gl.deleteTexture(target.texture);
  gl.deleteFramebuffer(target.buffer);
}

export function drawPass(gl, pass, target, size, setUniforms, bands = 1) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, target?.buffer ?? null);
  gl.viewport(0, 0, size.width, size.height);
  gl.useProgram(pass.program);
  gl.uniform1f(pass.at('uFlip'), target ? 1 : -1);
  setUniforms(pass.at);
  if (bands === 1) { gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return; }
  gl.enable(gl.SCISSOR_TEST);
  for (let i = 0; i < bands; i += 1) {
    const from = Math.floor((size.height * i) / bands);
    gl.scissor(0, from, size.width, Math.floor((size.height * (i + 1)) / bands) - from);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.flush();
  }
  gl.disable(gl.SCISSOR_TEST);
}

export function bindTexture(gl, unit, location, texture) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.uniform1i(location, unit);
}
