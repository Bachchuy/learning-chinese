import {
    fsrs,
    createEmptyCard,
    Rating,
    State,
    type Card,
    type RecordLogItem,
    type FSRSParameters,
} from 'ts-fsrs';

//khởi tạo instance của fsrs với cấu hình chuẩn (instance là một object có các phương thức để quản lý thẻ học tập và lịch sử học tập)
export const f=fsrs();

export {Rating, State};

//Định nghĩa kiểu dữ liệu CardState lưu trong Database để lưu trữ trạng thái của thẻ học tập
export interface DbCardState {
    wordId: number;
    state: number;  //0: new, 1: learning, 2: review, 3: relearning
    due: Date;
    stability: number;  //độ ổn định của thẻ học tập
    difficulty: number;  //độ khó của thẻ học tập
    elapsedDays: number;  
    scheduledDays: number;  //số ngày được lên lịch để học lại thẻ học tập
    lastElapsedDays: number;  //số ngày đã trôi qua kể từ lần học cuối cùng
    reps: number;  //tổng số lần học lại thẻ học tập 
    lapses: number;  //số lần học lại thẻ học tập khi bị quên
    lastReview: Date |null;  //ngày học lại cuối cùng

}

//chuyển đổi từ dữ liệu DB sang Object Card của ts-fsrs 
export function toFsrsCard(dbState?: DbCardState | null): Card {
    if (!dbState) {  //nếu không có dữ liệu DB thì tạo thẻ học tập mới
        return createEmptyCard(new Date());
    }
    return {
        due: new Date(dbState.due),
        stability: dbState.stability,
        difficulty: dbState.difficulty,
        elapsed_days: dbState.elapsedDays,
        scheduled_days: dbState.scheduledDays,
        reps: dbState.reps,
        lapses: dbState.lapses,
        state: dbState.state as State,
        last_review: dbState.lastReview ? new Date(dbState.lastReview) : undefined,
        learning_steps: 0,  //số bước học tập hiện tại (không được lưu trong DB, nên mặc định là 0)
    };
}

// 3. Tính toán trước lịch ôn tập cho cả 4 nút (Again, Hard, Good, Easy)
export function getNextReviewScheduling(dbState?: DbCardState | null, now: Date = new Date()) {
  const card = toFsrsCard(dbState);
  // f.repeat(card, now) trả về record kết quả tương ứng với 4 rating: 1, 2, 3, 4
  const scheduling = f.repeat(card, now);
  return scheduling;
}

// 4. Định dạng khoảng thời gian đến hạn ôn tiếp theo để hiển thị lên 4 nút bấm
export function formatReviewInterval(due: Date, now: Date = new Date()): string {
  const diffMs = due.getTime() - now.getTime();
  
  // Nếu thời gian hẹn <= 0, hiển thị ôn lại ngay
  if (diffMs <= 0) return "< 1p";

  // Tính toán khoảng thời gian còn lại và định dạng theo đơn vị phút
  const diffMinutes = Math.round(diffMs / (1000 * 60)); 

  // Nếu còn dưới 60 phút, hiển thị theo phút
  if (diffMinutes < 60) {
    return `${Math.max(1, diffMinutes)}p`; // Ví dụ: 1p, 10p
  }
  
  //tính toán khoảng thời gian còn lại và định dạng theo đơn vị giờ
  const diffHours = Math.round(diffMinutes / 60);
  // Nếu còn dưới 24 giờ, hiển thị theo giờ
  if (diffHours < 24) {
    return `${diffHours}h`; // Ví dụ: 2h, 12h
  }

  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 30) {
    return `${diffDays}d`; // Ví dụ: 1d, 4d, 8d
  }

  const diffMonths = Math.round(diffDays / 30);
  return `${diffMonths}th`; // Ví dụ: 1th, 2th
}