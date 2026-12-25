// Resample the existing mono take in memory; never open the microphone again.
export async function resamplePcm16k(
  samples: Float32Array,
  rate: number,
  signal?: AbortSignal
): Promise<Float32Array> {
  if (
    !Number.isInteger(rate) ||
    rate < 8000 ||
    rate > 192000 ||
    samples.length < rate * 0.25 ||
    samples.length > rate * 8 ||
    !samples.every((v) => Number.isFinite(v) && Math.abs(v) <= 1.001)
  )
    throw Error("Invalid PCM");
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  if (rate === 16000) return samples.slice();
  const ctx = new OfflineAudioContext(1, Math.ceil((samples.length * 16000) / rate), 16000);
  const input = ctx.createBuffer(1, samples.length, rate);
  input.copyToChannel(new Float32Array(samples), 0);
  const source = ctx.createBufferSource();
  source.buffer = input;
  source.connect(ctx.destination);
  source.start();
  const output = await ctx.startRendering();
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  return new Float32Array(output.getChannelData(0));
}
