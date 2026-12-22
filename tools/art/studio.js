import { CHARM, CHARM_SHADER, HOOP, HOOP_SHADER } from './charmShader.js';
import { CORD, CORD_SHADER, EYEPATCH, EYEPATCH_SHADER } from './eyepatchShader.js';
import { LACQUER, LACQUER_SHADER, LACQUER_TILE_SHADER } from './lacquerShader.js';
import { SILK, paintSilk } from './silkPainter.js';

const DETAIL = 2;

function canvasFor({ width, height }, detail = DETAIL) {
  const canvas = document.createElement('canvas');
  canvas.width = width * detail;
  canvas.height = height * detail;
  document.body.append(canvas);
  canvas.style.width = `${width}px`;
  return canvas;
}

function shaded(size, fragment) {
  const canvas = canvasFor(size);
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true });
  const program = gl.createProgram();
  const vertex = '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;gl_Position=vec4(p,0,1);}';
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.uniform2f(gl.getUniformLocation(program, 'uSize'), canvas.width, canvas.height);
  gl.enable(gl.SCISSOR_TEST);
  const tile = 80;
  for (let y = 0; y < canvas.height; y += tile) {
    for (let x = 0; x < canvas.width; x += tile) { gl.scissor(x, y, tile, tile); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.finish(); }
  }
  return canvas;
}

async function keep(canvas, name) {
  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/png'); });
  await fetch(`/${name}.png`, { method: 'POST', body: blob });
}

globalThis.pieces = {};
try {
  const only = new URLSearchParams(location.search).get('only');
  const painters = {
    charm: () => shaded(CHARM, CHARM_SHADER),
    silk() { const canvas = canvasFor(SILK); paintSilk(canvas); return canvas; },
    eyepatch: () => shaded(EYEPATCH, EYEPATCH_SHADER),
    hoop: () => shaded(HOOP, HOOP_SHADER),
    cord: () => shaded(CORD, CORD_SHADER),
    lacquer: () => shaded(LACQUER, LACQUER_SHADER),
    lacquerTile: () => shaded(LACQUER, LACQUER_TILE_SHADER),
  };
  for (const name of only ? [only] : Object.keys(painters)) pieces[name] = painters[name]();
  for (const [name, canvas] of Object.entries(pieces)) await keep(canvas, name);
  document.title = 'Art ready';
} catch (error) {
  document.title = 'Art failed';
  document.body.append(error.message);
}
