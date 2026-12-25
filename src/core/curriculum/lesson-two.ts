// Lesson 2: verified printed pages 13–18 of the user's book (PDF 31–36).
// Explanations and additional assessment are independently authored.
export const lessonTwoWords = [
  ["忙", "máng", "mang", "Tính từ", "bận"],
  ["吗", "ma", "ma", "Trợ từ", "trợ từ nghi vấn cuối câu"],
  ["很", "hěn", "ngận, hấn", "Phó từ", "rất"],
  ["汉语", "Hànyǔ", "Hán ngữ", "Danh từ", "tiếng Hán"],
  ["难", "nán", "nan", "Tính từ", "khó"],
  ["太", "tài", "thái", "Phó từ", "quá; lắm"],
  ["爸爸", "bàba", "bả bả", "Danh từ", "bố"],
  ["妈妈", "māma", "ma ma", "Danh từ", "mẹ"],
  ["他", "tā", "tha", "Đại từ", "anh ấy; ông ấy"],
  ["她", "tā", "tha", "Đại từ", "cô ấy; bà ấy"],
  ["男", "nán", "nam", "Tính từ", "nam; con trai"],
  ["哥哥", "gēge", "ca ca", "Danh từ", "anh trai"],
  ["弟弟", "dìdi", "đệ đệ", "Danh từ", "em trai"],
  ["妹妹", "mèimei", "muội muội", "Danh từ", "em gái"],
] as const;
export const lessonTwoReading = [
  ["A", "你忙吗？", "Nǐ máng ma?", "Bạn có bận không?"],
  ["B", "很忙。", "Hěn máng.", "Rất bận."],
  ["A", "汉语难吗？", "Hànyǔ nán ma?", "Tiếng Hán khó không?"],
  ["B", "不太难。", "Bú tài nán.", "Không khó lắm."],
] as const;
export const nasalFinals = ["an", "en", "ang", "eng", "ong"] as const;
export const nasalRows = [
  ["b", "ban ben bang beng"],
  ["p", "pan pen pang peng"],
  ["m", "man men mang meng"],
  ["f", "fan fen fang feng"],
  ["d", "dan den dang deng dong"],
  ["t", "tan tang teng tong"],
  ["n", "nan nen nang neng nong"],
  ["l", "lan lang leng long"],
  ["g", "gan gen gang geng gong"],
  ["k", "kan ken kang keng kong"],
  ["h", "han hen hang heng hong"],
] as const;
export const writingChars = [
  "太",
  "汉",
  "语",
  "吗",
  "妈",
  "爸",
  "很",
  "忙",
  "他",
  "她",
  "难",
] as const;
export const exerciseGroups = [
  {
    id: "tones",
    title: "声调 · Thanh điệu",
    page: 16,
    description: "Luyện bốn thanh của 10 âm tiết, sau đó đọc từ tương ứng.",
  },
  {
    id: "neutral",
    title: "轻声 · Thanh nhẹ",
    page: 16,
    description: "Đọc các từ và cụm có âm tiết cuối nhẹ, ngắn.",
  },
  {
    id: "half",
    title: "半三声 · Nửa thanh ba",
    page: 16,
    description: "Đọc thanh 3 ở âm vực thấp trước thanh khác hoặc thanh nhẹ.",
  },
  {
    id: "contrast",
    title: "辨音辨调 · Phân biệt âm và thanh",
    page: 17,
    description: "So sánh vận mẫu mũi, phụ âm và cao độ.",
  },
  {
    id: "read",
    title: "认读 · Nhận mặt chữ và đọc",
    page: 17,
    description: "Nhận biết các từ, cụm và đọc hội thoại.",
  },
  {
    id: "answer",
    title: "回答问题 · Trả lời câu hỏi",
    page: 17,
    description: "Tự trả lời bốn câu hỏi; có thể nói hoặc nhập chữ.",
  },
  {
    id: "complete",
    title: "完成会话 · Hoàn thành hội thoại",
    page: 17,
    description: "Điền lượt lời còn thiếu vào ba hội thoại.",
  },
  {
    id: "write",
    title: "写汉字 · Tập viết chữ Hán",
    page: 18,
    description: "Luyện 11 chữ trong bảng mẫu của sách.",
  },
] as const;
export const lessonTwoNotes = [
  {
    title: "Vận mẫu mũi",
    text: "an, en kết thúc bằng -n: đầu lưỡi chạm vùng lợi. ang, eng, ong kết thúc bằng -ng: phần sau lưỡi nâng về ngạc mềm. Trong sách, a của an và ang có sắc thái khác nhau; e trong en/eng gần âm trung tâm, o trong ong gần u.",
    example: "an / ang · en / eng · ong",
  },
  {
    title: "Thanh nhẹ · 轻声",
    text: "Âm tiết thanh nhẹ đọc ngắn, nhẹ, không ghi dấu thanh. Cao độ phụ thuộc vào âm tiết đứng trước.",
    example: "māma · bàba · gēge · mèimei",
  },
  {
    title: "Nửa thanh ba · 半三声",
    text: "Khi thanh 3 đứng trước thanh 1, 2, 4 hoặc thanh nhẹ, thường chỉ đọc phần thấp/đi xuống, rồi chuyển sang âm sau; không cố kéo đuôi lên. Đây không phải quy tắc hai thanh 3 liền nhau.",
    example: "hěn máng · hěn nán · hǎo ma",
  },
] as const;
export const extraNotes = [
  {
    title: "Hỏi với 吗",
    text: "Thêm 吗 cuối một câu trần thuật để hỏi có/không. Câu trả lời có thể ngắn gọn, khẳng định hoặc phủ định.",
    example: "你忙吗？ → 很忙。",
  },
  {
    title: "不太 và biến điệu của 不",
    text: "不太 diễn tả mức độ không cao. 不 trước âm thanh 4 thường đọc bú, như bú tài; trước thanh khác thường đọc bù.",
    example: "不太难 · 不难",
  },
  {
    title: "他 / 她",
    text: "Hai chữ cùng âm tā nhưng phân biệt người được nhắc đến qua chữ viết và ngữ cảnh.",
    example: "他 · 她",
  },
] as const;
