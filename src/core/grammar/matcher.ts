import { GrammarAnalysisResult } from "./types";
import { HSK1_GRAMMAR_POINTS } from "./catalog/hsk1";

/**
 * Phân tích câu tiếng Trung để tìm ra Điểm ngữ pháp (Grammar Point) phù hợp nhất
 * Sử dụng phân tích Token + Quy tắc ưu tiên theo chuẩn HSK
 */
export function analyzeSentenceGrammar(
  sentence: string,
  tokens: string[] = []
): GrammarAnalysisResult {
  const clean = sentence.trim();

  // Duyệt qua danh sách quy tắc ngữ pháp đã được sắp xếp theo mức độ ưu tiên
  for (const point of HSK1_GRAMMAR_POINTS) {
    if (point.matcher) {
      if (point.matcher(clean, tokens)) {
        return {
          id: point.id,
          title: point.title,
          formula: point.formula,
          explanation: point.explanation,
          badge: point.title.split("-")[0]?.trim() || point.title,
        };
      }
    }
  }

  // Fallback an toàn nếu không khớp
  const fallback = HSK1_GRAMMAR_POINTS[HSK1_GRAMMAR_POINTS.length - 1];
  return {
    id: fallback.id,
    title: fallback.title,
    formula: fallback.formula,
    explanation: fallback.explanation,
    badge: "Cấu trúc S-V-O",
  };
}
