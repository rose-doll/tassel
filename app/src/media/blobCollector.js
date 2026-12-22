const PIECE_BYTES = 4 * 1024 * 1024;

export function createBlobCollector(type) {
  let pieces = [];
  let end = 0;

  function replace(position, blob) {
    const until = position + blob.size;
    let start = 0;
    const next = [];
    let placed = false;
    for (const piece of pieces) {
      const stop = start + piece.size;
      if (stop <= position || start >= until) next.push(piece);
      else {
        if (start < position) next.push(piece.slice(0, position - start));
        if (!placed) { next.push(blob); placed = true; }
        if (stop > until) next.push(piece.slice(until - start));
      }
      start = stop;
    }
    if (!placed) next.push(blob);
    pieces = next;
    end = Math.max(end, until);
  }

  function write({ data, position }) {
    const blob = new Blob([data]);
    if (position > end) { pieces.push(new Blob([new Uint8Array(position - end)])); end = position; }
    if (position === end) { pieces.push(blob); end += blob.size; } else replace(position, blob);
  }

  return {
    writable: new WritableStream({ write }),
    options: { chunked: true, chunkSize: PIECE_BYTES },
    write,
    result: () => new Blob(pieces, { type }),
  };
}
