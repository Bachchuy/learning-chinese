// Teaching targets, not inferred articulator positions or diagnosis.
// Sources: PolyU BEPTH initial groups; Routledge Modern Mandarin Chinese, lesson 1.
export const articulationGroups = [
  {
    id: "dental",
    title: "z · c · s",
    name: "Đầu lưỡi gần răng",
    position: "Đưa đầu hoặc phiến lưỡi gần mặt sau răng cửa trên.",
    examples: ["zā", "cā", "sā"],
    sounds: [
      ["z", "Tắc-xát, không bật hơi mạnh"],
      ["c", "Tắc-xát, bật hơi"],
      ["s", "Xát, hơi đi qua khe hẹp"],
    ],
    tip: "So sánh z và c bằng mảnh giấy mỏng trước miệng; c thường làm giấy chuyển động mạnh hơn.",
  },
  {
    id: "retroflex",
    title: "zh · ch · sh",
    name: "Đầu lưỡi nâng ra sau",
    position: "Nâng đầu lưỡi về phía sau lợi trên; không cần cuộn lưỡi quá mức.",
    examples: ["zhā", "chā", "shā"],
    sounds: [
      ["zh", "Tắc-xát, không bật hơi mạnh"],
      ["ch", "Tắc-xát, bật hơi"],
      ["sh", "Xát, hơi đi qua khe hẹp"],
    ],
    tip: "So sánh zā và zhā; thay đổi vị trí đầu lưỡi, không cố gồng hàm.",
  },
  {
    id: "palatal",
    title: "j · q · x",
    name: "Mặt trước lưỡi nâng",
    position: "Đầu lưỡi gần mặt sau răng dưới, mặt trước lưỡi nâng về vòm cứng phía trước.",
    examples: ["jī", "qī", "xī"],
    sounds: [
      ["j", "Tắc-xát, không bật hơi mạnh"],
      ["q", "Tắc-xát, bật hơi"],
      ["x", "Xát, hơi đi qua khe hẹp"],
    ],
    tip: "Giữ đầu lưỡi thấp khi chuyển từ j sang q; thay đổi độ bật hơi.",
  },
  {
    id: "rounded",
    title: "ü",
    name: "Lưỡi trước, môi tròn",
    position: "Giữ lưỡi cao và ở phía trước như i, sau đó tròn môi.",
    examples: ["yǔ", "lǜ", "xué"],
    sounds: [
      ["i", "Lưỡi cao trước, môi không tròn"],
      ["ü", "Lưỡi cao trước, môi tròn"],
      ["u", "Lưỡi cao sau, môi tròn"],
    ],
    tip: "Đọc i kéo dài rồi tròn môi mà không kéo lưỡi ra sau. Sau j/q/x và trong yu, ü được viết bằng u.",
  },
] as const;
export type ArticulationId = (typeof articulationGroups)[number]["id"];
export function articulationFor(initial: string, final: string): ArticulationId[] {
  const ids: ArticulationId[] = [];
  if (["z", "c", "s"].includes(initial)) ids.push("dental");
  if (["zh", "ch", "sh"].includes(initial)) ids.push("retroflex");
  if (["j", "q", "x"].includes(initial)) ids.push("palatal");
  if (final.startsWith("ü")) ids.push("rounded");
  return ids;
}
