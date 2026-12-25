import { useState } from "react";
import { useLessonField } from "../CurriculumProgress";
import { lessonTwoButtonClass } from "./lesson-two-quiz";

export function OpenAnswer({
  prompt,
  examples,
  context,
}: {
  prompt: string;
  examples: string[];
  context?: string;
}) {
  const [value, setValue] = useLessonField("hanyu/v1/l2", "open:" + prompt, "");
  const [show, setShow] = useState(false);

  return (
    <div className="space-y-2 rounded-lg border border-slate-200 p-3">
      <p className="font-medium">{prompt}</p>
      {context && <p className="text-sm text-slate-600">{context}</p>}
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="min-h-11 w-full rounded-md border border-slate-400 px-3"
        placeholder="Nhập Pinyin hoặc chữ Hán"
        aria-label={prompt}
      />
      <button className={lessonTwoButtonClass} onClick={() => setShow((v) => !v)}>
        {show ? "Ẩn gợi ý" : "Xem câu trả lời mẫu"}
      </button>
      {show && (
        <p className="text-sm text-blue-800">
          {examples.join(" / ")} · Tham khảo; có thể có cách trả lời khác.
        </p>
      )}
    </div>
  );
}
