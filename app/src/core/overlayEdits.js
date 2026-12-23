export const overlayTime = ({ offset = 0, speed = 1 }, localT) => offset + localT * speed;

export const continuedOverlay = (overlay, cut) => ({ ...overlay, offset: Math.max(0, overlayTime(overlay, cut)) });

export const swapOverlay = (item, { id, colour, blend }) => ({ ...item, overlay: { ...item.overlay, id, colour, offset: 0 }, blend });
