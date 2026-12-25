export type BeginnerQuestion = {
  id: string;
  prompt: string;
  choices: string[];
  audio: string[];
  answer: number;
  explanation: string;
  listen?: string;
  localOnly?: boolean;
};
const q = (
  id: string,
  prompt: string,
  choices: string[],
  audio: string[],
  answer: number,
  explanation: string,
  localOnly = false,
  listen?: string
): BeginnerQuestion => ({ id, prompt, choices, audio, answer, explanation, localOnly, listen });
export const beginnerQuiz: BeginnerQuestion[] = [
  q(
    "tone2",
    "Dấu thanh nào biểu thị thanh 2?",
    ["ā", "á", "ǎ", "à"],
    ["tone-1-a", "tone-2-a", "tone-3-a", "tone-4-a"],
    1,
    "Thanh 2 đi lên.",
    true
  ),
  q(
    "aspiration",
    "Trong cặp b và p, âm nào bật hơi mạnh hơn?",
    ["b", "p"],
    ["initial-b", "initial-p"],
    1,
    "Pinyin p là âm bật hơi.",
    true
  ),
  q(
    "hello",
    "Chọn lời chào khi mới gặp.",
    ["你好", "马", "白"],
    ["你好", "马", "白"],
    0,
    "你好 là lời chào."
  ),
  q(
    "ni",
    "Chữ nào có nghĩa là bạn?",
    ["好", "你", "马"],
    ["好", "你", "马"],
    1,
    "你 là đại từ ngôi thứ hai."
  ),
  q("hao", "Chữ nào nghĩa là tốt?", ["白", "马", "好"], ["白", "马", "好"], 2, "好 có nghĩa tốt."),
  q("one", "Chữ nào là số một?", ["五", "一", "八"], ["五", "一", "八"], 1, "一 là số một.", true),
  q("five", "Chữ nào là số năm?", ["八", "一", "五"], ["八", "一", "五"], 2, "五 là số năm.", true),
  q(
    "eight",
    "Chữ nào là số tám?",
    ["八", "五", "一"],
    ["八", "五", "一"],
    0,
    "八 là số tám.",
    true
  ),
  q(
    "big",
    "Chữ nào nghĩa là lớn?",
    ["不", "大", "口"],
    ["不", "大", "口"],
    1,
    "大 là to, lớn.",
    true
  ),
  q(
    "no",
    "Chữ nào mang nghĩa phủ định?",
    ["大", "好", "不"],
    ["大", "好", "不"],
    2,
    "不 là phó từ phủ định.",
    true
  ),
  q(
    "mouth",
    "Chữ nào nghĩa là miệng?",
    ["口", "女", "白"],
    ["口", "女", "白"],
    0,
    "口 là miệng.",
    true
  ),
  q("white", "Chữ nào nghĩa là trắng?", ["马", "白", "好"], ["马", "白", "好"], 1, "白 là trắng."),
  q(
    "woman",
    "Chữ nào chỉ nữ giới?",
    ["马", "大", "女"],
    ["马", "大", "女"],
    2,
    "女 chỉ nữ giới.",
    true
  ),
  q("horse", "Chữ nào nghĩa là ngựa?", ["马", "白", "你"], ["马", "白", "你"], 0, "马 là ngựa."),
  q(
    "tone1",
    "Chọn âm mang thanh 1.",
    ["ǐ", "ī", "ì", "í"],
    ["tone-3-i", "tone-1-i", "tone-4-i", "tone-2-i"],
    1,
    "Thanh 1 có cao độ cao và ngang.",
    true
  ),
  q(
    "tone3",
    "Chọn âm mang thanh 3.",
    ["ú", "ù", "ǔ", "ū"],
    ["tone-2-u", "tone-4-u", "tone-3-u", "tone-1-u"],
    2,
    "Thanh 3 đọc thấp, dạng đầy đủ hạ rồi lên.",
    true
  ),
  q(
    "tone4",
    "Chọn âm mang thanh 4.",
    ["à", "ā", "ǎ", "á"],
    ["tone-4-a", "tone-1-a", "tone-3-a", "tone-2-a"],
    0,
    "Thanh 4 đi xuống nhanh.",
    true
  ),
  q(
    "listen-ni",
    "Nghe rồi chọn chữ tương ứng.",
    ["好", "你", "白"],
    ["好", "你", "白"],
    1,
    "Âm nghe được là 你.",
    false,
    "你"
  ),
  q(
    "listen-ma",
    "Nghe rồi chọn chữ tương ứng.",
    ["白", "你好", "马"],
    ["白", "你好", "马"],
    2,
    "Âm nghe được là 马.",
    false,
    "马"
  ),
  q(
    "listen-ba",
    "Nghe và chọn âm tiết đúng.",
    ["pa", "ba", "ma"],
    ["syllable-pa", "syllable-ba", "syllable-ma"],
    1,
    "Âm nghe được bắt đầu bằng b.",
    true,
    "syllable-ba"
  ),
  q(
    "listen-ta",
    "Nghe và chọn âm tiết đúng.",
    ["ta", "da", "na"],
    ["syllable-ta", "syllable-da", "syllable-na"],
    0,
    "Âm nghe được bắt đầu bằng t.",
    true,
    "syllable-ta"
  ),
  q(
    "listen-kou",
    "Nghe rồi chọn âm tiết.",
    ["gou", "hou", "kou"],
    ["syllable-gou", "syllable-hou", "syllable-kou"],
    2,
    "Âm nghe được bắt đầu bằng k.",
    true,
    "syllable-kou"
  ),
  q(
    "final-ai",
    "Âm nào là vận mẫu ai?",
    ["ai", "ei", "ao"],
    ["final-ai", "final-ei", "final-ao"],
    0,
    "Vận mẫu ai kết thúc với âm i.",
    true
  ),
  q(
    "sandhi",
    "Chọn lời chào gồm hai chữ vốn mang thanh 3.",
    ["白", "你好", "马"],
    ["白", "你好", "马"],
    1,
    "Trong 你好, thanh đầu thường biến thành thanh 2 khi nói liền."
  ),
];
export function quizForAudio(local: boolean) {
  return beginnerQuiz.filter((x) => local || !x.localOnly);
}
