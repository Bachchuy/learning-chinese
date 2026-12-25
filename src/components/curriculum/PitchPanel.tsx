"use client";
import { useEffect, useRef, useState } from "react";
import { relativePitch, type PitchTrace } from "@/core/curriculum/speaking-studio";
import { analyzePitchOffThread } from "@/core/curriculum/pitch-client";
export function PitchPanel({
  recording,
  reference,
  pcm,
  getUserPitch,
  compact = false,
}: {
  compact?: boolean;
  recording: string;
  reference?: string;
  pcm?: { samples: Float32Array; rate: number };
  getUserPitch?: (signal?: AbortSignal) => Promise<PitchTrace>;
}) {
  const [data, setData] = useState<{ user: PitchTrace; sample?: PitchTrace } | null>(null),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false),
    [absolute, setAbsolute] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    const cancel = () => active.current?.abort();
    const hide = () => {
      if (document.hidden) cancel();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", cancel);
    return () => {
      cancel();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", cancel);
    };
  }, []);
  async function analyze() {
    if (active.current) return;
    const c = new AbortController();
    active.current = c;
    setBusy(true);
    setStatus("");
    setData(null);
    let ctx: AudioContext | undefined;
    try {
      const decode = async (url: string) => {
        const r = await fetch(url, {
          signal: c.signal,
          credentials: "same-origin",
          redirect: "error",
        });
        if (!r.ok) throw Error("Audio unavailable");
        const buffer = await r.arrayBuffer();
        if (c.signal.aborted) throw Error("Canceled");
        ctx ??= new AudioContext();
        const a = await ctx.decodeAudioData(buffer);
        if (c.signal.aborted) throw Error("Canceled");
        return analyzePitchOffThread(a.getChannelData(0), a.sampleRate, c.signal);
      };
      const user = getUserPitch
        ? await getUserPitch(c.signal)
        : pcm
          ? await analyzePitchOffThread(pcm.samples, pcm.rate, c.signal)
          : await decode(recording);
      let sample: PitchTrace | undefined;
      if (reference && !c.signal.aborted)
        try {
          sample = await decode(reference);
        } catch {}
      if (c.signal.aborted) return;
      setData({ user, sample });
      if (user.quality.issues.includes("clipped"))
        setStatus("Bản thu có dấu hiệu vỡ âm. Giảm âm lượng hoặc lùi xa microphone rồi thu lại.");
      else if (user.quality.issues.length || !user.median || user.voiced < 0.2)
        setStatus("Chưa đủ đoạn hữu thanh rõ. Thử đọc một âm tiết trong môi trường yên tĩnh.");
      else if (!sample?.median) setStatus("Chưa có đường cao độ mẫu đủ rõ.");
    } catch {
      if (active.current === c)
        setStatus(
          c.signal.aborted ? "Đã dừng phân tích." : "Không phân tích được âm thanh. Hãy thử lại."
        );
    } finally {
      if (ctx) await ctx.close().catch(() => {});
      if (active.current === c) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  const domain = Math.max(data?.user.duration ?? 0, data?.sample?.duration ?? 0, 0.1);
  function graph(t: PitchTrace, color: string, label: string) {
    const points = absolute
      ? t.points.map((p) => ({ time: p.time, value: p.hz }))
      : relativePitch(t);
    const strongLines: string[] = [],
      weakLines: string[] = [];
    let previous: { x: number; y: number; weak: boolean } | null = null;
    const weakCount = t.points.filter((p) => p.hz !== null && p.confidence < 0.8).length;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (
        p.value === null ||
        !t.duration ||
        (absolute ? p.value < 55 || p.value > 650 : Math.abs(p.value) > 12)
      ) {
        previous = null;
        continue;
      }
      const x = 36 + (p.time / domain) * 276,
        y = absolute ? 129 - ((p.value - 55) / 595) * 108 : 75 - p.value * 4.5,
        weak = t.points[i].confidence < 0.8;
      if (previous)
        (previous.weak || weak ? weakLines : strongLines).push(
          `M${previous.x.toFixed(1)} ${previous.y.toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)}`
        );
      previous = { x, y, weak };
    }
    return (
      <div className="min-w-0 space-y-2 rounded-xl border border-slate-200 p-3">
        <p className="text-sm font-semibold" style={{ color }}>
          {label}
        </p>
        <p className="text-xs tabular-nums text-slate-600">
          {compact ? "Đoạn phân tích: " : ""}
          {t.duration.toFixed(2)} s
          {!compact && " · F0 trung vị: " + (t.median ? Math.round(t.median) + " Hz" : "—")}
        </p>
        {t.quality.issues.length || !t.median || t.voiced < 0.2 ? (
          <p className="text-xs text-slate-600">Không đủ dữ liệu đáng tin cậy.</p>
        ) : (
          <svg
            viewBox="0 0 330 150"
            role="img"
            aria-label={label + " – cao độ theo thời gian"}
            className="w-full max-w-lg"
          >
            <path
              d="M36 21H312 M36 75H312 M36 129H312"
              stroke="#CBD5E1"
              fill="none"
              strokeDasharray="4 4"
            />
            <g fill="#475569" fontSize="10">
              <text x="0" y="24">
                {compact ? "Cao" : absolute ? "650" : "+12"}
              </text>
              <text x="15" y="78">
                {compact ? "" : absolute ? "353" : "0"}
              </text>
              <text x="1" y="132">
                {compact ? "Thấp" : absolute ? "55" : "−12"}
              </text>
              <text x="36" y="145">
                0 s
              </text>
              <text x="312" y="145" textAnchor="end">
                {domain.toFixed(2)} s
              </text>
            </g>
            <path
              d={strongLines.join(" ")}
              stroke={color}
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d={weakLines.join(" ")}
              stroke={color}
              strokeWidth="2"
              strokeDasharray="2 2"
              opacity=".45"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        )}
        {!compact && (
          <details className="text-xs text-slate-600">
            <summary className="min-h-11 cursor-pointer py-3 font-medium">
              Thông số tín hiệu
            </summary>
            <p>
              Đoạn hữu thanh: {Math.round(t.voiced * 100)}% · {weakCount} khung tuần hoàn yếu · RMS{" "}
              {t.quality.rmsDb.toFixed(1)} dBFS · clipping{" "}
              {(t.quality.clippedFraction * 100).toFixed(2)}%
            </p>
          </details>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
      <div>
        <h3 className="font-semibold text-slate-900">So sánh giọng mẫu và giọng bạn</h3>
        <p className="mt-1 text-sm text-slate-600">
          Quan sát hướng giọng và thời lượng bản thu. Đây không phải điểm số.
        </p>
      </div>
      <button
        disabled={busy}
        className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-blue-800 disabled:opacity-50"
        onClick={analyze}
      >
        {busy ? "Đang phân tích…" : "Xem đường cao độ"}
      </button>
      {busy && (
        <button
          className="min-h-11 px-3 text-sm"
          onClick={() => {
            active.current?.abort();
            active.current = null;
            setBusy(false);
            setStatus("Đã hủy phân tích.");
          }}
        >
          Hủy phân tích
        </button>
      )}
      {status && (
        <p role="status" className="text-sm text-slate-700">
          {status}
        </p>
      )}
      {data && (
        <>
          {!compact && (
            <button
              className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm"
              onClick={() => setAbsolute((v) => !v)}
            >
              {absolute ? "Xem bán âm tương đối" : "Xem F0 tuyệt đối (Hz)"}
            </button>
          )}
          <p className="text-xs text-slate-600">
            {compact
              ? "Quan sát hướng lên xuống của từng giọng, không cần giống độ cao. Thời lượng gồm cả khoảng im lặng, không phải tốc độ phát âm. Hai bản thu chưa căn chỉnh thời gian."
              : (absolute ? "Hz tuyệt đối" : "Bán âm so với trung vị riêng của mỗi bản thu") +
                " · Cùng thang thời gian; hai bản thu chưa được căn chỉnh với nhau."}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.sample ? (
              graph(data.sample, "#1D4ED8", "Bản thu mẫu")
            ) : (
              <div className="rounded-xl border border-slate-200 p-3 text-sm text-slate-600">
                Chưa có cao độ mẫu để đối chiếu.
              </div>
            )}
            {graph(data.user, "#0369A1", "Giọng của bạn")}
          </div>
        </>
      )}
      {!compact && (
        <details className="text-xs leading-5 text-slate-600">
          <summary className="min-h-11 cursor-pointer py-3 font-medium">
            Cách đọc đồ thị và giới hạn
          </summary>
          <p>
            Thử nghiệm F0 cục bộ, tối đa 8 giây. Trục đứng: Hz tuyệt đối hoặc bán âm so với trung vị
            của từng bản thu; khoảng trống là đoạn không xác định được cao độ. Nét mờ đứt biểu thị
            độ tuần hoàn yếu (ngưỡng minh họa 0,8), không phải xác suất phát âm sai. Ước lượng F0
            bằng tương quan chuẩn hóa và theo dõi nhiều ứng viên, không phải Praat; chưa hiệu chuẩn
            trên giọng người học. Không căn chỉnh âm tiết, không chấm điểm thanh điệu hoặc phát âm.
          </p>
        </details>
      )}
    </div>
  );
}
