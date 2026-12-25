// YIN-inspired estimator (de Cheveigné & Kawahara, JASA 2002, DOI 10.1121/1.1458024).
// Not Praat, not a validated Mandarin pronunciation scorer. No inferred tone scores.
export type PitchPoint = { time: number; hz: number | null; confidence: number };
export type SignalQuality = {
  rmsDb: number;
  peak: number;
  clippedFraction: number;
  duration: number;
  issues: ("short" | "quiet" | "clipped" | "invalid")[];
};
export type PitchTrace = {
  points: PitchPoint[];
  duration: number;
  median: number | null;
  voiced: number;
  quality: SignalQuality;
};
export function signalQuality(samples: Float32Array, rate: number): SignalQuality {
  const issues: SignalQuality["issues"] = [];
  let energy = 0,
    peak = 0,
    clipped = 0;
  const duration = Number.isFinite(rate) && rate > 0 ? samples.length / rate : 0;
  for (const v of samples) {
    if (!Number.isFinite(v)) {
      if (!issues.includes("invalid")) issues.push("invalid");
      continue;
    }
    energy += v * v;
    peak = Math.max(peak, Math.abs(v));
    if (Math.abs(v) >= 0.995) clipped++;
  }
  const rmsDb = 20 * Math.log10(Math.max(1e-8, Math.sqrt(energy / Math.max(1, samples.length))));
  const clippedFraction = clipped / Math.max(1, samples.length);
  if (duration < 0.25) issues.push("short");
  if (rmsDb < -45) issues.push("quiet");
  if (clippedFraction >= 0.005) issues.push("clipped");
  if (!Number.isFinite(rate) || rate < 8000 || rate > 192000) issues.push("invalid");
  return { rmsDb, peak, clippedFraction, duration, issues };
}
export function estimatePitchYin(samples: Float32Array, rate: number): PitchTrace {
  const valid = Number.isFinite(rate) && rate >= 8000 && rate <= 192000;
  const raw = valid ? samples.subarray(0, Math.floor(rate * 8)) : new Float32Array();
  const quality = signalQuality(raw, rate),
    duration = quality.duration;
  const empty = { points: [], duration, median: null, voiced: 0, quality };
  if (quality.issues.includes("invalid") || !raw.length) return empty;
  // Two-pole low pass before bounded decimation, reducing high-harmonic dominance.
  const stride = Math.max(1, Math.floor(rate / 12000)),
    sr = rate / stride,
    n = Math.floor(raw.length / stride),
    x = new Float32Array(n);
  const alpha = 1 - Math.exp((-2 * Math.PI * 1100) / rate);
  let a = 0,
    b = 0;
  for (let i = 0; i < n * stride; i++) {
    a += alpha * (raw[i] - a);
    b += alpha * (a - b);
    if (i % stride === stride - 1) x[Math.floor(i / stride)] = b;
  }
  const minLag = Math.floor(sr / 650),
    maxLag = Math.ceil(sr / 55),
    window = Math.round(sr * 0.04),
    hop = Math.round(sr * 0.01),
    span = window + maxLag + 2;
  const points: PitchPoint[] = [];
  const diff = new Float64Array(maxLag + 2),
    cmnd = new Float64Array(maxLag + 2);
  for (let start = 0; start + span <= n; start += hop) {
    let sum = 0,
      energy = 0;
    for (let j = 0; j < window; j++) {
      const z = x[start + j];
      sum += z;
      energy += z * z;
    }
    const rms = Math.sqrt(Math.max(0, energy / window - (sum / window) ** 2));
    let hz: number | null = null,
      confidence = 0;
    if (rms >= 0.004) {
      function search(width: number, limit: number, threshold: number, fallback: number) {
        diff[0] = 0;
        cmnd[0] = 1;
        let running = 0;
        for (let lag = 1; lag <= limit + 1; lag++) {
          const base = start + Math.floor((span - width - lag) / 2);
          let d = 0;
          for (let j = 0; j < width; j++) {
            const delta = x[base + j] - x[base + j + lag];
            d += delta * delta;
          }
          diff[lag] = d;
          running += d;
          cmnd[lag] = running > 1e-16 ? (d * lag) / running : 1;
        }
        let best = 0;
        for (let lag = Math.max(2, minLag); lag <= limit; lag++) {
          if (cmnd[lag] < threshold) {
            while (lag < limit && cmnd[lag + 1] < cmnd[lag]) lag++;
            best = lag;
            break;
          }
        }
        if (!best) {
          let low = fallback;
          for (let lag = Math.max(2, minLag); lag <= limit; lag++) {
            if (cmnd[lag] < low && cmnd[lag] <= cmnd[lag - 1] && cmnd[lag] < cmnd[lag + 1]) {
              best = lag;
              low = cmnd[lag];
            }
          }
        }
        if (best) {
          const l = cmnd[best - 1],
            m = cmnd[best],
            r = cmnd[best + 1],
            den = l - 2 * m + r;
          const offset = den > 1e-12 ? Math.max(-0.5, Math.min(0.5, (0.5 * (l - r)) / den)) : 0;
          const candidate = sr / (best + offset);
          if (candidate >= 55 && candidate <= 650) {
            hz = candidate;
            confidence = 1 - m;
          }
        }
      }
      search(window, maxLag, 0.15, 0.23);
      // Rapid pitch motion can decorrelate a long frame. A shorter, centered pass
      // is permitted only above 100 Hz and with stricter periodicity.
      if (hz === null) search(Math.round(sr * 0.024), Math.floor(sr / 100), 0.12, 0.18);
    }
    // Fixed frame-center timestamps are monotonic even when voicing changes.
    points.push({ time: (start + span / 2) / sr, hz, confidence });
  }
  // Suppress isolated jumps or voiced points, never bridge unvoiced gaps.
  const copy = points.map((p) => ({ ...p }));
  for (let i = 1; i < points.length - 1; i++) {
    const a = copy[i - 1].hz,
      b = copy[i].hz,
      c = copy[i + 1].hz;
    if (b !== null && a === null && c === null) {
      points[i].hz = null;
      points[i].confidence = 0;
    } else if (
      a &&
      b &&
      c &&
      Math.abs(Math.log2(a / c)) < 0.12 &&
      Math.abs(Math.log2(b / a)) > 0.45 &&
      Math.abs(Math.log2(b / c)) > 0.45
    ) {
      points[i].hz = null;
      points[i].confidence = 0;
    }
  }
  const values = points.flatMap((p) => (p.hz === null ? [] : [p.hz])).sort((a, b) => a - b);
  return {
    points,
    duration,
    median: values.length >= 5 ? values[Math.floor(values.length / 2)] : null,
    voiced: points.length ? values.length / points.length : 0,
    quality,
  };
}
export function relativePitch(trace: PitchTrace) {
  return trace.points.map((p) => ({
    time: p.time,
    value: p.hz && trace.median ? 12 * Math.log2(p.hz / trace.median) : null,
  }));
}

