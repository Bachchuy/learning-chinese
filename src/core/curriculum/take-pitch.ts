import type { PitchTrace } from "./pitch-analysis";
import { analyzePitchOffThread } from "./pitch-client";

type Analyze = (samples: Float32Array, rate: number, signal?: AbortSignal) => Promise<PitchTrace>;
type Run = { controller: AbortController; promise: Promise<PitchTrace>; users: number };
const canceled = () => new DOMException("Canceled", "AbortError");

// One lazy NCCF computation per take, shared by the sentence graph and
// syllable inspector. A consumer cancel does not cancel another consumer;
// when the last consumer leaves, terminate the underlying pitch worker.
export class TakePitch {
  private cached: PitchTrace | null = null;
  private pending: Run | null = null;
  constructor(
    private samples: Float32Array,
    private rate: number,
    private analyze: Analyze = analyzePitchOffThread
  ) {}
  get = (signal?: AbortSignal): Promise<PitchTrace> => {
    if (signal?.aborted) return Promise.reject(canceled());
    if (this.cached) return Promise.resolve(this.cached);
    if (!this.pending) {
      const controller = new AbortController();
      const run: Run = {
        controller,
        users: 0,
        promise: Promise.resolve().then(() => {
          if (controller.signal.aborted) throw canceled();
          return this.analyze(this.samples, this.rate, controller.signal);
        }),
      };
      this.pending = run;
      void run.promise
        .then(
          (value) => {
            if (this.pending === run && !controller.signal.aborted) this.cached = value;
          },
          () => {}
        )
        .finally(() => {
          if (this.pending === run) this.pending = null;
        });
    }
    const run = this.pending;
    run.users++;
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = () => {
        if (settled) return false;
        settled = true;
        signal?.removeEventListener("abort", abort);
        run.controller.signal.removeEventListener("abort", abort);
        run.users--;
        return true;
      };
      const abort = () => {
        if (!finish()) return;
        if (!run.users && this.pending === run) {
          this.pending = null;
          run.controller.abort();
        }
        reject(canceled());
      };
      signal?.addEventListener("abort", abort, { once: true });
      run.controller.signal.addEventListener("abort", abort, { once: true });
      run.promise.then(
        (value) => {
          if (finish()) resolve(value);
        },
        (err) => {
          if (finish()) reject(err);
        }
      );
      if (signal?.aborted || run.controller.signal.aborted) abort();
    });
  };
  dispose = () => {
    const run = this.pending;
    this.pending = null;
    this.cached = null;
    run?.controller.abort();
  };
}
