export type HskLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface GrammarPoint {
  id: string; // Mã định danh duy nhất (ví dụ: "HSK1-G01")
  hskLevel: HskLevel; // Cấp độ HSK (1 -> 6)
  title: string; // Tên cấu trúc (ví dụ: "Câu chữ 是 (Khẳng định danh tính)")
  formula: string; // Công thức (ví dụ: "A + 是 + B")
  explanation: string; // Giải thích ngắn gọn, dễ hiểu cho người Việt
  keywords: string[]; // Các từ khóa nhận diện then chốt
  matcher?: (sentence: string, tokens: string[]) => boolean; // Hàm kiểm tra ngữ cảnh nâng cao
}

export interface GrammarAnalysisResult {
  id: string;
  title: string;
  formula: string;
  explanation: string;
  badge: string; // Nhãn ngắn gọn hiển thị UI, ví dụ: "[Cấu trúc chữ 是]"
}
