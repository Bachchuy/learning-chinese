"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import { PitchPanel } from "./PitchPanel";
export function StudioRecorder({
  onReview,
  pitchReference,
  maxSeconds = 30,
  onBeforeCapture,
  compact = false,
  guidedReference,
  onResetReview,
  onCaptureState,
  reviewFocus,
}: {
  guidedReference?: string;
  reviewFocus?: string;
  onResetReview?: () => void;
  onCaptureState?: (busy: boolean) => void;
  compact?: boolean;
  onReview: () => void;
  pitchReference?: string;
  maxSeconds?: number;
  onBeforeCapture?: () => void;
}) {
  const [status, setStatus] = useState("idle"),
    [url, setUrl] = useState(""),
    [listened, setListened] = useState(false),
    [captureInfo, setCaptureInfo] = useState(""),
    [sampleHeard, setSampleHeard] = useState(false),
    [audioError, setAudioError] = useState(""),
    [reviewed, setReviewed] = useState(false),
    [playing, setPlaying] = useState<"sample" | "take" | null>(null);
  const example = useRef<HTMLAudioElement>(null),
    take = useRef<HTMLAudioElement>(null);
  const alive = useRef(false),
    stream = useRef<MediaStream | null>(null),
    rec = useRef<MediaRecorder | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    object = useRef("");
  function release() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (timer.current) clearTimeout(timer.current);
      if (rec.current?.state === "recording") {
        rec.current.onstop = null;
        rec.current.stop();
      }
      stream.current?.getTracks().forEach((t) => t.stop());
      if (object.current) URL.revokeObjectURL(object.current);
    };
  }, []);
  function stop() {
    if (rec.current?.state === "recording") rec.current.stop();
  }
  function clear() {
    example.current?.pause();
    take.current?.pause();
    setSampleHeard(false);
    setReviewed(false);
    setPlaying(null);
    setAudioError("");
    onResetReview?.();
    if (object.current) URL.revokeObjectURL(object.current);
    object.current = "";
    setUrl("");
    setListened(false);
  }
  async function start() {
    onBeforeCapture?.();
    clear();
    setStatus("request");
    onCaptureState?.(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined")
        throw Error("unsupported");
      const s = await navigator.mediaDevices.getUserMedia({
        audio:
          pitchReference !== undefined
            ? {
                channelCount: { ideal: 1 },
                sampleRate: { ideal: 48000 },
                autoGainControl: { ideal: false },
                noiseSuppression: { ideal: false },
                echoCancellation: { ideal: false },
              }
            : true,
      });
      if (!alive.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = s;
      const settings = s.getAudioTracks()[0]?.getSettings();
      setCaptureInfo(
        settings
          ? [
              "sample rate " + (settings.sampleRate ?? "không rõ") + " Hz",
              settings.autoGainControl === false ? "AGC tắt" : "AGC bật hoặc không rõ",
              settings.noiseSuppression === false ? "khử nhiễu tắt" : "khử nhiễu bật hoặc không rõ",
              settings.echoCancellation === false ? "khử vọng tắt" : "khử vọng bật hoặc không rõ",
            ].join(" · ")
          : "Không đọc được thiết lập microphone."
      );
      const r = new MediaRecorder(s, { audioBitsPerSecond: 128000 });
      rec.current = r;
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onerror = () => {
        release();
        if (alive.current) {
          setStatus("error");
          onCaptureState?.(false);
        }
      };
      r.onstop = () => {
        release();
        if (!alive.current) return;
        onCaptureState?.(false);
        if (!chunks.length) {
          setStatus("error");
          return;
        }
        object.current = URL.createObjectURL(new Blob(chunks, { type: r.mimeType }));
        setUrl(object.current);
        setStatus("ready");
      };
      r.start();
      setStatus("recording");
      timer.current = setTimeout(stop, Math.min(30, maxSeconds) * 1000);
    } catch {
      release();
      if (alive.current) {
        setStatus("error");
        onCaptureState?.(false);
      }
    }
  }
  async function replay(which: "sample" | "take") {
    const a = which === "sample" ? example.current : take.current;
    if (!a) return;
    if (!a.paused) {
      a.pause();
      return;
    }
    onBeforeCapture?.();
    (which === "sample" ? take.current : example.current)?.pause();
    setAudioError("");
    try {
      a.currentTime = 0;
      await a.play();
    } catch {
      setAudioError("Không phát được âm thanh. Hãy thử lại.");
    }
  }
  useEffect(() => {
    const stopPlayback = () => {
      example.current?.pause();
      take.current?.pause();
    };
    const hide = () => {
      if (document.hidden) stopPlayback();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", stopPlayback);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", stopPlayback);
    };
  }, []);
  const btn =
    "inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-blue-800 focus-visible:outline-2 disabled:opacity-50";
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
      <p className="text-xs text-slate-600">
        Thu âm tối đa {Math.min(30, maxSeconds)} giây. Bản thu giữ trong trình duyệt; tùy chọn phân
        tích local không gửi cloud.
      </p>
      {status === "recording" ? (
        <button className={btn} onClick={stop}>
          <Square className="size-4" /> Dừng thu âm
        </button>
      ) : (
        <button className={btn} disabled={status === "request"} onClick={start}>
          <Mic className="size-4" />
          {status === "request"
            ? "Đang xin quyền…"
            : url && guidedReference
              ? "Thu lại"
              : "Bắt đầu thu âm"}
        </button>
      )}
      {status === "recording" && <p role="status">Đang thu âm…</p>}
      {status === "error" && (
        <p role="alert">Không thu được audio. Kiểm tra microphone hoặc luyện sau.</p>
      )}
      {url && (
        <>
          {guidedReference ? (
            <div className="space-y-2">
              <h3 className="font-semibold">Nghe đối chiếu</h3>
              <audio
                ref={example}
                src={guidedReference}
                preload="none"
                onPlay={() => setPlaying("sample")}
                onPause={() => setPlaying((p) => (p === "sample" ? null : p))}
                onEnded={() => {
                  setSampleHeard(true);
                  setPlaying(null);
                }}
                onError={() => setAudioError("Không có bản mẫu để đối chiếu.")}
              />
              <audio
                ref={take}
                src={url}
                preload="metadata"
                onPlay={() => setPlaying("take")}
                onPause={() => setPlaying((p) => (p === "take" ? null : p))}
                onEnded={() => {
                  setListened(true);
                  setPlaying(null);
                }}
                onError={() => setAudioError("Không phát được bản thu.")}
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  className={btn + " justify-center"}
                  aria-pressed={playing === "sample"}
                  onClick={() => void replay("sample")}
                >
                  <Volume2 className="size-4 shrink-0" />{" "}
                  {playing === "sample" ? "Dừng mẫu" : "Nghe mẫu đối chiếu"}
                </button>
                <button
                  className={btn + " justify-center"}
                  aria-pressed={playing === "take"}
                  onClick={() => void replay("take")}
                >
                  <Volume2 className="size-4 shrink-0" />{" "}
                  {playing === "take" ? "Dừng bản thu" : "Nghe giọng bạn"}
                </button>
              </div>
              <p className="text-xs text-slate-600" role="status">
                {sampleHeard ? "Đã phát hết mẫu" : "Chưa nghe hết mẫu"} ·{" "}
                {listened ? "Đã phát hết bản thu" : "Chưa nghe hết bản thu"}
              </p>
              {reviewFocus && <p className="text-sm">{reviewFocus}</p>}
              {audioError && (
                <p role="alert" className="text-sm">
                  {audioError}
                </p>
              )}
            </div>
          ) : (
            <audio controls src={url} className="w-full" onEnded={() => setListened(true)} />
          )}{" "}
          <div className="flex flex-wrap gap-2">
            <button
              className={btn}
              disabled={
                !listened ||
                Boolean(guidedReference && !sampleHeard) ||
                Boolean(guidedReference && reviewed)
              }
              onClick={() => {
                if (guidedReference) setReviewed(true);
                onReview();
              }}
            >
              {guidedReference && reviewed ? "Đã tự đối chiếu" : "Đã nghe lại và tự đối chiếu"}
            </button>
            <button
              className={btn}
              onClick={() => {
                clear();
                setStatus("idle");
              }}
            >
              Xóa bản thu
            </button>
          </div>
          {pitchReference !== undefined && !compact && (
            <p className="text-xs text-slate-600">
              {captureInfo}. Định dạng ghi âm do trình duyệt chọn, không bảo đảm PCM không nén.
            </p>
          )}
          {pitchReference !== undefined && (
            <PitchPanel compact={compact} key={url} recording={url} reference={pitchReference} />
          )}{" "}
        </>
      )}
      <p className="text-xs text-slate-600">
        {guidedReference
          ? "AI chưa kết luận phát âm đúng hay sai."
          : "Tự đánh giá, chưa chấm phát âm tự động."}
      </p>
    </div>
  );
}
