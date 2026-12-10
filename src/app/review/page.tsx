"use client";

import React, { useState, useEffect, useCallback, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Volume2,
  RotateCw,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Sparkles,
  Settings,
  Target,
  BookOpen,
  Search,
  PenTool,
} from "lucide-react";

import {
  getReviewQueueAction,
  submitReviewGradeAction,
} from "@/server/actions/reviews";

import {
  getNextReviewScheduling,
  formatReviewInterval,
  type DbCardState,
} from "@/core/fsrs";

import {
  DailyTargetModal,
  DAILY_LIMIT_STORAGE_KEY,
  DEFAULT_DAILY_LIMIT,
} from "@/components/DailyTargetModal";

import { HanziWriterView } from "@/components/HanziWriterView";

interface WordItem {
  id: number;
  hanzi: string;
  traditional?: string | null;
  pinyin: string;
  pinyinClean: string;
  hanviet: string;
  meaningVi: string;
  meaningEn?: string | null;
  partsOfSpeech?: string | null;
  hskLevel: number;
  exampleHanzi?: string | null;
  examplePinyin?: string | null;
  exampleVi?: string | null;
}

interface QueueCardItem {
  word: WordItem;
  cardState: DbCardState | null;
}

function ReviewSessionContent() {
  const searchParams = useSearchParams();
  const deckIdFromUrl = searchParams.get("deckId") || undefined;

  const [deckName, setDeckName] = useState("HSK 2.0 Cấp độ 1");
  const [queue, setQueue] = useState<QueueCardItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<{ wordId: number; grade: number; requestId: string } | null>(null);
  const inFlight = useRef(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [initialTotal, setInitialTotal] = useState(0);
  const [totalWordsInDeck, setTotalWordsInDeck] = useState<number | null>(null); // Tổng số từ trong bộ thẻ (để hiển thị thông tin tiến độ)

  const [todayNewCount, setTodayNewCount] = useState(0);
  const [reviewedWordIds, setReviewedWordIds] = useState<Set<number>>(new Set());
  const [hasMoreNewWords, setHasMoreNewWords] = useState(false);
  const [isTargetModalOpen, setIsTargetModalOpen] = useState(false); // Trạng thái mở Modal chỉnh mục tiêu từ mới hàng ngày
  const [isAddingMore, setIsAddingMore] = useState(false); // Trạng thái đang nạp thêm 5 từ mới

  const [isWritingActive, setIsWritingActive] = useState(false); // Trạng thái mở inline Hanzi Writer (nét bút & tập viết)

  // Quản lý mục tiêu ngày & học thêm (lazy initialization từ localStorage)
  const [dailyLimit, setDailyLimit] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(DAILY_LIMIT_STORAGE_KEY);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed > 0) return parsed;
      }
    }
    return DEFAULT_DAILY_LIMIT;
  });

  
  // Tải danh sách hàng đợi
  useEffect(() => {
    let ignore = false;
    pending.current = null;

    getReviewQueueAction(deckIdFromUrl, {
      dailyNewLimit: dailyLimit,
    })
      .then((res) => {
        if (!ignore && res.success && res.queue) {
          setError(null);
          setDeckName(res.deckName || "HSK 2.0 Cấp độ 1");
          setQueue(res.queue as QueueCardItem[]);
          setInitialTotal(res.queue.length);
          setCurrentIndex(0);
          setIsRevealed(false);
        setIsWritingActive(false);
          setTodayNewCount(res.todayNewCount ?? 0);
          setHasMoreNewWords(res.hasMoreNewWords ?? false); // Cập nhật trạng thái còn từ mới hay không
          setTotalWordsInDeck(res.totalWordsInDeck ?? 0); // Cập nhật tổng số từ trong bộ thẻ để hiển thị tiến độ
        } else if (!ignore) setError(res.error || "Không thể tải hàng đợi");
      })
      .catch((err) => {
        if (!ignore) { console.error("Lỗi khi tải hàng đợi ôn tập:", err); setError("Không thể tải hàng đợi"); }
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [deckIdFromUrl, dailyLimit]);

  const currentItem = queue[currentIndex];

  // Phát âm chữ Hán bằng Web Speech API
  const handleSpeak = useCallback((text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "zh-CN";
      utterance.rate = 0.85; // Tốc độ vừa phải để nghe rõ thanh điệu
      window.speechSynthesis.speak(utterance);
    }
  }, []);

  // Xử lý chấm điểm FSRS
  const handleGrade = useCallback(
    async (grade: 1 | 2 | 3 | 4) => {
      if (!currentItem || isSubmitting || inFlight.current) return;
      inFlight.current = true;

      setIsSubmitting(true);
      const wordId = currentItem.word.id;
      const isNew = !currentItem.cardState || currentItem.cardState.state === 0;

      try {
        if (!pending.current || pending.current.wordId !== wordId) pending.current = { wordId, grade, requestId: crypto.randomUUID() };
        const result = await submitReviewGradeAction({
          ...pending.current,
          deckId: deckIdFromUrl,
        });
        if (!result.success || !result.cardState) { setError(result.error || "Không thể lưu kết quả. Hãy thử lại."); return; }
        const savedGrade = pending.current.grade;
        pending.current = null;
        setError(null);

        // Tăng số lượt lật/chấm điểm
        setReviewedCount((prev) => prev + 1);

        // Đếm từ độc nhất (tránh bị đếm trùng khi bấm Again)
        setReviewedWordIds((prev) => {
          if (!prev.has(wordId)) {
            const next = new Set(prev);
            next.add(wordId);
            if (isNew) {
              setTodayNewCount((c) => c + 1);
            }
            return next;
          }
          return prev;
        });

        // Nếu bấm Again (1), đưa thẻ này về cuối hàng đợi để lát ôn lại
        if (savedGrade === 1) {
          setQueue((prevQueue) => [...prevQueue, { ...currentItem, cardState: result.cardState! }]);
        }

        // Chuyển sang thẻ tiếp theo
        setIsRevealed(false);
        setIsWritingActive(false);
        setCurrentIndex((prev) => prev + 1);
      } catch (error) {
        console.error("Lỗi chấm điểm:", error);
        setError("Không thể lưu kết quả. Hãy thử lại.");
      } finally {
        inFlight.current = false;
        setIsSubmitting(false);
      }
    },
    [currentItem, isSubmitting, deckIdFromUrl]
  );

  // Nạp thêm 5 từ mới khi hoàn thành phiên học
  const handleLearnMore = async () => {
    setIsAddingMore(true);
    try {
      const res = await getReviewQueueAction(deckIdFromUrl, {
        dailyNewLimit: dailyLimit,
        extraNewCards: 5,
      });

      if (res.success && res.queue && res.queue.length > 0) {
        setQueue(res.queue as QueueCardItem[]);
        setInitialTotal(res.queue.length);
        setCurrentIndex(0);
        setIsRevealed(false);
        setIsWritingActive(false);
        setHasMoreNewWords(res.hasMoreNewWords ?? false);
      }
    } catch (err) {
      console.error("Lỗi khi nạp thêm từ mới:", err);
    } finally {
      setIsAddingMore(false);
    }
  };

  // Áp dụng mục tiêu mới từ Modal
  const handleSaveTarget = (newLimit: number) => {
    setDailyLimit(newLimit);
    setIsLoading(true);
  };

  // Lắng nghe phím tắt (Space, 1, 2, 3, 4, R)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {

      if (isWritingActive || isTargetModalOpen) return; // Khóa phím tắt khi đang mở chế độ tập viết hoặc modal chỉnh mục tiêu
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (!isRevealed) {
          setIsRevealed(true);
          if (currentItem) handleSpeak(currentItem.word.hanzi);
        }
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        if (currentItem) handleSpeak(currentItem.word.hanzi);
      } else if (isRevealed && !isSubmitting) {
        if (e.key === "1") handleGrade(1);
        if (e.key === "2") handleGrade(2);
        if (e.key === "3") handleGrade(3);
        if (e.key === "4") handleGrade(4);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isRevealed, isSubmitting, currentItem, handleGrade, handleSpeak, isWritingActive, isTargetModalOpen]);

  // Tính toán trước nhãn interval cho 4 nút bấm
  const nextIntervals = React.useMemo(() => {
    if (!currentItem) return null;
    const scheduling = getNextReviewScheduling(currentItem.cardState);
    return {
      again: formatReviewInterval(scheduling[1].card.due),
      hard: formatReviewInterval(scheduling[2].card.due),
      good: formatReviewInterval(scheduling[3].card.due),
      easy: formatReviewInterval(scheduling[4].card.due),
    };
  }, [currentItem]);

  // TRẠNG THÁI 1: ĐANG TẢI DỮ LIỆU
  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-8 h-8 text-[#1D4ED8] animate-spin" />
        <p className="text-[14px] text-[#64748B]">
          Đang chuẩn bị hàng đợi ôn tập FSRS...
        </p>
      </div>
    );
  }
  
  if (error && !currentItem) return <div role="alert" className="p-6 space-y-3"><p>{error}</p><Link href="/account" className="text-[#1D4ED8] underline">Đăng nhập</Link><button onClick={() => window.location.reload()} className="block underline">Thử lại</button></div>;

  // TRẠNG THÁI: BỘ THẺ RỖNG (CHƯA CÓ TỪ NÀO)
  if (totalWordsInDeck === 0) {
    return (
      <div className="max-w-md mx-auto my-12 p-8 bg-white rounded-3xl border border-[#E2E8F0] shadow-sm text-center space-y-6 animate-in fade-in duration-200">
        <div className="w-16 h-16 bg-[#EFF6FF] text-[#1D4ED8] rounded-2xl flex items-center justify-center mx-auto border border-[#BFDBFE]">
          <BookOpen className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-[#0F172A]">
            Bộ thẻ chưa có từ vựng
          </h2>
          <p className="text-[14px] text-[#64748B] leading-relaxed">
            Bộ thẻ <strong>{deckName}</strong> hiện chưa có từ nào. Bạn hãy tra cứu từ vựng trong Từ điển và bấm nút <strong>[+ Lưu vào bộ thẻ]</strong> để bắt đầu ôn tập nhé!
          </p>
        </div>

        <div className="pt-2 flex flex-col gap-3">
          <Link
            href="/dictionary"
            className="w-full py-3.5 rounded-2xl bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF] transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>Đến Từ điển tra từ</span>
          </Link>

          <Link
            href="/decks"
            className="w-full py-3 rounded-2xl bg-white text-[#475569] font-medium hover:bg-[#F8FAFC] transition-colors border border-[#CBD5E1] flex items-center justify-center gap-2 cursor-pointer text-[14px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại danh sách Bộ thẻ</span>
          </Link>
        </div>
      </div>
    );
  }

  // TRẠNG THÁI 2: ĐÃ HOÀN THÀNH TOÀN BỘ PHIÊN HỌC (HOẶC HÀNG ĐỢI RỖNG)
  if (!currentItem || currentIndex >= queue.length) {
    return (
      <div className="max-w-md mx-auto my-12 p-8 bg-white rounded-3xl border border-[#E2E8F0] shadow-sm text-center space-y-6">
        <div className="w-16 h-16 bg-[#F0FDF4] text-[#16A34A] rounded-2xl flex items-center justify-center mx-auto border border-[#DCFCE7]">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-[#0F172A]">
            Xuất sắc! Đã hoàn thành!
          </h2>
          <p className="text-[14px] text-[#64748B] leading-relaxed">
            Hôm nay bạn đã ôn tập xong{" "}
            <span className="font-bold text-[#1D4ED8]">
              {reviewedWordIds.size > 0 ? reviewedWordIds.size : initialTotal}
            </span>{" "}
            từ{" "}
            {reviewedCount > 0 && (
              <span className="text-[#64748B]">
                ({reviewedCount} lượt ôn)
              </span>
            )}{" "}
            trong bộ thẻ <strong>{deckName}</strong>. Tiến độ mục tiêu{" "}
            <strong>
              {Math.min(todayNewCount, dailyLimit)}/{dailyLimit}
            </strong>{" "}
            từ mới của hôm nay!
          </p>
        </div>

        <div className="pt-2 flex flex-col gap-3">
          {/* NÚT 1: HỌC THÊM 5 TỪ MỚI (NẾU BỘ THẺ CÒN TỪ) */}
          {hasMoreNewWords ? (
            <button
              onClick={handleLearnMore}
              disabled={isAddingMore}
              className="w-full py-3.5 rounded-2xl bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF] transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 min-h-[48px]"
            >
              {isAddingMore ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
              <span>Học thêm 5 từ mới</span>
            </button>
          ) : (
            <div className="text-[13px] text-[#16A34A] bg-[#F0FDF4] p-3 rounded-xl border border-[#DCFCE7]">
              🎉 Chúc mừng! Bạn đã học hết toàn bộ từ mới trong bộ thẻ này.
            </div>
          )}

          {/* NÚT 2: ĐỔI MỤC TIÊU NGÀY */}
          <button
            onClick={() => setIsTargetModalOpen(true)}
            className="w-full py-3 rounded-2xl bg-white text-[#0F172A] font-medium hover:bg-[#F8FAFC] transition-colors border border-[#CBD5E1] flex items-center justify-center gap-2 cursor-pointer shadow-2xs text-[14px]"
          >
            <Settings className="w-4 h-4 text-[#64748B]" />
            <span>Mục tiêu hiện tại: {dailyLimit} từ/ngày (Đổi)</span>
          </button>

          <Link
            href="/"
            className="w-full py-3 rounded-2xl bg-[#F8FAFC] text-[#475569] font-medium hover:bg-[#F1F5F9] transition-colors border border-[#E2E8F0] text-[14px]"
          >
            Về Trang chủ
          </Link>

          <Link
            href="/decks"
            className="w-full py-2.5 text-[#64748B] text-[13px] hover:text-[#0F172A] transition-colors"
          >
            Xem danh sách Bộ thẻ
          </Link>
        </div>

        <DailyTargetModal
          isOpen={isTargetModalOpen}
          onClose={() => setIsTargetModalOpen(false)}
          currentLimit={dailyLimit}
          onSave={handleSaveTarget}
        />
      </div>
    );
  }

  // TRẠNG THÁI 3: GIAO DIỆN LẬT THẺ CHÍNH
  const progressPercent = Math.min(
    100,
    Math.round(((currentIndex + 1) / Math.max(initialTotal, queue.length)) * 100)
  );
  const isCurrentNew =
    !currentItem.cardState || currentItem.cardState.state === 0;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      {error && <p role="alert" className="text-red-700">{error} Hãy thử lại để xác nhận kết quả.</p>}
      {/* 1. THANH TIẾN ĐỘ & HEADER */}
      <div className="flex items-center justify-between gap-3 sm:gap-4 flex-wrap sm:flex-nowrap">
        <Link
          href="/decks"
          className="p-2 -ml-2 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
          title="Quay lại bộ thẻ"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>

        <div className="flex-1 min-w-[200px] space-y-1.5 order-3 sm:order-2 w-full sm:w-auto">
          <div className="flex items-center justify-between text-[12px] font-medium text-[#64748B]">
            <span className="truncate max-w-[180px]">{deckName}</span>
            <span>
              Thẻ {currentIndex + 1} / {queue.length}
            </span>
          </div>
          <div className="w-full h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1D4ED8] transition-all duration-300 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 order-2 sm:order-3 ml-auto">
          {/* Nút bấm chỉnh mục tiêu nhanh */}
          <button
            onClick={() => setIsTargetModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold bg-[#F8FAFC] text-[#475569] border border-[#CBD5E1] hover:bg-[#F1F5F9] transition-all cursor-pointer"
            title="Đổi mục tiêu từ mới mỗi ngày"
          >
            <Target className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>Mục tiêu: {dailyLimit} từ</span>
          </button>

          {/* Huy hiệu loại thẻ */}
          <div
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              isCurrentNew
                ? "bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]"
                : "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]"
            }`}
          >
            {isCurrentNew
              ? `Từ mới • Hôm nay ${todayNewCount}/${dailyLimit}`
              : "Đến hạn ôn"}
          </div>
        </div>
      </div>

      {/* 2. THẺ FLASHCARD */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-sm overflow-hidden transition-all">
        {/* KHỐI CHỮ HÁN TRUNG TÂM */}
        <div className="p-8 sm:p-12 flex flex-col items-center justify-center min-h-[260px] text-center border-b border-[#F1F5F9]">
          <span className="text-6xl sm:text-7xl font-bold text-[#0F172A] tracking-tight leading-none mb-4 select-none">
            {currentItem.word.hanzi}
          </span>

          <button
            onClick={() => handleSpeak(currentItem.word.hanzi)}
            className="p-3 rounded-full bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white transition-all shadow-2xs"
            title="Nghe phát âm (Phím R)"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>

        {/* MẶT SAU: CHI TIẾT ĐÁP ÁN (KHI BẤM HIỆN HOẶC BẤM SPACE) */}
        {isRevealed ? (
          <div className="p-6 sm:p-8 space-y-6 bg-[#FAFAFA] animate-fadeIn">
            {/* Pinyin & Âm Hán-Việt */}
            <div className="flex flex-wrap items-center justify-center gap-3 text-center">
              <span className="text-2xl font-bold text-[#1D4ED8]">
                {currentItem.word.pinyin}
              </span>
              <span className="text-[#CBD5E1]">|</span>
              <span className="text-[15px] font-semibold text-[#0369A1] uppercase tracking-wider bg-[#E0F2FE] px-3 py-1 rounded-lg">
                Hán-Việt: {currentItem.word.hanviet}
              </span>
              {/* Nút bật/tắt inline tập viết chữ Hán */}
              <button
                type="button"
                onClick={() => setIsWritingActive((prev) => !prev)}
                className={`px-3 py-1 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer ${
                  isWritingActive
                    ? "bg-[#1D4ED8] text-white border border-[#1D4ED8]"
                    : "bg-white hover:bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]"
                }`}
                title="Mở khu vực xem nét bút và tập viết trực tiếp"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>{isWritingActive ? "Đóng nét bút" : "Nét bút & Tập viết"}</span>
              </button>
            </div>

            {/* KHU VỰC TẬP VIẾT INLINE TRỰC TIẾP TRÊN THẺ */}
            {isWritingActive && (
              <div className="bg-white p-4 sm:p-6 rounded-2xl border border-[#CBD5E1] shadow-2xs animate-in fade-in duration-200">
                <HanziWriterView
                  key={currentItem.word.id}
                  hanzi={currentItem.word.hanzi}
                  pinyin={currentItem.word.pinyin}
                  meaning={currentItem.word.meaningVi}
                />
              </div>
            )}

            

            {/* Nghĩa Tiếng Việt */}
            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] text-center shadow-2xs">
              <p className="text-xl font-medium text-[#0F172A] leading-relaxed">
                {currentItem.word.meaningVi}
              </p>
              {currentItem.word.meaningEn && (
                <p className="text-[13px] text-[#64748B] italic mt-1">
                  En: {currentItem.word.meaningEn}
                </p>
              )}
            </div>

            {/* Câu ví dụ minh họa */}
            {currentItem.word.exampleHanzi && (
              <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] space-y-1 shadow-2xs">
                <p className="text-[16px] font-medium text-[#0F172A]">
                  {currentItem.word.exampleHanzi}
                </p>
                <p className="text-[13px] text-[#1D4ED8]">
                  {currentItem.word.examplePinyin}
                </p>
                <p className="text-[13px] text-[#64748B]">
                  {currentItem.word.exampleVi}
                </p>
              </div>
            )}
          </div>
        ) : (
          /* MẶT TRƯỚC: GỢI Ý BẤM HIỆN ĐÁP ÁN */
          <div className="p-8 text-center text-[#94A3B8] text-[14px]">
            Nhấn{" "}
            <kbd className="px-2 py-1 bg-[#F1F5F9] border border-[#CBD5E1] rounded text-[#475569] font-mono text-[12px]">
              Space
            </kbd>{" "}
            hoặc nút bên dưới để xem đáp án
          </div>
        )}
      </div>

      {/* 3. KHU VỰC ĐIỀU KHIỂN DƯỚI ĐÁY */}
      {!isRevealed ? (
        <button
          onClick={() => {
            setIsRevealed(true);
            handleSpeak(currentItem.word.hanzi);
          }}
          className="w-full py-4 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-[16px] shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer min-h-[52px]"
        >
          <RotateCw className="w-5 h-5" />
          <span>Hiện đáp án (Phím Space)</span>
        </button>
      ) : (
        /* 4 NÚT CHẤM ĐIỂM FSRS */
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* NÚT 1: AGAIN */}
          <button
            disabled={isSubmitting}
            onClick={() => handleGrade(1)}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white border border-[#FECACA] hover:bg-[#FEF2F2] text-[#DC2626] transition-all shadow-2xs disabled:opacity-50 cursor-pointer min-h-[64px]"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              {nextIntervals?.again}
            </span>
            <span className="font-bold text-[15px]">Lại (Again)</span>
            <span className="text-[10px] text-[#94A3B8]">Phím 1</span>
          </button>

          {/* NÚT 2: HARD */}
          <button
            disabled={isSubmitting}
            onClick={() => handleGrade(2)}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white border border-[#FED7AA] hover:bg-[#FFF7ED] text-[#EA580C] transition-all shadow-2xs disabled:opacity-50 cursor-pointer min-h-[64px]"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              {nextIntervals?.hard}
            </span>
            <span className="font-bold text-[15px]">Khó (Hard)</span>
            <span className="text-[10px] text-[#94A3B8]">Phím 2</span>
          </button>

          {/* NÚT 3: GOOD */}
          <button
            disabled={isSubmitting}
            onClick={() => handleGrade(3)}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white border border-[#BFDBFE] hover:bg-[#EFF6FF] text-[#1D4ED8] transition-all shadow-2xs disabled:opacity-50 cursor-pointer min-h-[64px]"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              {nextIntervals?.good}
            </span>
            <span className="font-bold text-[15px]">Tốt (Good)</span>
            <span className="text-[10px] text-[#94A3B8]">Phím 3</span>
          </button>

          {/* NÚT 4: EASY */}
          <button
            disabled={isSubmitting}
            onClick={() => handleGrade(4)}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white border border-[#BBF7D0] hover:bg-[#F0FDF4] text-[#16A34A] transition-all shadow-2xs disabled:opacity-50 cursor-pointer min-h-[64px]"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              {nextIntervals?.easy}
            </span>
            <span className="font-bold text-[15px]">Dễ (Easy)</span>
            <span className="text-[10px] text-[#94A3B8]">Phím 4</span>
          </button>
        </div>
      )}

      {/* MODAL CÀI ĐẶT MỤC TIÊU NGÀY */}
      <DailyTargetModal
        isOpen={isTargetModalOpen}
        onClose={() => setIsTargetModalOpen(false)}
        currentLimit={dailyLimit}
        onSave={handleSaveTarget}
      />

    </div>
  );
}

export default function ReviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
          <Loader2 className="w-8 h-8 text-[#1D4ED8] animate-spin" />
          <p className="text-[14px] text-[#64748B]">Đang tải dữ liệu ôn tập...</p>
        </div>
      }
    >
      <ReviewSessionContent />
    </Suspense>
  );
}