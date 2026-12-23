const PLAIN = { gamma: 1, contrast: 0, colour: 1, dark: [1, 1, 1], light: [1, 1, 1], black: [0, 0, 0], white: [1, 1, 1], grey: [0.299, 0.587, 0.114], edges: 0, grain: 0, glow: 0 };

const number = (value) => Number(value).toFixed(4);
const triple = (values) => `vec3(${values.map(number).join(', ')})`;

export function gradeShader(recipe) {
  const { gamma, contrast, colour, dark, light, black, white, grey, edges, grain, glow } = { ...PLAIN, ...recipe };
  return `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); vec3 rgb = clamp(c.rgb / max(c.a, 0.001), 0.0, 1.0); vec3 g = pow(rgb, vec3(${number(gamma)}));
      g = mix(g, g * g * (3.0 - 2.0 * g), ${number(contrast)});
      g = mix(vec3(dot(g, ${triple(grey)})), g, ${number(colour)});
      g *= mix(${triple(dark)}, ${triple(light)}, smoothstep(0.0, 1.0, luma(clamp(g, 0.0, 1.0))));
      g = mix(${triple(black)}, ${triple(white)}, clamp(g, 0.0, 1.0));
      g = 1.0 - (1.0 - g) * (1.0 - g * g * ${number(glow)});
      g += (rand(floor(uv * vec2(540.0, 540.0 * uRes.y / uRes.x)) + floor(uTime * 12.0) * 0.17) - 0.5) * ${number(grain)};
      g *= 1.0 - ${number(edges)} * smoothstep(0.3, 0.85, length(uv - 0.5) * 1.15);
      return vec4(mix(rgb, clamp(g, 0.0, 1.0), uAmount) * c.a, c.a);
    }`;
}

export const splashShader = (hue) => `
    vec4 effect(vec2 uv) {
      vec4 c = tex(uv); vec3 rgb = clamp(c.rgb / max(c.a, 0.001), 0.0, 1.0);
      float top = max(rgb.r, max(rgb.g, rgb.b)); float span = top - min(rgb.r, min(rgb.g, rgb.b));
      float h = span < 0.001 ? 0.0 : top == rgb.r ? mod((rgb.g - rgb.b) / span, 6.0) : top == rgb.g ? (rgb.b - rgb.r) / span + 2.0 : (rgb.r - rgb.g) / span + 4.0;
      float away = abs(h * 60.0 - ${number(hue)}); away = min(away, 360.0 - away);
      float kept = (1.0 - smoothstep(28.0, 48.0, away)) * smoothstep(0.08, 0.2, span);
      return vec4(mix(rgb, mix(vec3(luma(rgb)), rgb, kept), uAmount) * c.a, c.a);
    }`;
