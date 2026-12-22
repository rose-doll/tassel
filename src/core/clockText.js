export function clockText(t, { tenths = false } = {}) {
  const ticks = Math.floor(t * 10 + 1e-6);
  const minutes = Math.floor(ticks / 600);
  const rest = (ticks % 600) / 10;
  return `${minutes}:${tenths ? rest.toFixed(1).padStart(4, '0') : String(Math.floor(rest)).padStart(2, '0')}`;
}
