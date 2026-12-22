import { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output } from 'mediabunny';

export async function soundLength(file) {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    return await (await input.getPrimaryAudioTrack())?.computeDuration() ?? 0;
  } catch {
    return 0;
  } finally {
    input.dispose?.();
  }
}

export async function extractAudio(file) {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    if (!(await input.getPrimaryAudioTrack())) return { blob: null, unreadable: false };
    const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
    const conversion = await Conversion.init({ input, output, video: { discard: true }, showWarnings: false });
    if (!conversion.isValid) return { blob: null, unreadable: true };
    await conversion.execute();
    return { blob: new Blob([output.target.buffer], { type: 'audio/mp4' }), unreadable: false };
  } catch (error) {
    console.warn('Sound could not be read from this video', error);
    return { blob: null, unreadable: true };
  } finally {
    input.dispose?.();
  }
}
