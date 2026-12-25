// Mono PCM16 WAV for playback. Analysis can use the original Float32 samples.
export function encodeWav(samples: Float32Array, rate: number): ArrayBuffer {
  if (!Number.isInteger(rate) || rate < 8000 || rate > 192000 || samples.length > rate * 8)
    throw Error("Invalid PCM dimensions");
  const out = new ArrayBuffer(44 + samples.length * 2),
    v = new DataView(out);
  const tag = (at: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i));
  };
  tag(0, "RIFF");
  v.setUint32(4, out.byteLength - 8, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  tag(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i];
    if (!Number.isFinite(x)) throw Error("Invalid PCM sample");
    const y = Math.max(-1, Math.min(1, x));
    v.setInt16(44 + i * 2, Math.round(y * (y < 0 ? 32768 : 32767)), true);
  }
  return out;
}
export function waveform(samples: Float32Array, bins = 120) {
  if (!Number.isInteger(bins) || bins < 1 || bins > 1000) return [];
  const count = Math.min(bins, samples.length);
  return Array.from({ length: count }, (_, i) => {
    let low = 0,
      high = 0;
    for (
      let j = Math.floor((i * samples.length) / count);
      j < Math.floor(((i + 1) * samples.length) / count);
      j++
    ) {
      low = Math.min(low, samples[j]);
      high = Math.max(high, samples[j]);
    }
    return { low, high };
  });
}
