import type { PitchTrace } from "./pitch-analysis";
export function analyzePitchOffThread(
  samples: Float32Array,
  rate: number,
  signal?: AbortSignal
): Promise<PitchTrace> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(Error("Canceled"));
      return;
    }
    let w: Worker;
    try {
      w = new Worker(new URL("./pitch.worker.ts", import.meta.url), { type: "module" });
    } catch (e) {
      reject(e);
      return;
    }
    const finish = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      w.terminate();
    };
    const abort = () => {
      finish();
      reject(Error("Canceled"));
    };
    const timer = setTimeout(() => {
      finish();
      reject(Error("Pitch analysis timeout"));
    }, 30000);
    signal?.addEventListener("abort", abort, { once: true });
    w.onmessage = (e) => {
      finish();
      if (e.data?.ok) resolve(e.data.trace);
      else reject(Error("Pitch analysis failed"));
    };
    w.onerror = () => {
      finish();
      reject(Error("Pitch worker failed"));
    };
    const copy = samples.slice();
    try {
      w.postMessage({ samples: copy, rate }, [copy.buffer]);
    } catch (e) {
      finish();
      reject(e);
    }
  });
}
