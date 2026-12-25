import { grammarRoles, type GrammarRole } from "@/core/curriculum/grammar-pattern";
type Segment = { text: string; role: GrammarRole };
export function GrammarPattern({
  title,
  formula,
  example,
  pinyin,
  meaning,
}: {
  title: string;
  formula: readonly Segment[];
  example: readonly Segment[];
  pinyin: string;
  meaning: string;
}) {
  return (
    <article className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <h3 className="text-lg font-bold">{title}</h3>
      <div className="flex flex-wrap items-center gap-1.5" aria-label="Công thức">
        {formula.map((s, i) => (
          <span key={i} className="inline-flex items-center gap-1.5">
            {i > 0 && <span className="text-slate-500">+</span>}
            <span
              className={`rounded-xl px-3 py-2 text-sm font-semibold ${grammarRoles[s.role].chip}`}
            >
              {s.text}
            </span>
          </span>
        ))}
      </div>
      <p
        lang="zh-Hans"
        className="hanzi flex flex-wrap gap-x-1.5 text-3xl font-bold leading-relaxed sm:text-4xl"
      >
        {example.map((s, i) => (
          <span
            key={i}
            className={grammarRoles[s.role].ink}
            title={grammarRoles[s.role].label}
            aria-label={s.text + " — " + grammarRoles[s.role].label}
          >
            {s.text}
          </span>
        ))}
      </p>
      <p className="text-sm text-slate-600">{pinyin}</p>
      <p className="text-base text-slate-700">{meaning}</p>
    </article>
  );
}
