"use client";

import React, {
  useRef,
  useEffect,
  useImperativeHandle,
  forwardRef,
  useCallback,
} from "react";
import type { InkStroke } from "@/app/api/handwriting/recognize/route";

// Giao diện các hàm điều khiển từ bên ngoài (thông qua ref)
export interface HandwritingCanvasRef {
  clear: () => void; // Xóa toàn bộ nét vẽ
  undo: () => void;  // Hoàn tác nét vẽ cuối cùng
  isEmpty: () => boolean;  // Kiểm tra xem canvas có trống hay không
  getStrokes: () => InkStroke[];  // Lấy mảng các nét vẽ hiện tại
}

// Giao diện props của component HandwritingCanvas
interface HandwritingCanvasProps {
  width?: number;  // Chiều rộng canvas
  height?: number;  // Chiều cao canvas
  strokeColor?: string;  // Màu sắc của nét vẽ
  strokeWidth?: number;  // Độ dày của nét vẽ
  onStrokesChange?: (strokes: InkStroke[]) => void;     // Callback khi mảng nét vẽ thay đổi
}

// Component canvas vẽ chữ viết tay
export const HandwritingCanvas = forwardRef<
  HandwritingCanvasRef,
  HandwritingCanvasProps
>(function HandwritingCanvas(
  {
    width = 280,
    height = 280,
    strokeColor = "#0F172A", // Màu mực đen than
    strokeWidth = 4.5, // Độ dày nét cọ thư pháp
    onStrokesChange,
  },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  // Mảng lưu trữ các nét vẽ hoàn chỉnh: [InkStroke, InkStroke, ...]
  const strokesRef = useRef<InkStroke[]>([]);
  // Lưu tọa độ nét hiện tại đang vẽ: [xs, ys, []]
  const currentStrokeRef = useRef<{ xs: number[]; ys: number[] }>({
    xs: [],
    ys: [],
  });

  // Vẽ lại toàn bộ các nét từ strokesRef lên canvas
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Xóa sạch canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Lặp qua từng nét đã lưu để vẽ lại
    for (const stroke of strokesRef.current) {
      const [xs, ys] = stroke;
      if (xs.length === 0) continue;

      ctx.beginPath();
      ctx.moveTo(xs[0], ys[0]);
      for (let i = 1; i < xs.length; i++) {
        ctx.lineTo(xs[i], ys[i]);
      }
      ctx.stroke();
    }
  }, [strokeColor, strokeWidth]);

  // Cung cấp các hàm điều khiển ra bên ngoài thông qua ref
  useImperativeHandle(
    ref,
    () => ({
      clear() {
        strokesRef.current = [];
        redraw();
        onStrokesChange?.([]);
      },
      undo() {
        if (strokesRef.current.length > 0) {
          strokesRef.current.pop(); // Xóa nét cuối cùng
          redraw();
          onStrokesChange?.([...strokesRef.current]);
        }
      },
      isEmpty() {
        return strokesRef.current.length === 0;
      },
      getStrokes() {
        return strokesRef.current;
      },
    }),
    [redraw, onStrokesChange]
  );

  // Tính toán tọa độ điểm chuột / ngón tay dựa trên vị trí canvas
  const getCoordinates = (
    e: MouseEvent | TouchEvent
  ): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();

    let clientX = 0;
    let clientY = 0;

    if ("touches" in e) {
      if (e.touches.length === 0) return null;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as MouseEvent).clientX;
      clientY = (e as MouseEvent).clientY;
    }

    return {
      x: Math.round(clientX - rect.left),
      y: Math.round(clientY - rect.top),
    };
  };

  // Bắt đầu vẽ (mousedown / touchstart)
  const handleStart = useCallback((e: MouseEvent | TouchEvent) => {
    e.preventDefault();
    const coords = getCoordinates(e);
    if (!coords) return;

    isDrawingRef.current = true;
    currentStrokeRef.current = { xs: [coords.x], ys: [coords.y] };

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
  }, [strokeColor, strokeWidth]);

  // Đang di chuyển vẽ (mousemove / touchmove)
  const handleMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    const coords = getCoordinates(e);
    if (!coords) return;

    currentStrokeRef.current.xs.push(coords.x);
    currentStrokeRef.current.ys.push(coords.y);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
  }, []);

  // Kết thúc nét vẽ (mouseup / touchend)
  const handleEnd = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    isDrawingRef.current = false;

    const { xs, ys } = currentStrokeRef.current;
    if (xs.length > 0) {
      // Lưu nét vừa vẽ xong vào mảng strokes tổng
      const newStroke: InkStroke = [xs, ys, []];
      strokesRef.current.push(newStroke);
      // Báo danh sách nét mới ra ngoài để nhận diện
      onStrokesChange?.([...strokesRef.current]);
    }
    currentStrokeRef.current = { xs: [], ys: [] };
  }, [onStrokesChange]);

  // Đăng ký sự kiện native để hỗ trợ touch mượt mà, không bị cuộn trang
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onMouseDown = (e: MouseEvent) => handleStart(e);
    const onMouseMove = (e: MouseEvent) => handleMove(e);
    const onMouseUp = (e: MouseEvent) => handleEnd(e);

    const onTouchStart = (e: TouchEvent) => handleStart(e);
    const onTouchMove = (e: TouchEvent) => handleMove(e);
    const onTouchEnd = (e: TouchEvent) => handleEnd(e);

    canvas.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);

    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: false });

    return () => {
      canvas.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);

      canvas.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [handleStart, handleMove, handleEnd]);

  return (
    <div
      className="relative rounded-2xl border-2 border-[#CBD5E1] bg-white shadow-inner flex items-center justify-center overflow-hidden touch-none select-none"
      style={{ width, height }}
    >
      {/* Lưới chữ Mễ (Mizi grid) nét đứt màu đỏ nhạt truyền thống */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none text-[#FCA5A5]/60"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="4 4"
      >
        <line x1="0" y1="0" x2={width} y2={height} />
        <line x1={width} y1="0" x2="0" y2={height} />
        <line x1={width / 2} y1="0" x2={width / 2} y2={height} />
        <line x1="0" y1={height / 2} x2={width} y2={height / 2} />
      </svg>

      {/* Canvas vẽ nét */}
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="relative z-10 cursor-crosshair touch-none"
      />
    </div>
  );
});