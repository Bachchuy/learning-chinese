import type { RefObject } from "react";
import { Volume2 } from "lucide-react";
import { SECONDARY_BUTTON_CLASS } from "./types";

export function FullTrackAudioPanel({
  fullTrack,
  fullPlayer,
  candidatePlayer,
  candidateCount,
  candidateStatus,
  onFullPlay,
  onStopCandidate,
  onCandidateError,
}: {
  fullTrack: string;
  fullPlayer: RefObject<HTMLAudioElement | null>;
  candidatePlayer: RefObject<HTMLAudioElement | null>;
  candidateCount: number;
  candidateStatus: string;
  onFullPlay: () => void;
  onStopCandidate: () => void;
  onCandidateError: () => void;
}) {
  return (
    <aside className="rounded-2xl border border-blue-200 bg-blue-50 p-4 space-y-2">
      <p className="font-semibold text-blue-900">
        <Volume2 className="inline size-5" /> Audio giáo trình — toàn bài
      </p>
      <audio
        ref={fullPlayer}
        onPlay={onFullPlay}
        key={fullTrack}
        controls
        preload="none"
        src={fullTrack}
        className="w-full max-w-full"
        aria-label="Nghe toàn bộ bản thu giáo trình"
      />
      <p className="text-xs text-slate-700">
        Bản thu gốc; chưa đồng bộ hoàn toàn theo từng câu hoặc từ vựng.
      </p>
      {candidateCount > 0 && (
        <p className="text-xs text-slate-700">
          Có {candidateCount} mục nghe thử (bản thu và giọng tổng hợp được ghi nhãn riêng); chưa
          duyệt phát âm và ranh giới.
        </p>
      )}
      {candidateStatus && (
        <p role="status" className="text-sm text-blue-900">
          {candidateStatus}{" "}
          <button className={SECONDARY_BUTTON_CLASS} onClick={onStopCandidate}>
            Dừng đoạn thử
          </button>
        </p>
      )}
      <audio
        ref={candidatePlayer}
        preload="none"
        onEnded={onStopCandidate}
        onError={onCandidateError}
      />
    </aside>
  );
}
