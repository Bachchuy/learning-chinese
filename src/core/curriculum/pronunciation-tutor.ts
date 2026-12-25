// Local textbook-backed exercises. Labels are pedagogical targets, not acoustic diagnoses.
export type Clip = {
  lesson: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
  id: string;
  label: string;
  hanzi?: string;
};
export type Question = {
  id: string;
  clip: Clip;
  options: readonly string[];
  answer: string;
  hint: string;
};
export type Skill = {
  id: string;
  name: string;
  goal: string;
  tip: string;
  examples: Clip[];
  questions: Question[];
  transfer: Clip;
};
const l1 = (id: string, label: string, hanzi?: string): Clip => ({ lesson: 1, id, label, hanzi });
const l2 = (id: string, label: string, hanzi?: string): Clip => ({ lesson: 2, id, label, hanzi });
export const clipUrl = (c: Clip) =>
  "/api/local-textbook-audio/hanyu/v1/l" + c.lesson + "?clip=" + encodeURIComponent(c.id);
const toneLabels = ["Thanh 1", "Thanh 2", "Thanh 3", "Thanh 4"] as const;
export const toneTips = [
  "Giữ giọng tương đối cao và đều.",
  "Bắt đầu vừa, đưa giọng lên rõ.",
  "Khi đọc riêng có thể hạ rồi nâng; trong cụm thường thấp.",
  "Bắt đầu cao rồi hạ giọng rõ và gọn.",
] as const;
const toneRows = [
  ["ā", "á", "ǎ", "à"],
  ["ī", "í", "ǐ", "ì"],
  ["ū", "ú", "ǔ", "ù"],
];
const l2ToneRows = [
  ["tā", "tá", "tǎ", "tà"],
  ["māng", "máng", "mǎng", "màng"],
  ["hēn", "hén", "hěn", "hèn"],
  ["nān", "nán", "nǎn", "nàn"],
  ["hān", "hán", "hǎn", "hàn"],
  ["bā", "bá", "bǎ", "bà"],
  ["mā", "má", "mǎ", "mà"],
  ["gē", "gé", "gě", "gè"],
  ["mēi", "méi", "měi", "mèi"],
  ["dī", "dí", "dǐ", "dì"],
];
const toneQuestions: Question[] = [
  ...toneRows.flatMap((row, i) =>
    row.map((label, j) => ({
      id: "l1-tone-" + i + "-" + j,
      clip: l1("tone-" + (j + 1) + "-" + ["a", "i", "u"][i], label),
      options: toneLabels,
      answer: toneLabels[j],
      hint: toneTips[j],
    }))
  ),
  ...l2ToneRows.flatMap((row, i) =>
    row.map((label, j) => ({
      id: "l2-tone-" + i + "-" + j,
      clip: l2("drill-tones-" + (i * 4 + j), label),
      options: toneLabels,
      answer: toneLabels[j],
      hint: toneTips[j],
    }))
  ),
];
function pair(id: string, a: Clip, b: Clip, hint: string): Question[] {
  return [a, b].map((clip, i) => ({
    id: id + "-" + i,
    clip,
    options: [a.label, b.label],
    answer: clip.label,
    hint,
  }));
}
const aspirationTip =
  "Giữ một mẩu giấy trước miệng. Âm p, t, k có luồng hơi bật mạnh hơn b, d, g; không cố rung thanh quản như phụ âm hữu thanh tiếng Việt.";
const nasalTip =
  "Với -n, đầu lưỡi chạm vùng lợi; với -ng, phần sau lưỡi nâng về ngạc mềm. Lắng nghe phần cuối, không thêm nguyên âm.";
const roundTip =
  "Giữ lưỡi cao phía trước như khi đọc i, rồi tròn môi để tạo ü. Không kéo lưỡi ra sau như u.";
