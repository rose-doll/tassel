const HEADER_BYTES = 16;
const LONG_SIZE_MARK = 1;
const TO_THE_END_MARK = 0;
const SMALLEST_BOX = 8;

async function boxAt(file, start) {
  const header = new DataView(await file.slice(start, start + HEADER_BYTES).arrayBuffer());
  const type = String.fromCharCode(...[4, 5, 6, 7].map((i) => header.getUint8(i)));
  const size = header.getUint32(0);
  if (size === TO_THE_END_MARK) return { type, size: file.size - start };
  return { type, size: size === LONG_SIZE_MARK && header.byteLength === HEADER_BYTES ? Number(header.getBigUint64(8)) : size };
}

export async function isCutShort(file) {
  for (let start = 0; start + SMALLEST_BOX <= file.size;) {
    const { type, size } = await boxAt(file, start);
    if ((start === 0 && type !== 'ftyp') || size < SMALLEST_BOX) return false;
    if (type === 'mdat' && start + size > file.size) return true;
    start += size;
  }
  return false;
}
