import { GrammarPoint } from "../types";

export const HSK1_GRAMMAR_POINTS: GrammarPoint[] = [
  // 1. Phủ định của 是 (Ưu tiên kiểm tra trước câu chữ 是)
  {
    id: "HSK1-G02",
    hskLevel: 1,
    title: "Phủ định của 是: 不是 (bú shì)",
    formula: "Chủ ngữ + 不是 + Tân ngữ danh từ",
    explanation: "Dùng '不是' đứng trước danh từ/đại từ để phủ định danh tính hoặc sự vật (Không phải là...).",
    keywords: ["不是"],
    matcher: (s) => s.includes("不是"),
  },

  // 2. Câu khẳng định chữ 是
  {
    id: "HSK1-G01",
    hskLevel: 1,
    title: "Câu chữ 是 (shì) - Phán đoán & Khẳng định",
    formula: "A + 是 + B",
    explanation: "Dùng '是' liên kết hai danh từ/đại từ để phán đoán hoặc khẳng định danh tính (A là B).",
    keywords: ["是"],
    matcher: (s, tokens) => tokens.includes("是") && !s.includes("不是"),
  },

  // 3. Phủ định của 有: 没有 (Ưu tiên kiểm tra trước câu chữ 有)
  {
    id: "HSK1-G04",
    hskLevel: 1,
    title: "Phủ định của 有: 没有 (méiyǒu)",
    formula: "Chủ ngữ + 没有 + Tân ngữ",
    explanation: "Trong tiếng Trung, phủ định của '有' luôn dùng '没/没有', tuyệt đối không dùng '不有'.",
    keywords: ["没有", "没"],
    matcher: (s) => s.includes("没有") || s.includes("没"),
  },

  // 4. Câu khẳng định chữ 有 (Sở hữu / Tồn tại)
  {
    id: "HSK1-G03",
    hskLevel: 1,
    title: "Câu chữ 有 (yǒu) - Biểu thị sở hữu",
    formula: "Chủ ngữ + 有 + Tân ngữ",
    explanation: "Biểu thị quyền sở hữu hoặc sự tồn tại của người/vật (Ai đó có cái gì).",
    keywords: ["有"],
    matcher: (s, tokens) => (tokens.includes("有") || s.includes("有")) && !s.includes("没"),
  },

  // 5. Câu hỏi nghi vấn với trợ từ 吗
  {
    id: "HSK1-G05",
    hskLevel: 1,
    title: "Câu hỏi nghi vấn Yes/No với 吗 (ma)",
    formula: "Mệnh đề khẳng định + 吗?",
    explanation: "Thêm trợ từ '吗' vào cuối câu khẳng định bất kỳ để biến thành câu hỏi phải không / có... không.",
    keywords: ["吗"],
    matcher: (s) => s.endsWith("吗？") || s.endsWith("吗?") || s.includes("吗"),
  },

  // 6. Câu hỏi tỉnh lược với 呢
  {
    id: "HSK1-G06",
    hskLevel: 1,
    title: "Câu hỏi tỉnh lược với 呢 (ne)",
    formula: "Danh từ / Đại từ + 呢?",
    explanation: "Dùng để hỏi 'thế còn... thì sao?' hoặc hỏi vị trí của người/vật dựa trên ngữ cảnh đã biết trước.",
    keywords: ["呢"],
    matcher: (s) => s.includes("呢"),
  },

  // 7. Câu hỏi với Đại từ nghi vấn (什么, 谁, 哪儿, 几, 怎么)
  {
    id: "HSK1-G07",
    hskLevel: 1,
    title: "Câu hỏi dùng đại từ nghi vấn",
    formula: "Trật tự câu giữ nguyên, thay đại từ nghi vấn vào đúng vị trí cần hỏi",
    explanation: "Khác với tiếng Anh/Việt, tiếng Trung không đảo từ hỏi lên đầu câu mà đặt ngay vào vị trí của câu trả lời.",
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
    title: "Cấu trúc cảm thán: 太...了 (tài...le)",
    formula: "太 + Tính từ + 了!",
    explanation: "Dùng để biểu thị mức độ quá cao hoặc bày tỏ cảm xúc khen ngợi, tán thưởng (quá, cực kỳ... rồi).",
    keywords: ["太", "了"],
    matcher: (s) => s.includes("太") && s.includes("了"),
  },

  // 9. Giới từ chỉ nơi chốn 在 (zài)
  {
    id: "HSK1-G12",
    hskLevel: 1,
    title: "Giới từ chỉ nơi chốn: 在 (zài)",
    formula: "Chủ ngữ + 在 + Địa điểm (+ Hành động)",
    explanation: "Trong tiếng Trung, vị trí nơi chốn '在 + Địa điểm' thường đứng TRƯỚC động từ hành động (ở đâu làm gì).",
    keywords: ["在"],
    matcher: (s, tokens) => {
      // Phải là từ "在" độc lập, loại trừ "现在"
      return tokens.includes("在") || (s.includes("在") && !s.includes("现在"));
    },
  },

  // 10. Động từ năng nguyện: 想 / 会 / 能
  {
    id: "HSK1-G14",
    hskLevel: 1,
    title: "Động từ năng nguyện: 想 / 会 / 能",
    formula: "Chủ ngữ + 想/会/能 + Động từ chính",
    explanation: "Đứng trước động từ vị ngữ để biểu thị mong muốn (想), kỹ năng qua học tập (会), hoặc khả năng điều kiện (能).",
    keywords: ["想", "会", "能"],
    matcher: (s) => s.includes("想") || s.includes("会") || s.includes("能"),
  },

  // 11. Câu liên động chỉ mục đích với 去 / 来
  {
    id: "HSK1-G15",
    hskLevel: 1,
    title: "Câu liên động chỉ mục đích: 去 / 来",
    formula: "Chủ ngữ + 去/来 + Nơi chốn + Hành động mục đích",
    explanation: "Biểu thị đi/đến một địa điểm nào đó để thực hiện một hành vi, mục đích cụ thể.",
    keywords: ["去", "来"],
    matcher: (s) => s.includes("去") || s.includes("来"),
  },

  // 12. Câu vị ngữ tính từ với 很
  {
    id: "HSK1-G09",
    hskLevel: 1,
    title: "Câu vị ngữ tính từ với 很 (hěn)",
    formula: "Chủ ngữ + 很 + Tính từ",
    explanation: "Trong câu miêu tả tính chất, '很' đóng vai trò từ đệm ngữ pháp bắt buộc giữa Chủ ngữ và Tính từ (không dịch là rất).",
    keywords: ["很"],
    matcher: (s) => s.includes("很"),
  },

  // 13. Trợ từ kết cấu sở hữu 的
  {
    id: "HSK1-G11",
    hskLevel: 1,
    title: "Trợ từ sở hữu: 的 (de)",
    formula: "Định ngữ (người sở hữu) + 的 + Trung tâm ngữ (vật được sở hữu)",
    explanation: "Biểu thị mối quan hệ sở hữu hoặc tính chất tu sức (của ai, cái gì).",
    keywords: ["的"],
    matcher: (s) => s.includes("的"),
  },

  // 14. Số từ + Lượng từ + Danh từ
  {
    id: "HSK1-G13",
    hskLevel: 1,
    title: "Cấu trúc Số từ + Lượng từ + Danh từ",
    formula: "Số từ + 个/本/块/岁... + Danh từ",
    explanation: "Trong tiếng Trung, giữa số từ và danh từ bắt buộc phải có LƯỢNG TỪ tương ứng (ví dụ: 一本书, 两个人).",
    keywords: ["个", "本", "块", "岁", "只", "些"],
    matcher: (s) => /[一二两三四五六七八九十0-9]+[个本书块岁只些]/.test(s) || s.includes("个") || s.includes("本") || s.includes("块"),
  },

  // 15. Trật tự câu cơ bản S-V-O (Fallback mặc định)
  {
    id: "HSK1-G00",
    hskLevel: 1,
    title: "Trật tự câu cơ bản tiếng Trung (S-V-O)",
    formula: "Chủ ngữ (S) + Trạng từ thời gian + Vị ngữ động từ (V) + Tân ngữ (O)",
    explanation: "Cấu trúc nền tảng tiếng Trung: Chủ ngữ đứng đầu, trạng ngữ thời gian đứng trước động từ, và tân ngữ đứng sau động từ.",
    keywords: [],
    matcher: () => true, // Fallback nếu không khớp quy tắc đặc thù nào ở trên
  },
];
