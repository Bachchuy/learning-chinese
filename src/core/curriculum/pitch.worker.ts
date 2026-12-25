import { estimatePitch } from "./pitch-analysis";
self.onmessage = (e: MessageEvent<{ samples: Float32Array; rate: number }>) => {
  try {
    self.postMessage({ ok: true, trace: estimatePitch(e.data.samples, e.data.rate) });
  } catch {
    self.postMessage({ ok: false });
  }
};
