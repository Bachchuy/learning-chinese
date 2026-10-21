/**
 * Pure functions xử lý chuỗi ngày học liên tục (Streak)
 * Tuân thủ quy chuẩn AI_MENTOR_GUIDE: 100% Pure Logic, không import DB hay Server.
 */

export interface StreakDayItem {
  date: Date;
  dateKey: string;     // YYYY-MM-DD
  dayLabel: string;    // "T2", "T3", ..., "CN"
  dayNumber: number;   // 1 - 31
  isLearned: boolean;  // Đã học vào ngày này
  isToday: boolean;    // Là hôm nay
  isFuture: boolean;   // Ngày trong tương lai
}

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
 * Thêm N ngày vào date
 */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Lấy nhãn thứ viết tắt tiếng Việt ("T2", "T3", ..., "CN")
 */
export function getVietnameseDayLabel(date: Date): string {
  const day = date.getDay(); // 0: CN, 1: T2, ..., 6: T7
  switch (day) {
    case 0:
      return "CN";
    case 1:
      return "T2";
    case 2:
      return "T3";
    case 3:
      return "T4";
    case 4:
      return "T5";
    case 5:
      return "T6";
    case 6:
      return "T7";
    default:
      return "";
  }
}

/**
 * Sinh danh sách 7 ngày trong tuần hiện tại (từ Thứ Hai đến Chủ Nhật)
 * Phong cách Duolingo Weekly Habit Loop
 */
export function getWeeklyStreakDays(
  learnedDates: string[],
  currentDate: Date = new Date()
): StreakDayItem[] {
  const learnedSet = new Set(learnedDates);
  const todayKey = formatDateKey(currentDate);

  // Xác định ngày Thứ Hai của tuần hiện tại (Monday as first day of week)
  const currentDayOfWeek = currentDate.getDay(); // 0 = CN, 1 = T2, ..., 6 = T7
  const diffToMonday = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;

  const monday = new Date(currentDate);
  monday.setDate(currentDate.getDate() + diffToMonday);
  monday.setHours(0, 0, 0, 0);

  const days: StreakDayItem[] = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dateKey = formatDateKey(d);

    const isToday = dateKey === todayKey;
    const isFuture = d > currentDate && !isToday;
    const isLearned = learnedSet.has(dateKey);

    days.push({
      date: d,
      dateKey,
      dayLabel: getVietnameseDayLabel(d),
      dayNumber: d.getDate(),
      isLearned,
      isToday,
      isFuture,
    });
  }

  return days;
}

/**
 * Tính toán số ngày học liên tiếp (Streak) từ mảng các mốc thời gian học (reviewedAt timestamps)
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
