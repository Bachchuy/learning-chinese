"use client";
import { useEffect, useRef, useState } from "react";
export function MemoryHanzi({
  character,
  onResult,
}: {
  character: string;
  onResult: (assisted: boolean) => void;
}) {
  const el = useRef<HTMLDivElement>(null),
    callback = useRef(onResult),
    assistedInVisit = useRef(false);
  const [round, setRound] = useState(0),
    [hint, setHint] = useState(false),
    [mistakes, setMistakes] = useState(0),
    [status, setStatus] = useState("Đang tải nét bút…");
  useEffect(() => {
    callback.current = onResult;
  }, [onResult]);
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    let live = true,
      errors = 0;
    let cleanup = () => {};
    node.replaceChildren();
    import("hanzi-writer")
      .then(({ default: lib }) => {
        if (!live) return;
        const writer = lib.create(node, character, {
          width: 220,
          height: 220,
          padding: 12,
          showCharacter: false,
          showOutline: hint,
          strokeColor: "#B45309",
          drawingColor: "#B45309",
          showHintAfterMisses: 3,
          onLoadCharDataSuccess: () => {
            if (live) setStatus("Vẽ từng nét vào ô.");
          },
          onLoadCharDataError: () => {
            if (live) setStatus("Chưa tải được dữ liệu nét bút.");
          },
        });
        cleanup = () => {
          writer.cancelQuiz();
        };
        writer.quiz({
          onMistake: () => {
            if (live) {
              errors++;
              assistedInVisit.current = true;
              setMistakes(errors);
            }
          },
          onComplete: () => {
            if (live) {
              setStatus("Đã hoàn thành chữ.");
              callback.current(hint || errors > 0 || assistedInVisit.current);
            }
          },
        });
      })
      .catch(() => {
        if (live) setStatus("Không mở được bộ luyện viết.");
      });
    return () => {
      live = false;
      cleanup();
      node.replaceChildren();
    };
  }, [character, round, hint]);
  function restart(show: boolean) {
    if (show) assistedInVisit.current = true;
    setStatus("Đang tải nét bút…");
    setMistakes(0);
    setHint(show);
    setRound((v) => v + 1);
  }
  const btn =
    "min-h-11 rounded-xl border border-amber-200 bg-amber-50 px-3 text-sm font-semibold text-amber-900 focus-visible:outline-2";
  return (
    <div className="space-y-3">
      <div className="relative mx-auto size-[220px] max-w-full overflow-hidden rounded-xl border border-amber-300 bg-amber-50/40">
        <svg
          viewBox="0 0 220 220"
          className="pointer-events-none absolute inset-0 size-full"
          aria-hidden="true"
        >
          <path
            d="M110 0V220 M0 110H220 M0 0L220 220 M220 0L0 220"
            stroke="#D6BFA6"
            strokeDasharray="5 5"
          />
        </svg>
        <div ref={el} className="relative touch-none" aria-label="Ô luyện viết" />
      </div>
      <p role="status" className="text-center text-sm">
        {status} · Lỗi nét: {mistakes}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button className={btn} onClick={() => restart(true)}>
          Hiện mẫu
        </button>
        <button className={btn} onClick={() => restart(false)}>
          Viết lại không mẫu
        </button>
      </div>
      <p className="text-xs text-slate-600">
        Kiểm tra nét chữ mục tiêu, không nhận dạng chữ bất kỳ. Có lỗi hoặc xem mẫu được ghi nhận là
        có hỗ trợ.
      </p>
    </div>
  );
}
