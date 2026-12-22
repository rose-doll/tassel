const LONG_SIDE = 1920;
let sheet = null;

const PAINTERS = {
  plain() {},
  blend(context, { width, height, second }) {
    const wash = context.createLinearGradient(0, 0, width * 0.25, height);
    wash.addColorStop(0, `${second}00`);
    wash.addColorStop(1, second);
    context.fillStyle = wash;
    context.fillRect(0, 0, width, height);
  },
  glow(context, { width, height, second }) {
    const light = context.createRadialGradient(width / 2, height * 0.45, 0, width / 2, height * 0.45, Math.max(width, height) * 0.62);
    light.addColorStop(0, second);
    light.addColorStop(1, `${second}00`);
    context.fillStyle = light;
    context.fillRect(0, 0, width, height);
  },
  dots(context, { width, height, second }) {
    const gap = Math.max(width, height) / 34;
    context.fillStyle = second;
    for (let row = 0; row * gap * 0.866 < height + gap; row += 1) {
      const y = row * gap * 0.866;
      const radius = gap * 0.62 * Math.max(0, y / height) ** 0.8;
      for (let x = row % 2 ? gap / 2 : 0; x < width + gap; x += gap) {
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fill();
      }
    }
  },
  rays(context, { width, height, second }) {
    const [x, y, far, count] = [width / 2, height / 2, width + height, 18];
    context.fillStyle = second;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + 0.09;
      const half = Math.PI / count / 2;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + Math.cos(angle - half) * far, y + Math.sin(angle - half) * far);
      context.lineTo(x + Math.cos(angle + half) * far, y + Math.sin(angle + half) * far);
      context.fill();
    }
  },
  stripes(context, { width, height, second }) {
    const band = Math.max(width, height) / 16;
    context.fillStyle = second;
    for (let x = -height; x < width + height; x += band * 2) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x + band, 0);
      context.lineTo(x + band - height * 0.5, height);
      context.lineTo(x - height * 0.5, height);
      context.fill();
    }
  },
  speed(context, { width, height, second }) {
    const [x, y, far] = [width / 2, height / 2, Math.hypot(width, height) / 2];
    const chance = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
    context.fillStyle = second;
    for (let i = 0; i < 210; i += 1) {
      const angle = ((i + chance(i) * 0.9) / 210) * Math.PI * 2;
      const half = 0.003 + chance(i + 500) * 0.011;
      const reach = far * (0.5 + chance(i + 900) * 0.36);
      context.beginPath();
      context.moveTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
      context.lineTo(x + Math.cos(angle - half) * far * 1.05, y + Math.sin(angle - half) * far * 1.05);
      context.lineTo(x + Math.cos(angle + half) * far * 1.05, y + Math.sin(angle + half) * far * 1.05);
      context.fill();
    }
  },
};

export const cardStamp = (card, ratio) => JSON.stringify([card.style, card.colour, card.second, ratio.toFixed(3)]);

export function paintCard(canvas, card) {
  const { width, height } = canvas;
  const context = canvas.getContext('2d');
  context.fillStyle = card.colour;
  context.fillRect(0, 0, width, height);
  (PAINTERS[card.style] ?? PAINTERS.plain)(context, { width, height, second: card.second });
  return canvas;
}

function paintedSheet(card, stamp, size) {
  if (sheet?.stamp === stamp) return sheet.canvas;
  const canvas = sheet?.canvas ?? document.createElement('canvas');
  sheet = { canvas, stamp: null };
  if (canvas.width !== size.width || canvas.height !== size.height) Object.assign(canvas, size);
  paintCard(canvas, card);
  sheet.stamp = stamp;
  return canvas;
}

export function cardPicture(card, ratio) {
  const stamp = cardStamp(card, ratio);
  const size = { width: Math.round(ratio >= 1 ? LONG_SIDE : LONG_SIDE * ratio), height: Math.round(ratio >= 1 ? LONG_SIDE / ratio : LONG_SIDE) };
  return { ...size, stamp, get source() { return paintedSheet(card, stamp, size); } };
}
