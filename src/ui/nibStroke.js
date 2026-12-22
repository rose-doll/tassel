const NIB = { across: 1.34, down: 0.62, width: 1.62 };
const AXES = { M: 'xy', L: 'xy', T: 'xy', H: 'x', V: 'y', C: 'xyxyxy', S: 'xyxy', Q: 'xyxy', A: 'xy-ffxy', Z: '' };
const NUMBER = /^[\s,]*([-+]?(?:\d+\.?\d*|\.\d+))/;
const FLAG = /^[\s,]*([01])/;

function squeeze(path) {
  return path.replace(/([a-z])([^a-z]*)/gi, (_, command, text) => {
    const axes = AXES[command.toUpperCase()];
    let rest = text;
    let out = command;
    while (axes && rest.trim()) {
      for (const axis of axes) {
        const found = rest.match(axis === 'f' ? FLAG : NUMBER);
        if (!found) return out;
        rest = rest.slice(found[0].length);
        const shrink = { x: NIB.across, y: NIB.down }[axis] ?? 1;
        out += ` ${Math.round((Number(found[1]) / shrink) * 1000) / 1000}`;
      }
    }
    return out;
  });
}

export const nibStroke = (path) =>
  `<path class="nib" transform="scale(${NIB.across} ${NIB.down})" stroke-width="${NIB.width}" d="${squeeze(path)}"/>`;
