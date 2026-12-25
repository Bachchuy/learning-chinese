export type PreviewImage = {
  src: string;
  label: string;
  width: number;
  height: number;
  role: "question" | "context";
};
export type ItemPresentation = {
  role?: "context" | "oral";
  category?: string;
  target?: string | null;
  images?: PreviewImage[];
};
export type LessonPresentation = Record<string, ItemPresentation>;
export function presentationRole(meta?: ItemPresentation) {
  return meta?.role ?? "exercise";
}
export function collapseContext(meta?: ItemPresentation) {
  return (
    meta?.role === "context" &&
    !!meta.target &&
    meta.category !== "passage-context" &&
    meta.category !== "dialogue-context"
  );
}

// Keep source and grading fingerprint intact; shorten only printed writing lines in UI.
export function displayPrompt(text: string) {
  return text.replace(/_{5,}|＿{5,}/g, "____");
}