const aspirationPairs = [
  ["ba", "pa"],
  ["bi", "pi"],
  ["bu", "pu"],
  ["da", "ta"],
  ["di", "ti"],
  ["ga", "ka"],
  ["gu", "ku"],
];
const nasalPairs = [
  ["ban", "bang"],
  ["ben", "beng"],
  ["pan", "pang"],
  ["man", "mang"],
  ["han", "hang"],
  ["hen", "heng"],
  ["nan", "nang"],
];
const roundPairs = [
  ["nu", "nv"],
  ["lu", "lv"],
];
const display = (s: string) => s.replace("v", "ü");
const pairs = (rows: string[][], lesson: 1 | 2, tip: string) =>
  rows.flatMap(([a, b]) =>
    pair(
      lesson + "-" + a + "-" + b,
      { lesson, id: "syllable-" + a, label: display(a) },
      { lesson, id: "syllable-" + b, label: display(b) },
      tip
    )
  );
const half = [
  ["hěn gāo", "3 + 1"],
  ["hěn nán", "3 + 2"],
  ["hěn dà", "3 + 4"],
  ["hǎo ba", "3 + nhẹ"],
  ["nǐ hē", "3 + 1"],
  ["nǐ lái", "3 + 2"],
  ["mǐfàn", "3 + 4"],
  ["hǎo le", "3 + nhẹ"],
  ["běn bān", "3 + 1"],
  ["běnlái", "3 + 2"],
  ["hěn bàng", "3 + 4"],
  ["hěn pàng", "3 + 4"],
];
const halfOptions = ["3 + 1", "3 + 2", "3 + 4", "3 + nhẹ"];
const neutral = [
  "māma",
  "gēge",
  "tā de",
  "tāmen",
  "hóng de",
  "máng ma",
  "lái ma",
  "bái de",
  "nǎinai",
  "hǎo ma",
  "bǎo le",
  "pǎo le",
  "dìdi",
  "mèimei",
  "lèi ma",
  "lèi le",
];
const neutralExamples = neutral.map((label, i) => l2("drill-neutral-" + i, label));
const halfExamples = half.map(([label], i) => l2("drill-half-" + i, label));
const aspiration = pairs(aspirationPairs, 1, aspirationTip),
  nasal = pairs(nasalPairs, 2, nasalTip),
  rounded = pairs(roundPairs, 1, roundTip);
