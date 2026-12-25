"use client";
import { useState } from "react";
import { parsePinyinSyllable, commonSyllableCount } from "@/core/curriculum/pinyin-syllable";
import { articulationFor, articulationGroups } from "@/core/curriculum/articulation";
export function PinyinInspector() {
  const [value, setValue] = useState(""),
    [result, setResult] = useState("");
  const parsed = parsePinyinSyllable(result);
  return (
    <details className="rounded-xl border border-slate-200 bg-white p-4">
      <summary className="min-h-11 cursor-pointer font-semibold text-blue-800">
        Tra cấu tạo âm tiết Pinyin
      </summary>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setResult(value.trim());
        }}
      >
        <p className="text-sm text-slate-600">
          Nhập một âm tiết, ví dụ nǐ, shui3, lü4 hoặc xue2. Hỗ trợ {commonSyllableCount} cách viết
          phổ biến; không tự đoán cách đọc chữ Hán.
        </p>
        <label className="block text-sm font-medium" htmlFor="pinyin-inspect">
          Pinyin
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id="pinyin-inspect"
            maxLength={32}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setResult("");
            }}
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-400 px-3"
            placeholder="nǐ"
          />
          <button
            disabled={!value.trim()}
            className="min-h-11 rounded-lg bg-blue-700 px-4 font-semibold text-white disabled:opacity-50"
          >
            Phân tích Pinyin
          </button>
        </div>
        {result && (
          <div role="status" className="space-y-2 rounded-lg bg-slate-50 p-3 text-sm">
            {parsed ? (
              <>
                <p className="text-xl font-bold">{result}</p>
                <p>
                  Thanh mẫu: <b>{parsed.initial || "Không có"}</b> · Vận mẫu: <b>{parsed.final}</b>
                </p>
                <p>
                  {parsed.tone === null
                    ? "Chưa chỉ định thanh; có thể là thanh nhẹ trong ngữ cảnh."
                    : parsed.tone === 5
                      ? "Thanh nhẹ (5/0)."
                      : "Thanh " + parsed.tone}
                </p>
                {parsed.apicalI && <p>i ở đây không đọc giống i trong nǐ.</p>}
                {articulationFor(parsed.initial, parsed.final).map((id) => {
                  const g = articulationGroups.find((g) => g.id === id)!;
                  return (
                    <p key={id} className="rounded-lg border border-slate-200 bg-white p-2">
                      <b>{g.title}:</b> {g.position}
                    </p>
                  );
                })}
                <p className="text-slate-600">
                  Cấu tạo theo chính tả Pinyin, không phải kết quả phân tích giọng nói.
                </p>
              </>
            ) : (
              <p>
                Chưa nhận diện được âm tiết. Kiểm tra cách viết, dấu thanh hoặc nhập từng âm tiết
                riêng.
              </p>
            )}
          </div>
        )}
      </form>
    </details>
  );
}
