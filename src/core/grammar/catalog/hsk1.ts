import { GrammarPoint } from "../types";

export const HSK1_GRAMMAR_POINTS: GrammarPoint[] = [
  // 1. Phủ định của 是 (Ưu tiên kiểm tra trước câu chữ 是)
  {
    id: "HSK1-G02",
    hskLevel: 1,
    title: "Phủ định: 不是 (bú shì)",
    formula: "Chủ ngữ ➔ 不是 ➔ [Danh từ]",
    explanation: "Dùng '不是' đứng trước danh từ để phủ định danh tính hoặc sự vật (Không phải là...).",
    keywords: ["不是"],
    matcher: (s) => s.includes("不是"),
  },

  // 2. Câu khẳng định chữ 是
  {
    id: "HSK1-G01",
    hskLevel: 1,
    title: "Khẳng định danh tính: Câu chữ 是 (shì)",
    formula: "A ➔ 是 ➔ B",
    explanation: "Dùng '是' liên kết để khẳng định quan hệ danh tính hoặc phân loại (A là B).",
    keywords: ["是"],
    matcher: (s, tokens) => tokens.includes("是") && !s.includes("不是"),
  },

  // 3. Phủ định của 有: 没有 (Ưu tiên kiểm tra trước câu chữ 有)
  {
    id: "HSK1-G04",
    hskLevel: 1,
    title: "Phủ định sở hữu: 没有 (méiyǒu)",
    formula: "Chủ ngữ ➔ 没有 ➔ [Tân ngữ]",
    explanation: "Trong tiếng Trung, phủ định của '有' luôn dùng '没 / 没有', tuyệt đối không dùng '不有'.",
    keywords: ["没有", "没"],
    matcher: (s) => s.includes("没有") || s.includes("没"),
  },

  // 4. Câu khẳng định chữ 有 (Sở hữu / Tồn tại)
  {
    id: "HSK1-G03",
    hskLevel: 1,
    title: "Biểu thị sở hữu: Câu chữ 有 (yǒu)",
    formula: "Chủ ngữ ➔ 有 ➔ [Đồ vật / Người]",
    explanation: "Biểu thị quyền sở hữu hoặc sự tồn tại (Ai đó có người hoặc đồ vật gì).",
    keywords: ["有"],
    matcher: (s, tokens) => (tokens.includes("有") || s.includes("有")) && !s.includes("没"),
  },

  // 5. Câu hỏi nghi vấn với trợ từ 吗
  {
    id: "HSK1-G05",
    hskLevel: 1,
    title: "Câu hỏi Yes/No với trợ từ 吗 (ma)",
    formula: "[Câu trần thuật] + 吗?",
    explanation: "Chỉ cần thêm trợ từ '吗' vào cuối câu khẳng định là biến thành câu hỏi '...phải không?'.",
    keywords: ["吗"],
    matcher: (s) => s.endsWith("吗？") || s.endsWith("吗?") || s.includes("吗"),
  },

  // 6. Câu hỏi tỉnh lược với 呢
  {
    id: "HSK1-G06",
    hskLevel: 1,
    title: "Câu hỏi tỉnh lược với 呢 (ne)",
    formula: "[Danh từ / Đại từ] + 呢?",
    explanation: "Dùng để hỏi 'thế còn... thì sao?' hoặc hỏi vị trí của đối tượng dựa trên ngữ cảnh trước đó.",
    keywords: ["呢"],
    matcher: (s) => s.includes("呢"),
  },

  // 7. Câu hỏi với Đại từ nghi vấn
  {
    id: "HSK1-G07",
    hskLevel: 1,
    title: "Câu hỏi dùng đại từ nghi vấn",
    formula: "Giữ nguyên trật tự câu ➔ Đặt từ hỏi vào đúng vị trí cần biết",
    explanation: "Tiếng Trung không đảo từ hỏi lên đầu câu, mà đặt '什么, 谁, 哪儿, 几' ngay tại vị trí của câu trả lời.",
    keywords: ["什么", "谁", "哪儿", "哪", "几", "怎么", "多少"],
    matcher: (s) =>
      s.includes("什么") ||
      s.includes("谁") ||
      s.includes("哪儿") ||
      s.includes("哪") ||
      s.includes("几") ||
      s.includes("怎么") ||
      s.includes("多少"),
  },

  // 8. Cấu trúc cảm thán 太...了
  {
    id: "HSK1-G10",
    hskLevel: 1,
    title: "Câu cảm thán: 太...了 (tài...le)",
    formula: "太 + [Tính từ] + 了!",
    explanation: "Dùng để bày tỏ cảm xúc tán thưởng, ngợi khen mức độ cao (quá, cực kỳ... rồi).",
    keywords: ["太", "了"],
    matcher: (s) => s.includes("太") && s.includes("了"),
  },

  // 9. Giới từ chỉ nơi chốn 在 (zài)
  {
    id: "HSK1-G12",
    hskLevel: 1,
    title: "Vị trí nơi chốn: Giới từ 在 (zài)",
    formula: "Chủ ngữ ➔ 在 [Địa điểm] ➔ [Hành động]",
    explanation: "Trong tiếng Trung, vị trí '在 + Địa điểm' luôn đứng trước động từ (ở đâu rồi mới làm gì).",
    keywords: ["在"],
    matcher: (s, tokens) => {
      return tokens.includes("在") || (s.includes("在") && !s.includes("现在"));
    },
  },

  // 10. Động từ năng nguyện: 想 / 会 / 能
  {
    id: "HSK1-G14",
    hskLevel: 1,
    title: "Động từ năng nguyện (Khả năng & Mong muốn)",
    formula: "Chủ ngữ ➔ [想 / 会 / 能] ➔ [Động từ chính]",
    explanation: "Đứng trước động từ chính để biểu đạt mong muốn (想), kỹ năng học được (会), hoặc khả năng cho phép (能).",
    keywords: ["想", "会", "能"],
    matcher: (s) => s.includes("想") || s.includes("会") || s.includes("能"),
  },

  // 11. Câu liên động chỉ mục đích với 去 / 来
  {
    id: "HSK1-G15",
    hskLevel: 1,
    title: "Câu liên động mục đích: 去 / 来",
    formula: "Chủ ngữ ➔ [去 / 来] ➔ [Nơi chốn] ➔ [Hành động mục đích]",
    explanation: "Biểu thị đi hoặc đến một địa điểm nào đó để thực hiện một hành động cụ thể.",
    keywords: ["去", "来"],
    matcher: (s) => s.includes("去") || s.includes("来"),
  },

  // 12. Câu vị ngữ tính từ với 很
  {
    id: "HSK1-G09",
    hskLevel: 1,
    title: "Miêu tả đặc điểm: Vị ngữ tính từ với 很",
    formula: "Chủ ngữ ➔ 很 ➔ [Tính từ]",
    explanation: "Khi tính từ làm vị ngữ, '很' đóng vai trò từ đệm ngữ pháp bắt buộc để nối câu (không nhất thiết dịch là rất).",
    keywords: ["很"],
    matcher: (s) => s.includes("很"),
  },

  // 13. Trợ từ kết cấu sở hữu 的
  {
    id: "HSK1-G11",
    hskLevel: 1,
    title: "Quan hệ sở hữu: Trợ từ 的 (de)",
    formula: "[Người sở hữu] + 的 + [Vật sở hữu]",
    explanation: "Biểu thị quyền sở hữu hoặc tính chất tu sức (của ai, cái gì).",
    keywords: ["的"],
    matcher: (s) => s.includes("的"),
  },

  // 14. Số từ + Lượng từ + Danh từ
  {
    id: "HSK1-G13",
    hskLevel: 1,
    title: "Cách đếm số lượng: Số từ + Lượng từ",
    formula: "[Số từ] ➔ [Lượng từ: 个 / 本 / 块...] ➔ [Danh từ]",
    explanation: "Trong tiếng Trung, giữa số đếm và danh từ bắt buộc phải có lượng từ tương ứng (ví dụ: 一本书, 两个人).",
    keywords: ["个", "本", "块", "岁", "只", "些"],
    matcher: (s) => /[一二两三四五六七八九十0-9]+[个本书块岁只些]/.test(s) || s.includes("个") || s.includes("本") || s.includes("块"),
  },

  // 15. Trật tự câu cơ bản S-V-O (Fallback mặc định)
  {
    id: "HSK1-G00",
    hskLevel: 1,
    title: "Trật tự câu cơ bản: Chủ ngữ ➔ Động từ ➔ Tân ngữ",
    formula: "Chủ ngữ (S) ➔ Trạng từ thời gian ➔ Động từ (V) ➔ Tân ngữ (O)",
    explanation: "Trật tự nền tảng trong tiếng Trung: Ai làm gì, thời gian thường đặt trước động từ hành động.",
    keywords: [],
    matcher: () => true,
  },
];
