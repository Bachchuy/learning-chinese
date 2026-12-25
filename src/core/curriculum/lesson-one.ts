import segments from "./lesson-one-audio.json";

export const lessonOneAudio = segments;
export type LessonOneClip = keyof typeof lessonOneAudio;

// Checked against printed pages 1–3 (PDF 19–21). Own concise glosses.
export const lessonOneWords = [
  {
    hanzi: "你",
    pinyin: "nǐ",
    hanViet: "nhĩ",
    type: "Đại từ",
    meaning: "bạn; ngôi thứ hai",
    clip: "v-ni",
  },
  {
    hanzi: "好",
    pinyin: "hǎo",
    hanViet: "hảo",
    type: "Tính từ",
    meaning: "tốt; đẹp",
    clip: "v-hao",
  },
  {
    hanzi: "你好",
    pinyin: "nǐ hǎo",
    hanViet: "nhĩ hảo",
    type: "Lời chào",
    meaning: "xin chào",
    clip: "v-nihao",
  },
  { hanzi: "一", pinyin: "yī", hanViet: "nhất", type: "Số từ", meaning: "một", clip: "v-yi" },
  { hanzi: "五", pinyin: "wǔ", hanViet: "ngũ", type: "Số từ", meaning: "năm", clip: "v-wu" },
  { hanzi: "八", pinyin: "bā", hanViet: "bát", type: "Số từ", meaning: "tám", clip: "v-ba" },
  { hanzi: "大", pinyin: "dà", hanViet: "đại", type: "Tính từ", meaning: "to; lớn", clip: "v-da" },
  {
    hanzi: "不",
    pinyin: "bù",
    hanViet: "bất",
    type: "Phó từ",
    meaning: "không; chẳng",
    clip: "v-bu",
  },
  {
    hanzi: "口",
    pinyin: "kǒu",
    hanViet: "khẩu",
    type: "Danh từ / lượng từ",
    meaning: "miệng; lượng từ đếm người trong gia đình",
    clip: "v-kou",
  },
  { hanzi: "白", pinyin: "bái", hanViet: "bạch", type: "Tính từ", meaning: "trắng", clip: "v-bai" },
  {
    hanzi: "女",
    pinyin: "nǚ",
    hanViet: "nữ",
    type: "Tính từ",
    meaning: "nữ; phụ nữ",
    clip: "v-nv",
  },
  { hanzi: "马", pinyin: "mǎ", hanViet: "mã", type: "Danh từ", meaning: "ngựa", clip: "v-ma" },
] as const;

export const lessonOneInitials = ["b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h"] as const;
export const lessonOneFinals = ["a", "o", "e", "i", "u", "ü", "ai", "ei", "ao", "ou"] as const;
export const lessonOneCombinations = [
  ["b", "ba bo bi bu bai bei bao"],
  ["p", "pa po pi pu pai pei pao pou"],
  ["m", "ma mo me mi mu mai mei mao mou"],
  ["f", "fa fo fu fei fou"],
  ["d", "da de di du dai dei dao dou"],
  ["t", "ta te ti tu tai tao tou"],
  ["n", "na ne ni nu nü nai nei nao nou"],
  ["l", "la le li lu lü lai lei lao lou"],
  ["g", "ga ge gu gai gei gao gou"],
  ["k", "ka ke ku kai kei kao kou"],
  ["h", "ha he hu hai hei hao hou"],
  ["∅", "yi wu yu"],
] as const;

// Exact writing sequence from printed p. 12 (PDF p. 30).
export const lessonOneWritingChars = [
  "一",
  "八",
  "五",
  "不",
  "大",
  "口",
  "白",
  "女",
  "你",
  "好",
  "马",
] as const;
