export const BLEND_MODES = [
  { id: 'normal', label: 'Normal' },
  { id: 'screen', label: 'Screen' },
  { id: 'add', label: 'Add glow' },
  { id: 'multiply', label: 'Multiply' },
  { id: 'overlay', label: 'Overlay', rule: 'mix(2.0 * under * over, 1.0 - 2.0 * (1.0 - under) * (1.0 - over), step(0.5, under))' },
  { id: 'softLight', label: 'Soft light', rule: 'mix(under - (1.0 - 2.0 * over) * under * (1.0 - under), under + (2.0 * over - 1.0) * (sqrt(under) - under), step(0.5, over))' },
  { id: 'hardLight', label: 'Hard light', rule: 'mix(2.0 * under * over, 1.0 - 2.0 * (1.0 - under) * (1.0 - over), step(0.5, over))' },
  { id: 'dodge', label: 'Dodge', rule: 'min(under / max(1.0 - over, vec3(0.004)), vec3(1.0))' },
  { id: 'burn', label: 'Burn', rule: '1.0 - min((1.0 - under) / max(over, vec3(0.004)), vec3(1.0))' },
  { id: 'lighten', label: 'Lighten', rule: 'max(under, over)' },
  { id: 'darken', label: 'Darken', rule: 'min(under, over)' },
  { id: 'difference', label: 'Difference', rule: 'abs(under - over)' },
];

export const blendRule = (id) => BLEND_MODES.find((mode) => mode.id === id)?.rule ?? null;
