// Semantic roles, not model-authored hex values. Pair color with labels.
export const grammarRoles = {
  subject: { label: "Chủ ngữ", chip: "bg-slate-100 text-slate-700", ink: "text-slate-600" },
  marker: {
    label: "Từ đánh dấu cấu trúc",
    chip: "bg-amber-50 text-amber-800",
    ink: "text-amber-700",
  },
  object: { label: "Tân ngữ", chip: "bg-blue-50 text-blue-800", ink: "text-blue-700" },
  verb: { label: "Động từ", chip: "bg-emerald-50 text-emerald-800", ink: "text-emerald-700" },
  complement: {
    label: "Thành phần bổ sung",
    chip: "bg-violet-50 text-violet-800",
    ink: "text-violet-700",
  },
  adjective: { label: "Tính từ", chip: "bg-pink-50 text-pink-800", ink: "text-pink-700" },
  adverb: { label: "Trạng ngữ", chip: "bg-cyan-50 text-cyan-800", ink: "text-cyan-800" },
  other: { label: "Thành phần khác", chip: "bg-slate-100 text-slate-700", ink: "text-slate-700" },
} as const;
export type GrammarRole = keyof typeof grammarRoles;
export const baIllustration = {
  title: "把字句 — Câu chữ 把",
  formula: [
    { text: "Chủ ngữ", role: "subject" },
    { text: "把", role: "marker" },
    { text: "Tân ngữ", role: "object" },
    { text: "Động từ", role: "verb" },
    { text: "Thành phần khác", role: "complement" },
  ],
  example: [
    { text: "我", role: "subject" },
    { text: "把", role: "marker" },
    { text: "书", role: "object" },
    { text: "放", role: "verb" },
    { text: "在桌子上了。", role: "complement" },
  ],
  pinyin: "Wǒ bǎ shū fàng zài zhuōzi shàng le.",
  meaning: "Tôi đã đặt sách lên bàn.",
} as const;
