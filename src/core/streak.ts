/**
 * Pure functions xử lý chuỗi ngày học liên tục (Streak)
 * Tuân thủ quy chuẩn AI_MENTOR_GUIDE: 100% Pure Logic, không import DB hay Server.
 */

export interface StreakResult {
  currentStreak: number;       // Số ngày học liên tiếp hiện tại
  isActiveToday: boolean;       // Hôm nay đã học ít nhất 1 bài/thẻ chưa
  lastLearnedDate: string | null; // Ngày học gần nhất dạng YYYY-MM-DD
  learnedDates: string[];       // Danh sách các ngày duy nhất đã học (sắp xếp giảm dần)
}

/**
 * Định dạng một Date object thành chuỗi "YYYY-MM-DD" theo giờ local
 */
export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Lùi ngày đi N ngày
 */
export function subtractDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() - days);
  return result;
}

/**
 * Tính toán số ngày học liên tiếp (Streak) từ mảng các mốc thời gian học (reviewedAt timestamps)
 * 
 * Thuật toán:
 * 1. Chuyển đổi mọi timestamp thành mốc ngày YYYY-MM-DD (loại bỏ trùng lặp).
 * 2. Sắp xếp các ngày theo thứ tự giảm dần từ mới nhất đến cũ nhất.
 * 3. So khớp với Hôm nay (Today) và Hôm qua (Yesterday):
 *    - Nếu có Hôm nay: Streak bắt đầu tính từ hôm nay, isActiveToday = true.
 *    - Nếu không có Hôm nay nhưng có Hôm qua: Streak chưa đứt (vẫn giữ chuỗi của ngày hôm qua), nhưng isActiveToday = false.
 *    - Nếu không có cả Hôm nay lẫn Hôm qua: Chuỗi đã bị đứt (streak = 0).
 */
export function calculateStreak(
  reviewTimestamps: (Date | string | number)[],
  currentDate: Date = new Date()
): StreakResult {
  if (!reviewTimestamps || reviewTimestamps.length === 0) {
    return {
      currentStreak: 0,
      isActiveToday: false,
      lastLearnedDate: null,
      learnedDates: [],
    };
  }

  // 1. Chuẩn hóa thành tập hợp các ngày duy nhất
  const dateSet = new Set<string>();
  for (const item of reviewTimestamps) {
    const d = item instanceof Date ? item : new Date(item);
    if (!isNaN(d.getTime())) {
      dateSet.add(formatDateKey(d));
    }
  }

  if (dateSet.size === 0) {
    return {
      currentStreak: 0,
      isActiveToday: false,
      lastLearnedDate: null,
      learnedDates: [],
    };
  }

  // 2. Sắp xếp giảm dần (ngày mới nhất đứng đầu)
  const sortedDates = Array.from(dateSet).sort((a, b) => b.localeCompare(a));
  const todayKey = formatDateKey(currentDate);
  const yesterdayKey = formatDateKey(subtractDays(currentDate, 1));

  const isActiveToday = dateSet.has(todayKey);
  const hasYesterday = dateSet.has(yesterdayKey);

  // Nếu cả hôm nay và hôm qua đều không có hoạt động -> Chuỗi đứt
  if (!isActiveToday && !hasYesterday) {
    return {
      currentStreak: 0,
      isActiveToday: false,
      lastLearnedDate: sortedDates[0],
      learnedDates: sortedDates,
    };
  }

  // 3. Đếm số ngày liên tục
  let streak = 0;
  // Bắt đầu kiểm tra từ hôm nay nếu đã học hôm nay, hoặc từ hôm qua nếu chưa học hôm nay
  let checkDate = isActiveToday ? currentDate : subtractDays(currentDate, 1);

  while (true) {
    const key = formatDateKey(checkDate);
    if (dateSet.has(key)) {
      streak++;
      checkDate = subtractDays(checkDate, 1);
    } else {
      break;
    }
  }

  return {
    currentStreak: streak,
    isActiveToday,
    lastLearnedDate: sortedDates[0],
    learnedDates: sortedDates,
  };
}
