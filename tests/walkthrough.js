import { ALL_FORMATS, AudioBufferSink, BlobSource, CanvasSink, Input } from 'mediabunny';

export async function inspectVideo(blob, times = []) {
  const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
  const video = await input.getPrimaryVideoTrack();
  const audio = await input.getPrimaryAudioTrack();
  const stats = await video.computePacketStats();
  const sink = new CanvasSink(video, { width: 72 });
  const colours = [];
  for (const t of times) {
    const { canvas } = await sink.getCanvas(t);
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    let [r, g, b] = [0, 0, 0];
    for (let i = 0; i < data.length; i += 4) { r += data[i]; g += data[i + 1]; b += data[i + 2]; }
    colours.push([r, g, b].map((sum) => Math.round((sum * 4) / data.length)));
  }
  const loudness = [];
  if (audio) {
    for await (const { buffer, timestamp } of new AudioBufferSink(audio).buffers()) {
      const samples = buffer.getChannelData(0);
      const second = Math.floor(timestamp * 2);
      loudness[second] = Math.max(loudness[second] ?? 0, Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length));
    }
  }
  return {
    size: [video.displayWidth, video.displayHeight], frames: stats.packetCount, fps: Math.round(stats.averagePacketRate),
    seconds: await input.computeDuration(), bytes: blob.size, colours, halfSecondLoudness: loudness.map((v) => Math.round(v * 1000) / 1000),
  };
}
