export const FRAMES = [
  { id: 'blackBars', label: 'Black bars', group: 'frames', colour: '#000000', words: 'cinema movie letterbox wide film top bottom', glsl: `
    vec4 overlay(vec2 uv) { return paint(uColour, inside((1.0 - 0.5 * uAmount - abs(uv.y - 0.5) * 2.0) * reachOut().y) * step(0.001, uAmount)); }` },
  { id: 'viewfinder', label: 'Camera viewfinder', group: 'frames', colour: '#ffffff', words: 'recording rec camera screen battery corners', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), edge = reachOut() - 0.055, q = abs(p); float line = 9.0;
      line = min(line, max(abs(q.x - edge.x) - 0.0038, max(q.y - edge.y - 0.0028, edge.y - 0.085 - q.y))); line = min(line, max(abs(q.y - edge.y) - 0.0038, max(q.x - edge.x - 0.0028, edge.x - 0.085 - q.x)));
      line = min(line, min(max(q.x - 0.0016, q.y - 0.028), max(q.y - 0.0016, q.x - 0.028))); line = min(line, max(abs(boxShape(p, vec2(0.13, 0.095), 0.0)) - 0.0014, -min(q.x - 0.095, q.y - 0.062)));
      vec2 cell = p - vec2(edge.x - 0.075, -edge.y + 0.045); line = min(line, abs(boxShape(cell, vec2(0.036, 0.018), 0.004)) - 0.0018); line = min(line, boxShape(cell - vec2(0.041, 0.0), vec2(0.003, 0.008), 0.001)); line = min(line, boxShape(cell + vec2(0.009, 0.0), vec2(0.022, 0.0125), 0.001));
      float t = floor(uTime), size = 0.030; vec2 at = p - vec2(0.0, edge.y - 0.045); float digits = 9.0; float parts[4] = float[4](floor(t / 600.0), mod(floor(t / 60.0), 10.0), floor(mod(t, 60.0) / 10.0), mod(t, 10.0));
      for (int i = 0; i < 4; i++) { float x = (float(i) - 1.5) * 0.027 + (i > 1 ? 0.007 : -0.007); digits = min(digits, digit((at - vec2(x, 0.0)) / size, parts[i]) * size - 0.0030); } digits = min(digits, min(length(at - vec2(0.0, -0.006)), length(at - vec2(0.0, 0.006))) - 0.0034);
      vec2 rec = p + edge - vec2(0.050, 0.045); float word = 9.0; vec2 r = (rec - vec2(0.030, 0.0)) / 0.026; word = min(word, min(lineShape(r, vec2(-0.25, -0.5), vec2(-0.25, 0.5)), min(lineShape(r, vec2(-0.25, -0.5), vec2(0.15, -0.5)), min(lineShape(r, vec2(0.25, -0.38), vec2(0.25, -0.12)), min(lineShape(r, vec2(-0.25, 0.0), vec2(0.15, 0.0)), min(lineShape(r, vec2(0.15, -0.5), vec2(0.25, -0.38)), min(lineShape(r, vec2(0.15, 0.0), vec2(0.25, -0.12)), lineShape(r, vec2(0.0, 0.0), vec2(0.27, 0.5)))))))));
      r.x -= 0.95; word = min(word, min(lineShape(r, vec2(-0.25, -0.5), vec2(-0.25, 0.5)), min(lineShape(r, vec2(-0.25, -0.5), vec2(0.25, -0.5)), min(lineShape(r, vec2(-0.25, 0.0), vec2(0.18, 0.0)), lineShape(r, vec2(-0.25, 0.5), vec2(0.25, 0.5)))))); r.x -= 0.92; word = min(word, min(lineShape(r, vec2(-0.25, -0.36), vec2(-0.25, 0.36)), min(lineShape(r, vec2(-0.12, -0.5), vec2(0.25, -0.5)), min(lineShape(r, vec2(-0.12, 0.5), vec2(0.25, 0.5)), min(lineShape(r, vec2(-0.25, -0.36), vec2(-0.12, -0.5)), lineShape(r, vec2(-0.25, 0.36), vec2(-0.12, 0.5)))))));
      float white = max(inside(min(line, digits)), inside(word * 0.026 - 0.0026)); vec4 sum = paint(vec3(0.0), 0.35 * max(inside(min(line, digits) - 0.002, 0.006), 0.0)); sum = over(paint(uColour, white * 0.95), sum); return over(paint(vec3(1.0, 0.12, 0.12), inside(length(rec) - 0.0115) * step(fract(uTime), 0.6)), sum) * min(1.0, MUCH);
    }` },
  { id: 'oldTv', label: 'Old TV', group: 'frames', words: 'retro television screen crt curved lines', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), size = reachOut() - vec2(0.055, 0.060), q = p * (1.0 + 0.055 * dot(p / reachOut(), p / reachOut())); float d = boxShape(q, size, 0.12), glass = inside(d); float line = 0.5 + 0.5 * sin(p.y * 620.0 + uTime * 6.0), roll = exp(-squared((uv.y - fract(uTime * 0.13) * 1.3 + 0.15) * 7.0));
      vec4 screen = paint(vec3(0.02, 0.03, 0.05), 0.24 * line + 0.62 * ramp(-0.17, 0.0, d)); screen = over(paint(vec3(0.85, 0.95, 1.0), 0.07 * roll + 0.16 * ramp(0.30, 0.0, length((p + size * vec2(0.45, 0.62)) * vec2(0.9, 2.6)))), screen);
      float grain = noise(p * vec2(6.0, 210.0) + 3.0) * 0.5 + noise(p * vec2(17.0, 520.0)) * 0.5, lip = ramp(0.030, 0.0, d); vec3 wood = mix(vec3(0.20, 0.11, 0.06), vec3(0.40, 0.23, 0.12), grain); vec3 c = mix(wood, mix(vec3(0.05), vec3(0.42, 0.40, 0.38), ramp(0.2, -0.9, p.y / size.y)), lip); return mix(paint(c, 1.0), screen, glass) * min(1.0, MUCH);
    }` },
  { id: 'tornPaper', label: 'Torn paper', group: 'frames', colour: '#f6f1e7', words: 'ripped edge collage scrapbook border', glsl: `
    float rip(float x, float seed) { return (noise(vec2(x * 3.0, seed)) - 0.5) * 0.075 + (noise(vec2(x * 13.0, seed + 2.0)) - 0.5) * 0.032 + (noise(vec2(x * 54.0, seed + 4.0)) - 0.5) * 0.012; }
    vec4 side(vec2 p, float d, float seed) {
      float top = d + rip(p.x, seed), under = d + rip(p.x, seed) * 0.85 + rip(p.x + 7.0, seed + 9.0) * 0.55 - 0.018; float fibre = noise(p * vec2(240.0, 160.0)); vec4 sum = paint(vec3(0.05, 0.03, 0.05), 0.42 * ramp(0.050, 0.0, under)); sum = over(paint(vec3(1.0) * (0.90 + 0.10 * fibre), inside(under, 0.002)), sum); return over(paint(uColour * (0.93 + 0.07 * fibre) * (0.96 + 0.04 * noise(p * 5.0)), inside(top, 0.0015)), sum);
    }
    vec4 overlay(vec2 uv) { vec2 p = centred(uv); float beat = floor(uTime * 4.0) * 3.0; return over(side(p, p.y + reachOut().y - 0.17, 3.0 + beat), side(p + 5.0, reachOut().y - p.y - 0.17, 11.0 + beat)) * min(1.0, MUCH); }` },
  { id: 'comicPanels', label: 'Comic panels', group: 'frames', colour: '#ffffff', words: 'manga boxes layout page grid', glsl: `
    float gap(vec2 p, vec2 a, vec2 b) { return abs(dot(p - a, normalize(vec2(a.y - b.y, b.x - a.x)))); }
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), e = reachOut(); vec2 a = e * vec2(-1.0, -0.30), b = e * vec2(1.0, -0.44), c = e * vec2(-1.0, 0.34), f = e * vec2(1.0, 0.24); float line = 9.0, first = gap(p, a, b), second = gap(p, c, f); bool top = p.y < mix(a.y, b.y, uv.x), low = p.y > mix(c.y, f.y, uv.x);
      line = min(first, second); if (top) line = min(line, gap(p, e * vec2(0.18, -1.0), e * vec2(0.02, -0.37))); if (low) line = min(line, gap(p, e * vec2(-0.14, 0.29), e * vec2(0.06, 1.0))); vec2 rim = e - abs(p); line = min(line, min(rim.x, rim.y) - 0.012);
      vec4 sum = paint(vec3(0.05, 0.045, 0.06), inside(line - 0.0215)); return over(paint(uColour, inside(line - 0.0135)), sum) * min(1.0, MUCH);
    }` },
  { id: 'instantPhoto', label: 'Instant photo', group: 'frames', colour: '#fbf9f4', words: 'polaroid picture white border memory', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), e = reachOut(), size = e - vec2(0.060, 0.115), q = p + vec2(0.0, 0.062); float d = boxShape(q, size, 0.006), fibre = noise(uv * uRes * 0.7); vec3 c = uColour * (0.965 + 0.035 * fibre) * (0.97 + 0.03 * noise(p * 4.0)); c *= 1.0 - 0.16 * ramp(0.010, 0.0, d); vec4 sum = paint(vec3(0.0), 0.34 * ramp(-0.05, 0.0, d + 0.25 * max(0.0, q.y + size.y - 0.05) * 0.2)); return mix(sum, paint(c, 1.0), 1.0 - inside(d)) * min(1.0, MUCH);
    }` },
  { id: 'filmStrip', label: 'Film strip', group: 'frames', colour: '#141114', words: 'movie negative holes roll cinema', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), e = reachOut(); float shake = 0.002 * (rand(vec2(floor(uTime * 12.0), 1.0)) - 0.5), from = e.x - abs(p.x), pitch = 0.092, y = p.y + uTime * 0.42 + shake; vec2 hole = vec2(from - 0.052, (fract(y / pitch) - 0.5) * pitch); float band = from - 0.104, d = boxShape(hole, vec2(0.023, 0.026), 0.007); float tall = 2.0 * e.y * 0.86, line = abs((fract(y / tall) - 0.5) * tall) - 0.020;
      float solid = max(inside(band), inside(line)); vec3 c = uColour * (0.9 + 0.2 * noise(p * vec2(90.0, 9.0))) + 0.05 * exp(-abs(band + 0.004) * 380.0); vec4 sum = paint(c, solid); vec4 lit = paint(vec3(1.0, 0.97, 0.90), 0.94); return mix(sum, lit, inside(d) * inside(band)) * min(1.0, MUCH);
    }` },
  { id: 'binoculars', label: 'Binoculars', group: 'frames', colour: '#050507', words: 'spy look zoom circles black', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv) - 0.012 * vec2(sin(uTime * 0.9) + 0.5 * sin(uTime * 2.1), cos(uTime * 0.8)); float wide = min(reachOut().x * 0.58, 0.46), apart = wide * 0.62; float a = length(p - vec2(apart, 0.0)) - wide * 0.98, b = length(p + vec2(apart, 0.0)) - wide * 0.98, h = clamp(0.5 + 0.5 * (b - a) / 0.05, 0.0, 1.0), d = mix(b, a, h) - 0.05 * h * (1.0 - h);
      float tint = 0.35 * ramp(-0.10, 0.0, d); return paint(uColour, max(ramp(-0.004, 0.012, d), tint) * min(1.0, MUCH));
    }` },
  { id: 'heartFrame', label: 'Heart frame', group: 'frames', colour: '#ff9dbb', words: 'love cute pink cutout valentine', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv); float beat = 1.0 + 0.016 * sin(uTime * 5.0) * exp(-fract(uTime * 0.8) * 2.0), d = heartShape(p - vec2(0.0, 0.01), 0.80 * beat), e = reachOut().x; float dots = 0.0; vec2 q = turned(0.7854) * p * 13.0, k = fract(q) - 0.5; dots = inside(heartShape(turned(-0.7854) * k, 0.34), 0.03);
      vec3 c = mix(uColour, mix(uColour, vec3(1.0), 0.35), dots); c = mix(c, vec3(1.0), inside(abs(d - 0.026) - 0.0045)); vec4 sum = paint(vec3(0.35, 0.05, 0.15), 0.30 * ramp(-0.035, 0.0, d)); return mix(sum, paint(c, 1.0), 1.0 - inside(d)) * min(1.0, MUCH);
    }` },
  { id: 'brushFrame', label: 'Paint frame', group: 'frames', colour: '#ffffff', words: 'brush strokes white edge border art', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), rim = min(uv, 1.0 - uv) * uRes / shortSide(); float beat = floor(uTime * 5.0) * 5.0, bristles = 0.0;
      for (int i = 0; i < 4; i++) {
        float n = float(i); bool lying = i < 2; vec2 q = lying ? vec2(p.x, i == 0 ? p.y + reachOut().y : reachOut().y - p.y) : vec2(p.y, i == 2 ? p.x + reachOut().x : reachOut().x - p.x); float reach = lying ? reachOut().x : reachOut().y, hair = noise(vec2(q.y * 210.0, q.x * 2.2 + n * 9.0 + beat)), wave = 0.014 * sin(q.x * 4.0 + n * 2.0 + beat) + 0.010 * (noise(vec2(q.x * 9.0, n + beat)) - 0.5);
        float d = q.y - 0.088 - wave + 0.030 * ramp(0.12, 0.0, reach - abs(q.x)) * noise(vec2(q.y * 90.0, n + beat)); float dry = ramp(0.40, 0.72, hair) * ramp(reach * 0.2, reach * 0.95, abs(q.x)) * ramp(0.01, 0.08, q.y); if (inside(d, 0.002) * (1.0 - dry) > bristles) bristles = inside(d, 0.002) * (1.0 - dry);
      }
      float tone = 0.92 + 0.08 * noise(vec2((rim.x < rim.y ? p.x : p.y) * 170.0, (rim.x < rim.y ? p.y : p.x) * 3.0)); return paint(uColour * tone, bristles * min(1.0, MUCH));
    }` },
  { id: 'neonFrame', label: 'Neon frame', group: 'frames', blend: 'screen', colour: '#ff3ea5', words: 'glow light tube border pink night', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), size = reachOut() - 0.060; float d = abs(boxShape(p, size, 0.05)), e = abs(boxShape(p, size - 0.028, 0.03)), buzz = 0.90 + 0.10 * step(0.12, noise(vec2(uTime * 13.0, 2.0))) - 0.45 * step(0.90, noise(vec2(uTime * 5.0, 8.0))); vec3 cool = uColour.brg; float run = 0.75 + 0.35 * sin(atan(p.y, p.x) * 2.0 - uTime * 2.4);
      vec3 c = uColour * (0.0045 / (d + 0.0025) * run + 0.30 * exp(-d * 13.0)) + ramp(0.005, 0.0015, d) * 1.3; c += cool * (0.0028 / (e + 0.0022) + 0.16 * exp(-e * 17.0)) + ramp(0.0032, 0.001, e) * 0.9; return light(c * buzz * MUCH);
    }` },
  { id: 'goldFrame', label: 'Gold frame', group: 'frames', colour: '#d9b063', words: 'fancy elegant ornate border corners', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), size = reachOut() - 0.050, q = abs(p), c = size - q; float d = max(abs(boxShape(p, size, 0.0)) - 0.0028, 0.050 - max(c.x, c.y) * 1.0), corner = length(c); d = min(d, max(abs(boxShape(p, size - 0.018, 0.0)) - 0.0012, 0.095 - max(c.x, c.y)));
      float arc = min(abs(length(c - vec2(0.0, 0.0)) - 0.062) - 0.0024, abs(length(c - vec2(0.075, 0.018)) - 0.026) - 0.0020); arc = min(arc, abs(length(c - vec2(0.018, 0.075)) - 0.026) - 0.0020); arc = min(arc, length(c - vec2(0.030)) - 0.0085); arc = min(arc, abs(length(c - vec2(0.118, 0.012)) - 0.014) - 0.0016); arc = min(arc, abs(length(c - vec2(0.012, 0.118)) - 0.014) - 0.0016); d = min(d, max(arc, -min(c.x, c.y) - 0.006));
      float mid = min(length((c - vec2(0.0, size.y)) * vec2(1.0, 0.45)), length((c - vec2(size.x, 0.0)) * vec2(0.45, 1.0))) - 0.010; d = min(d, mid); float shine = pow(0.5 + 0.5 * sin((p.x + p.y) * 5.0 - uTime * 1.6), 6.0), metal = 0.72 + 0.28 * sin((p.x - p.y) * 23.0); vec4 sum = paint(vec3(0.0), 0.35 * ramp(0.012, 0.0, d)); return over(paint(uColour * metal + shine * 0.55, inside(d)), sum) * min(1.0, MUCH);
    }` },
  { id: 'popupWindow', label: 'Pop-up window', group: 'frames', colour: '#f7a8cf', words: 'computer retro web screen vaporwave cute', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), size = reachOut() - 0.028, rim = size - abs(p); float top = p.y + size.y, d = -min(rim.x, rim.y), hole = max(-(top - 0.072), d + 0.014); vec3 soft = mix(uColour, vec3(1.0), 0.72); if (d > 0.0) return vec4(0.0); if (hole < 0.0) return paint(vec3(0.1), 0.35 * ramp(-0.004, 0.0, hole)) * min(1.0, MUCH);
      vec3 c = soft; if (top < 0.062 && rim.x > 0.010 && top > 0.010) c = mix(uColour, vec3(0.62, 0.60, 1.0), clamp(p.x / size.x * 0.5 + 0.5, 0.0, 1.0));
      for (int i = 0; i < 3; i++) { vec2 q = p - vec2(size.x - 0.036 - 0.046 * float(i), -size.y + 0.036); float b = boxShape(q, vec2(0.0185), 0.002); c = mix(c, vec3(0.28, 0.20, 0.36), inside(b - 0.002)); c = mix(c, mix(soft, vec3(1.0), 0.4), inside(b)); float mark = i == 0 ? min(lineShape(q, vec2(-0.009), vec2(0.009)), lineShape(q, vec2(-0.009, 0.009), vec2(0.009, -0.009))) - 0.0018 : i == 1 ? abs(boxShape(q, vec2(0.009), 0.0)) - 0.0016 : lineShape(q, vec2(-0.009, 0.008), vec2(0.009, 0.008)) - 0.0018; c = mix(c, vec3(0.28, 0.20, 0.36), inside(mark)); }
      c = mix(c, vec3(1.0), inside(heartShape(p - vec2(-size.x + 0.038, -size.y + 0.036), 0.034))); c = mix(c, vec3(0.28, 0.20, 0.36), max(inside(abs(d + 0.0016) - 0.0016), inside(abs(hole - 0.0016) - 0.0016))); return paint(c, 1.0) * min(1.0, MUCH);
    }` },
  { id: 'notebook', label: 'Notebook page', group: 'frames', colour: '#fffdf6', words: 'school paper lined doodle diary journal', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), size = reachOut() - vec2(0.075, 0.085), q = p - vec2(0.030, 0.0); size.x -= 0.030; float wob = (noise(p * 7.0 + floor(uTime * 4.0) * 5.0) - 0.5) * 0.008, d = boxShape(q, size, 0.018) + wob; vec3 c = uColour * (0.97 + 0.03 * noise(uv * uRes * 0.6)); float rows = abs(fract(p.y / 0.052) - 0.5) * 0.052; c = mix(c, vec3(0.60, 0.76, 0.93), 0.75 * inside(rows - 0.0008)); c = mix(c, vec3(0.93, 0.45, 0.50), 0.8 * inside(abs(p.x + reachOut().x - 0.082) - 0.0011));
      vec2 h = vec2(p.x + reachOut().x - 0.034, (fract(p.y / 0.13) - 0.5) * 0.13); float hole = length(h) - 0.0145; c *= 1.0 - 0.25 * ramp(0.010, 0.0, hole); float ink = inside(abs(d - 0.007) - 0.0021) + 0.8 * inside(abs(d - 0.013 - wob * 1.5) - 0.0012); c = mix(c, vec3(0.16, 0.15, 0.24), min(ink, 1.0)); return mix(vec4(0.0), paint(c, 1.0), (1.0 - inside(d)) * (1.0 - inside(hole))) * min(1.0, MUCH);
    }` },
  { id: 'softFrame', label: 'Rounded frame', group: 'frames', colour: '#ffffff', words: 'simple plain white border clean', glsl: `
    vec4 overlay(vec2 uv) { float d = boxShape(centred(uv), reachOut() - 0.045, 0.060); return paint(uColour, (1.0 - inside(d)) * min(1.0, MUCH)); }` },
  { id: 'stitchedFrame', label: 'Stitched frame', group: 'frames', colour: '#7c1f2b', words: 'fabric sewing thread cloth border red', glsl: `
    vec4 overlay(vec2 uv) {
      vec2 p = centred(uv), size = reachOut() - 0.078; float d = boxShape(p, size, 0.040), weave = 0.5 + 0.25 * sin(p.x * 900.0) * sin(p.y * 900.0) + 0.25 * noise(p * vec2(160.0, 170.0)); vec3 c = uColour * (0.78 + 0.36 * weave) * (0.92 + 0.10 * noise(p * 6.0)); float along = abs(p.x) / size.x > abs(p.y) / size.y ? p.y : p.x; float stitch = max(abs(d - 0.026) - 0.0036, abs(fract(along / 0.036) - 0.5) * 0.036 - 0.0115); c *= 1.0 - 0.45 * ramp(0.006, 0.0, stitch); c = mix(c, vec3(0.93, 0.80, 0.52) * (0.80 + 0.30 * sin((d - 0.026) * 700.0 + 1.0)), inside(stitch)); c *= 1.0 - 0.35 * ramp(0.008, 0.0, d);
      return mix(paint(vec3(0.0), 0.42 * ramp(-0.030, 0.0, d)), paint(c, 1.0), 1.0 - inside(d)) * min(1.0, MUCH);
    }` },
];
