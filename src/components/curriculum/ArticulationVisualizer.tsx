"use client";
import { useState } from "react";
import { articulationGroups, type ArticulationId } from "@/core/curriculum/articulation";
const tongue = {
  dental: "M235 142 Q206 125 176 121 Q130 116 102 98 Q86 87 78 85 Q71 92 82 104 Q108 143 151 148 Z",
  retroflex:
    "M235 142 Q203 117 172 117 Q132 117 115 98 Q110 80 124 73 Q134 80 129 96 Q155 130 174 146 Z",
  palatal:
    "M235 142 Q199 113 164 87 Q136 69 118 83 Q96 100 83 117 Q73 125 79 130 Q118 143 155 148 Z",
  rounded:
    "M235 142 Q207 121 172 95 Q137 76 112 82 Q91 87 81 113 Q83 126 113 139 Q157 154 174 148 Z",
};
const point = {
  dental: [78, 85],
  retroflex: [124, 73],
  palatal: [134, 81],
  rounded: [130, 84],
} as const;
function MouthDiagram({ id, name }: { id: ArticulationId; name: string }) {
  const [x, y] = point[id];
  return (
    <svg
      viewBox="0 0 270 190"
      role="img"
      aria-label={"Sơ đồ giản lược: " + name}
      className="mx-auto w-full max-w-sm"
    >
      <path
        d="M235 165V44 Q182 24 131 36 Q100 43 88 57 L70 69 Q57 68 47 79 L36 94 Q45 101 57 99 L57 112 Q39 109 36 120 Q45 128 60 123 L72 153 Q100 176 235 165Z"
        fill="#F1F5F9"
        stroke="#64748B"
        strokeWidth="2"
      />
      <path
        d="M60 96 Q88 96 100 73 Q147 41 196 67 Q221 80 235 91 L235 145 Q155 158 72 124 Z"
        fill="white"
        stroke="#64748B"
        strokeWidth="2"
      />
      <path
        d="M64 86L77 86L77 102L64 102Z M65 111L78 111L78 123L65 123Z"
        fill="white"
        stroke="#64748B"
        strokeWidth="1.5"
      />
      <path
        d={tongue[id]}
        fill="#DBEAFE"
        stroke="#1D4ED8"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx={x} cy={y} r="5" fill="#1D4ED8" stroke="white" strokeWidth="2" />
      <path
        d={"M" + x + " " + y + " L" + x + " 22 H185"}
        fill="none"
        stroke="#1D4ED8"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      <text x="188" y="25" fontSize="11" fill="#1D4ED8">
        Vị trí lưỡi
      </text>
      <text x="123" y="57" fontSize="10" fill="#475569">
        Vòm cứng
      </text>
      <text x="8" y="78" fontSize="10" fill="#475569">
        Răng
      </text>
      <path d="M34 79L64 90" stroke="#64748B" />
      {id === "rounded" && (
        <>
          <ellipse cx="40" cy="109" rx="8" ry="15" fill="none" stroke="#1D4ED8" strokeWidth="2" />
          <text x="7" y="148" fontSize="10" fill="#1D4ED8">
            Môi tròn
          </text>
          <path d="M44 141L40 124" stroke="#1D4ED8" />
        </>
      )}
      <text x="161" y="157" fontSize="11" fill="#1D4ED8">
        Lưỡi
      </text>
    </svg>
  );
}
export function ArticulationVisualizer() {
  const [selected, setSelected] = useState<ArticulationId>("dental");
  const group = articulationGroups.find((g) => g.id === selected)!;
  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-4">
      <summary className="min-h-11 cursor-pointer py-2 font-semibold text-blue-800">
        Khẩu hình · vị trí lưỡi và bật hơi
      </summary>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          Phân biệt các nhóm âm dễ nhầm. Sơ đồ nhìn ngang được giản lược để học vị trí, không phải
          hình giải phẫu chính xác hay kết quả đo giọng bạn.
        </p>
        <div
          role="group"
          aria-label="Nhóm âm luyện khẩu hình"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {articulationGroups.map((g) => (
            <button
              key={g.id}
              aria-pressed={selected === g.id}
              onClick={() => setSelected(g.id)}
              className={
                "min-h-11 rounded-lg border px-2 font-semibold focus-visible:outline-2 " +
                (selected === g.id
                  ? "border-blue-700 bg-blue-50 text-blue-900"
                  : "border-slate-300 bg-white text-slate-700")
              }
            >
              {g.title}
            </button>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-2">
            <MouthDiagram id={group.id} name={group.name} />
          </div>
          <div className="space-y-3" aria-live="polite">
            <h3 className="font-semibold text-slate-900">{group.name}</h3>
            <p className="text-sm text-slate-700">{group.position}</p>
            <div className="flex flex-wrap gap-2">
              {group.examples.map((e) => (
                <span
                  key={e}
                  className="rounded-lg bg-blue-50 px-3 py-2 text-lg font-semibold text-blue-900"
                >
                  {e}
                </span>
              ))}
            </div>
            <dl className="space-y-2 text-sm">
              {group.sounds.map(([sound, description]) => (
                <div key={sound} className="grid grid-cols-[2.5rem_1fr] gap-2">
                  <dt className="font-semibold">{sound}</dt>
                  <dd>{description}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">
          <b>Thử ngay:</b> {group.tip}
        </p>
        <p className="text-xs text-slate-600">
          Tham khảo{" "}
          <a
            className="underline"
            href="https://www.polyu.edu.hk/bepth/introduction-to-phonetics/initials/initial-groups/?sc_lang=en"
            target="_blank"
            rel="noreferrer"
          >
            PolyU BEPTH
          </a>{" "}
          và{" "}
          <a
            className="underline"
            href="https://routledgetextbooks.com/textbooks/9781138101111/lesson1.php"
            target="_blank"
            rel="noreferrer"
          >
            Routledge
          </a>
          . Hình tự dựng; chưa được chuyên gia thẩm định.
        </p>
      </div>
    </details>
  );
}
