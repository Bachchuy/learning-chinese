export interface DeckItem {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  cardCount?: number;
  createdAt?: Date;
}

export interface DeckWordItem {
  id: number;
  hanzi: string;
  traditional?: string | null;
  pinyin: string;
  pinyinClean: string;
  hanviet: string;
  meaningVi: string;
  meaningEn?: string | null;
  partsOfSpeech?: string | null;
  hskLevel: number;
  exampleHanzi?: string | null;
  examplePinyin?: string | null;
  exampleVi?: string | null;
}
