export type ContextAudio = {
  sentence: string;
  pinyin: string;
  meaning?: string;
  word: string;
  offset: number;
  src: string;
  sourceLabel?: string;
  characterContext?: boolean;
  partialContext?: boolean;
};
export function contextParts(
  c: Pick<ContextAudio, "sentence" | "word" | "offset">
): [string, string, string] | null {
  const { sentence, word, offset } = c;
  if (
    !word ||
    !Number.isInteger(offset) ||
    offset < 0 ||
    sentence.slice(offset, offset + word.length) !== word
  )
    return null;
  return [sentence.slice(0, offset), word, sentence.slice(offset + word.length)];
}