const halfQuestions = half.map(([label, answer], i) => ({
  id: "half-" + i,
  clip: l2("drill-half-" + i, label),
  options: halfOptions,
  answer,
  hint: "Thanh 3 ở đầu cụm thường giữ thấp; nghe thanh của âm tiết thứ hai.",
}));
const neutralQuestions = neutralExamples.map((clip, i) => {
  const answer = i < 4 ? "1 + nhẹ" : i < 8 ? "2 + nhẹ" : i < 12 ? "3 + nhẹ" : "4 + nhẹ";
  return {
    id: "neutral-" + i,
    clip,
    options: ["1 + nhẹ", "2 + nhẹ", "3 + nhẹ", "4 + nhẹ"],
    answer,
    hint: "Âm cuối nhẹ và ngắn; chú ý hướng thanh của âm tiết đầu.",
  };
});
export const skills: Skill[] = [
  {
    id: "tones",
    name: "Bốn thanh cơ bản",
    goal: "Nghe ra hướng giọng cao, lên, thấp, xuống.",
    tip: "Nghe cùng một âm với bốn thanh. Thanh 3 trong câu không luôn có đuôi lên.",
    examples: toneQuestions.slice(0, 4).map((q) => q.clip),
    questions: toneQuestions,
    transfer: l2("word-0", "máng", "忙"),
  },
  {
    id: "aspiration",
    name: "Bật hơi",
    goal: "Phân biệt b/p, d/t và g/k.",
    tip: aspirationTip,
    examples: aspiration.slice(0, 2).map((q) => q.clip),
    questions: aspiration,
    transfer: l2("word-6", "bàba", "爸爸"),
  },
  {
    id: "nasal",
    name: "Âm mũi cuối",
    goal: "Phân biệt -n với -ng.",
    tip: nasalTip,
    examples: nasal.slice(0, 2).map((q) => q.clip),
    questions: nasal,
    transfer: l2("line-1", "Hěn máng.", "很忙。"),
  },
  {
    id: "rounded",
    name: "Môi và lưỡi: u / ü",
    goal: "Nghe và nói hai nguyên âm khác vị trí lưỡi.",
    tip: roundTip,
    examples: rounded.slice(0, 2).map((q) => q.clip),
    questions: rounded,
    transfer: l1("v-nv", "nǚ", "女"),
  },
  {
    id: "pairs",
    name: "Thanh 3 trong cụm",
    goal: "Giữ thanh 3 thấp trước các thanh khác.",
    tip: "Không cố đọc đầy đủ đường xuống-lên ở mọi thanh 3. Hai thanh 3 liên tiếp có quy tắc riêng.",
    examples: halfExamples.slice(0, 4),
    questions: halfQuestions,
    transfer: l2("line-1", "Hěn máng.", "很忙。"),
  },
  {
    id: "neutral",
    name: "Thanh nhẹ",
    goal: "Nhận ra thanh chính đứng trước âm tiết nhẹ.",
    tip: "Âm nhẹ thường ngắn và không có đường cao độ cố định; nghe nhịp cả từ.",
    examples: [neutralExamples[0], neutralExamples[5], neutralExamples[9], neutralExamples[12]],
    questions: neutralQuestions,
    transfer: l2("line-0", "Nǐ máng ma?", "你忙吗？"),
  },
];
export type MatrixCell = {
  first: number;
  second: number;
  hanzi: string;
  pinyin: string;
  meaning: string;
  clip: Clip;
  note?: string;
};
// Later lessons use existing ASR-exact textbook word segments; the API checks the manifest and word identity.
const word = (lesson: Clip["lesson"], index: number, label: string, hanzi: string): Clip => ({
  lesson,
  id: "w-" + index,
  label,
  hanzi,
});
const matrixData: [string, string, string, Clip, string?][] = [
  ["今天", "jīntiān", "hôm nay", word(4, 0, "jīntiān", "今天")],
  ["开学", "kāixué", "khai giảng", word(14, 4, "kāixué", "开学")],
  ["中午", "zhōngwǔ", "buổi trưa", word(7, 0, "zhōngwǔ", "中午")],
  ["鸡蛋", "jīdàn", "trứng gà", word(7, 9, "jīdàn", "鸡蛋")],
  ["房间", "fángjiān", "phòng", word(10, 9, "fángjiān", "房间")],
  ["职员", "zhíyuán", "nhân viên", word(10, 1, "zhíyuán", "职员")],
  ["寒冷", "hán lěng", "lạnh", l2("drill-contrast-6", "hán lěng", "寒冷")],
  ["学校", "xuéxiào", "trường học", word(4, 10, "xuéxiào", "学校")],
  ["很高", "hěn gāo", "rất cao", halfExamples[0]],
  ["很难", "hěn nán", "rất khó", halfExamples[1]],
  [
    "你好",
    "nǐ hǎo",
    "xin chào",
    l1("v-nihao", "ní hǎo", "你好"),
    "Hai thanh 3: âm đầu thường chuyển thành thanh 2.",
  ],
  ["很大", "hěn dà", "rất lớn", halfExamples[2]],
  ["汽车", "qìchē", "ô tô", word(14, 11, "qìchē", "汽车")],
  ["面条", "miàntiáo", "mì sợi", word(7, 13, "miàntiáo", "面条")],
  ["汉语", "Hànyǔ", "tiếng Hán", l2("word-3", "Hànyǔ", "汉语")],
  [
    "贵姓",
    "guìxìng",
    "quý danh",
    word(6, 1, "guìxìng", "贵姓"),
    "Thanh 4 thứ hai vẫn đi xuống; luyện cả cụm, không ép hai đường cao độ giống nhau.",
  ],
];
export const toneMatrix: MatrixCell[] = matrixData.map(
  ([hanzi, pinyin, meaning, clip, note], i) => ({
    first: Math.floor(i / 4) + 1,
    second: (i % 4) + 1,
    hanzi,
    pinyin,
    meaning,
    clip,
    note,
  })
);
export const sandhi = [
  {
    title: "Hai thanh 3 liên tiếp",
    example: "你好",
    reading: "ní hǎo",
    note: "Âm tiết đầu chuyển gần thanh 2.",
    clip: l1("v-nihao", "ní hǎo", "你好"),
  },
  {
    title: "不 trước thanh 4",
    example: "不太难",
    reading: "bú tài nán",
    note: "不 chuyển từ thanh 4 sang thanh 2 trước 太.",
    clip: l2("line-3", "bú tài nán", "不太难"),
  },
];
export type Attempt = { question: string; correct: boolean; retry: boolean };
export type QueueItem = { q: Question; retry: boolean };
export function makeQueue(skill: Skill, random: () => number = Math.random): QueueItem[] {
  // First six questions are sampled without replacement. Retry is explicitly separate.
  const pool = [...skill.questions];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 6).map((q) => ({ q, retry: false }));
}
export function advanceQueue(queue: readonly QueueItem[], correct: boolean): QueueItem[] {
  const [head, ...rest] = queue;
  if (!head) return [];
  return !correct && !head.retry ? [...rest, { q: head.q, retry: true }] : rest;
}
export function summarizeAttempts(attempts: readonly Attempt[]) {
  const first = attempts.filter((a) => !a.retry),
    retry = attempts.filter((a) => a.retry);
  return {
    first: first.length,
    correct: first.filter((a) => a.correct).length,
    retries: retry.length,
    retryCorrect: retry.filter((a) => a.correct).length,
  };
}
export type SkillSession = {
  skill: string;
  attempts: Attempt[];
  selfReviewed: boolean;
  transferReviewed: boolean;
};
export function recommendedSkill(sessions: readonly SkillSession[]): string {
  const recent = new Map(sessions.map((s) => [s.skill, s]));
  const tested = skills.filter((s) => recent.has(s.id));
  if (!tested.length) return skills[0].id;
  const weak = tested
    .map((s) => ({ id: s.id, ...summarizeAttempts(recent.get(s.id)!.attempts) }))
    .filter((s) => s.first > 0 && s.correct < s.first)
    .sort((a, b) => a.correct / a.first - b.correct / b.first);
  return weak[0]?.id ?? skills.find((s) => !recent.has(s.id))?.id ?? skills[0].id;
}