// Multi-candidate normalized cross correlation and temporal path decoding.
// Inspired by general pitch-tracking literature; not a port of Praat or pYIN.
type Candidate = { hz: number | null; confidence: number; cost: number };
export function trackCandidates(frames: readonly Candidate[][]): Candidate[] {
  if (!frames.length) return [];
  const back: number[][] = [];
  let costs = frames[0].map((c) => c.cost);
  back.push([]);
  for (let i = 1; i < frames.length; i++) {
    const prev = frames[i - 1],
      row = frames[i],
      links: number[] = [];
    costs = row.map((c) => {
      let best = Infinity,
        index = 0;
      for (let j = 0; j < prev.length; j++) {
        const p = prev[j];
        const transition =
          c.hz && p.hz
            ? Math.min(1.5, 0.36 * Math.abs(Math.log2(c.hz / p.hz)))
            : c.hz === p.hz
              ? 0
              : 0.12;
        const v = costs[j] + transition;
        if (v < best) {
          best = v;
          index = j;
        }
      }
      links.push(index);
      return best + c.cost;
    });
    back.push(links);
  }
  let index = costs.indexOf(Math.min(...costs));
  const chosen: Candidate[] = [];
  for (let i = frames.length - 1; i >= 0; i--) {
    chosen.push(frames[i][index]);
    index = back[i][index];
  }
  return chosen.reverse();
}
export function estimatePitch(samples: Float32Array, rate: number): PitchTrace {
  const valid = Number.isFinite(rate) && rate >= 8000 && rate <= 192000;
  const raw = valid ? samples.subarray(0, Math.floor(rate * 8)) : new Float32Array();
  const quality = signalQuality(raw, rate),
    duration = quality.duration;
  if (!raw.length || quality.issues.includes("invalid"))
    return { points: [], duration, median: null, voiced: 0, quality };
  const stride = Math.max(1, Math.floor(rate / 12000)),
    sr = rate / stride,
    n = Math.floor(raw.length / stride),
    x = new Float32Array(n);
  // Zero-phase low pass (two cascaded one-pole passes in opposing directions).
  const alpha = 1 - Math.exp((-2 * Math.PI * 1000) / rate);
  const filtered = new Float32Array(raw.length);
  let a = 0;
  for (let i = 0; i < raw.length; i++) {
    a += alpha * (raw[i] - a);
    filtered[i] = a;
  }
  a = 0;
  for (let i = raw.length - 1; i >= 0; i--) {
    a += alpha * (filtered[i] - a);
    if (i % stride === 0 && i / stride < n) x[i / stride] = a;
  }
  const minLag = Math.floor(sr / 650),
    maxLag = Math.ceil(sr / 55),
    hop = Math.round(sr * 0.01),
    width = Math.round(sr * 0.035),
    span = width + maxLag + 2;
  const rows: Candidate[][] = [],
    times: number[] = [];
  const corr = new Float64Array(maxLag + 2);
  for (let start = 0; start + span <= n; start += hop) {
    const center = start + span / 2;
    times.push(center / sr);
    let energy = 0,
      mean = 0;
    const central = Math.floor(center - width / 2);
    for (let j = 0; j < width; j++) {
      const v = x[central + j];
      energy += v * v;
      mean += v;
    }
    const rms = Math.sqrt(Math.max(0, energy / width - (mean / width) ** 2));
    const candidates: Candidate[] = [{ hz: null, confidence: 0, cost: 0 }];
    if (rms >= 0.003) {
      // Correlation is invariant to changing signal amplitude; compare centered
      // windows and shorten them for faster pitch changes without filling gaps.
      for (const w of [width, Math.round(sr * 0.022)]) {
        const limit = w === width ? maxLag : Math.floor(sr / 90);
        for (let lag = Math.max(1, minLag - 1); lag <= limit + 1; lag++) {
          const begin = Math.floor(center - (w + lag) / 2);
          let aa = 0,
            bb = 0,
            ab = 0,
            sa = 0,
            sb = 0;
          for (let j = 0; j < w; j++) {
            const u = x[begin + j],
              v = x[begin + j + lag];
            aa += u * u;
            bb += v * v;
            ab += u * v;
            sa += u;
            sb += v;
          }
          aa -= (sa * sa) / w;
          bb -= (sb * sb) / w;
          ab -= (sa * sb) / w;
          corr[lag] = aa > 1e-10 && bb > 1e-10 ? ab / Math.sqrt(aa * bb) : 0;
        }
        for (let lag = Math.max(2, minLag); lag <= limit; lag++) {
          const l = corr[lag - 1],
            m = corr[lag],
            r = corr[lag + 1];
          if (m < (w === width ? 0.52 : 0.64) || m < l || m <= r) continue;
          const den = l - 2 * m + r,
            delta = den < -1e-12 ? Math.max(-0.5, Math.min(0.5, (0.5 * (l - r)) / den)) : 0,
            hz = sr / (lag + delta);
          if (hz < 55 || hz > 650) continue;
          const confidence = Math.min(1, m - 0.25 * (l - r) * delta);
          const cost = 0.58 - confidence + 0.035 * Math.log2(650 / hz) + (w === width ? 0 : 0.085);
          const c = { hz, confidence, cost };
          const idx = candidates.findIndex(
            (v) => v.hz !== null && Math.abs(Math.log2(v.hz / hz)) < 0.035
          );
          if (idx < 0) candidates.push(c);
          else if (cost < candidates[idx].cost) candidates[idx] = c;
        }
      }
    }
    rows.push([
      candidates[0],
      ...candidates
        .slice(1)
        .sort((a, b) => a.cost - b.cost)
        .slice(0, 8),
    ]);
  }
  const path = trackCandidates(rows);
  const points = path.map((p, i) => ({ time: times[i], hz: p.hz, confidence: p.confidence }));
  const values = points.flatMap((p) => (p.hz === null ? [] : [p.hz])).sort((a, b) => a - b);
  return {
    points,
    duration,
    median: values.length >= 5 ? values[Math.floor(values.length / 2)] : null,
    voiced: points.length ? values.length / points.length : 0,
    quality,
  };
}
