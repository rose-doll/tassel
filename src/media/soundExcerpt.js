import { ALL_FORMATS, BlobSource, BufferTarget, EncodedAudioPacketSource, EncodedPacketSink, Input, Mp4OutputFormat, Output } from 'mediabunny';

const RUN_UP_SECONDS = 0.2;

export async function soundExcerpt(blob, from, to, { longerThan = 0 } = {}) {
  const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track || track.codec !== 'aac' || (await track.computeDuration()) <= longerThan) return null;
    const sink = new EncodedPacketSink(track);
    const first = (await sink.getPacket(Math.max(0, from - RUN_UP_SECONDS))) ?? (await sink.getFirstPacket());
    if (!first) return null;
    const source = new EncodedAudioPacketSource('aac');
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
    output.addAudioTrack(source);
    await output.start();
    const about = { decoderConfig: await track.getDecoderConfig() };
    for await (const packet of sink.packets(first)) {
      if (packet.timestamp > to) break;
      await source.add(packet.clone({ timestamp: packet.timestamp - first.timestamp }), about);
    }
    await output.finalize();
    return { blob: new Blob([output.target.buffer], { type: 'audio/mp4' }), startsAt: first.timestamp };
  } finally {
    input.dispose?.();
  }
}