/** Prioritize missed listening examples, not inferred pronunciation errors. */
export function practiceExamples(skill: Skill, attempts: readonly Attempt[]): Clip[] {
  const missed = new Set(attempts.filter((a) => !a.retry && !a.correct).map((a) => a.question));
  const result: Clip[] = [];
  const add = (c: Clip) => {
    if (result.length < 4 && !result.some((x) => clipUrl(x) === clipUrl(c))) result.push(c);
  };
  for (const q of skill.questions) if (missed.has(q.id)) add(q.clip);
  for (const c of skill.examples) add(c);
  return result;
}
export function practiceTone(skill: Skill, clip: Clip): number | undefined {
  if (skill.id !== "tones") return undefined;
  const q = skill.questions.find((q) => clipUrl(q.clip) === clipUrl(clip));
  const n = Number(q?.answer.slice(-1));
  return n >= 1 && n <= 4 ? n : undefined;
}

/** Find a true recorded contrast for the chosen wrong listening option.
 * Same tone-drill row or identical two-option set; no invented clip or TTS.
 */
export function listeningContrast(skill: Skill, q: Question, wrong: string): Clip | undefined {
  if (wrong === q.answer || !q.options.includes(wrong)) return undefined;
  if (skill.id === "tones") {
    const group = q.id.slice(0, q.id.lastIndexOf("-"));
    return skill.questions.find(
      (x) => x.id.slice(0, x.id.lastIndexOf("-")) === group && x.answer === wrong
    )?.clip;
  }
  if (q.options.length !== 2) return undefined;
  return skill.questions.find(
    (x) =>
      x.answer === wrong && x.options.length === 2 && q.options.every((o) => x.options.includes(o))
  )?.clip;
}
/** The existing local ASR/alignment pilot is scoped to these exact source clips. */
export function tutorAlignmentTarget(c: Clip): string | undefined {
  if (c.lesson !== 2) return undefined;
  const targets: Record<string, string> = {
    "line-0": "你忙吗",
    "line-1": "很忙",
    "line-2": "汉语难吗",
    "line-3": "不太难",
  };
  const target = targets[c.id];
  return target && c.hanzi?.replace(/[\s\p{P}]/gu, "") === target ? target : undefined;
}
