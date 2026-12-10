import type { DbCardState } from "./fsrs";

// 1. Kiểu dữ liệu một phần tử trong hàng đợi (Từ vựng kèm trạng thái FSRS nếu có)
export interface QueueItem<TWord> {
  word: TWord; //T wword object (có thể là từ vựng, câu, hoặc bất kỳ đối tượng nào bạn muốn học)
  cardState: DbCardState | null; // null nếu là từ mới tinh chưa học lần nào
}

// 2. Cấu hình hàng đợi ôn tập
export interface ReviewQueueOptions {
  now?: Date;
  dailyNewLimit?: number; // Số từ mới tối đa mỗi ngày 
  todayNewCount?: number; // Số từ mới đã học trong ngày hôm nay
}

// 3. Kết quả trả về sau khi phân loại
export interface ReviewQueueResult<TWord> {
  queue: QueueItem<TWord>[];   // Danh sách thẻ cần học theo thứ tự ưu tiên
  totalDue: number;            // Tổng số thẻ đến hạn ôn
  totalNew: number;            // Tổng số thẻ mới được nạp vào phiên này
  remainingPoolNew: number;    // Số từ mới còn lại trong bộ thẻ chưa được nạp
}

/**
 * Hàm phân loại và sắp xếp hàng đợi học tập hôm nay
 * Thứ tự ưu tiên: Từ cũ đến hạn ôn trước (Due) -> Từ mới theo hạn mức ngày (New)
 */
export function buildReviewQueue<TWord>(
  items: QueueItem<TWord>[],
  options: ReviewQueueOptions = {}
): ReviewQueueResult<TWord> {
  const now = options.now ?? new Date();
  const dailyNewLimit = options.dailyNewLimit ?? 10;
  const todayNewCount = options.todayNewCount ?? 0;

  // Tính số lượng từ mới còn được phép nạp thêm hôm nay
  const remainingNewSlots = Math.max(0, dailyNewLimit - todayNewCount);

  const dueItems: QueueItem<TWord>[] = [];
  const newItems: QueueItem<TWord>[] = [];

  for (const item of items) {
    if (!item.cardState || item.cardState.state === 0) {
      // Từ mới tinh (chưa có trong DB hoặc state = 0)
      newItems.push(item);
    } else if (new Date(item.cardState.due) <= now) {
      // Từ đã học và đã đến hạn ôn tập
      dueItems.push(item);
    }
  }

  // Cắt lấy đúng số lượng từ mới trong hạn mức cho phép hôm nay
  const acceptedNewItems = newItems.slice(0, remainingNewSlots);

  // Thứ tự ưu tiên: Ôn từ cũ đến hạn trước -> Sau đó mới học từ mới
  dueItems.sort((a, b) => new Date(a.cardState!.due).getTime() - new Date(b.cardState!.due).getTime());
  const queue = [...dueItems, ...acceptedNewItems];

  return {
    queue,
    totalDue: dueItems.length,
    totalNew: acceptedNewItems.length,
    remainingPoolNew: Math.max(0, newItems.length - acceptedNewItems.length),
  };
}