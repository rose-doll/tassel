export const OVERLAY_TOOLS = `
#define MUCH (uAmount * 2.0)
const float TAU = 6.2831853;
float ramp(float from, float to, float x) { float t = clamp((x - from) / (to - from), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float shortSide() { return min(uRes.x, uRes.y); }
vec2 centred(vec2 uv) { return (uv - 0.5) * uRes / shortSide(); }
vec2 reachOut() { return 0.5 * uRes / shortSide(); }
vec2 rand2(vec2 p) { return vec2(rand(p), rand(p + 17.3)); }
mat2 turned(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float cloud(vec2 p) {
  float sum = 0.0, part = 0.5;
  for (int i = 0; i < 5; i++) { sum += part * noise(p); p = turned(0.6) * p * 2.03 + 17.0; part *= 0.5; }
  return sum;
}
float inside(float d) { float soft = 1.0 / shortSide(); return ramp(soft, -soft, d); }
float inside(float d, float soft) { return ramp(soft, -soft, d); }
vec4 light(vec3 c) { c = 1.0 - exp(-max(c, 0.0)); return vec4(c, max(c.r, max(c.g, c.b))); }
vec4 paint(vec3 c, float a) { a = clamp(a, 0.0, 1.0); return vec4(clamp(c, 0.0, 1.0) * a, a); }
vec4 over(vec4 top, vec4 below) { return top + below * (1.0 - top.a); }
vec3 rainbow(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
float boxShape(vec2 p, vec2 size, float corner) { vec2 q = abs(p) - size + corner; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner; }
float lineShape(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, along = b - a; return length(q - along * clamp(dot(q, along) / max(dot(along, along), 0.000001), 0.0, 1.0)); }
float starShape(vec2 p, float size, float points, float waist) {
  float wedge = TAU / points, a = mod(atan(p.x, -p.y) + wedge * 0.5, wedge) - wedge * 0.5;
  vec2 q = length(p) * vec2(cos(a), abs(sin(a))), tip = vec2(size, 0.0), dip = size * waist * vec2(cos(wedge * 0.5), sin(wedge * 0.5));
  vec2 side = dip - tip, from = q - tip;
  float d = length(from - side * clamp(dot(from, side) / dot(side, side), 0.0, 1.0));
  return side.x * from.y - side.y * from.x > 0.0 ? -d : d;
}
float heartShape(vec2 p, float size) {
  p = vec2(abs(p.x), 0.55 * size - p.y) / size;
  if (p.x + p.y > 1.0) return (length(p - vec2(0.25, 0.75)) - 0.35355) * size;
  vec2 low = p - vec2(0.0, 1.0), slope = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(low, low), dot(slope, slope))) * sign(p.x - p.y) * size;
}
float twinkle(vec2 p, float size) {
  p = abs(p) / size;
  float arms = 0.012 / (p.x * p.y * 14.0 + 0.012) * exp(-3.2 * (p.x + p.y));
  return arms * ramp(1.3, 0.2, p.x + p.y) + 0.35 * exp(-14.0 * dot(p, p));
}
vec2 spot(vec2 p, float spread, float seed) { return fract(p) - 0.5 - (rand2(floor(p) + seed) - 0.5) * spread; }
float ringShape(vec2 p, float size, float thick) { return abs(length(p) - size) - thick; }
float digit(vec2 p, float n) {
  p = vec2(p.x, -p.y); int bits = int[10](119, 36, 93, 109, 46, 107, 123, 37, 127, 111)[int(mod(n + 0.5, 10.0))];
  float d = 9.0; vec2 a = vec2(-0.26, 0.5), b = vec2(0.26, 0.5), c = vec2(-0.26, 0.0), e = vec2(0.26, 0.0), f = vec2(-0.26, -0.5), g = vec2(0.26, -0.5);
  if ((bits & 1) != 0) d = min(d, lineShape(p, a, b));
  if ((bits & 2) != 0) d = min(d, lineShape(p, a, c));
  if ((bits & 4) != 0) d = min(d, lineShape(p, b, e));
  if ((bits & 8) != 0) d = min(d, lineShape(p, c, e));
  if ((bits & 16) != 0) d = min(d, lineShape(p, c, f));
  if ((bits & 32) != 0) d = min(d, lineShape(p, e, g));
  if ((bits & 64) != 0) d = min(d, lineShape(p, f, g));
  return d;
}
float chance(vec2 p, float seed) { return rand(floor(p) + seed); }
`;
