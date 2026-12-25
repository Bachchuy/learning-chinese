// Common Standard Mandarin syllables (not an exhaustive dictionary).
// Orthographic rules: Hanyu Pinyin Fang'an / GB/T 16159. No acoustic inference.
export type PinyinTone = 1 | 2 | 3 | 4 | 5;
const groups = [
  "a ai an ang ao e ei en eng er o ou",
  "ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu",
  "pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu",
  "ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu",
  "fa fan fang fei fen feng fo fou fu",
  "da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo",
  "ta tai tan tang tao te teng ti tian tiao tie ting tong tou tu tuan tui tun tuo",
  "na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nuo nü nüe",
  "la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lü lüe",
  "ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo",
  "ka kai kan kang kao ke ken keng kong kou ku kua kuai kuan kuang kui kun kuo",
  "ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo",
  "ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun",
  "qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun",
  "xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun",
  "zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo",
  "cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo",
  "sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo",
  "ran rang rao re ren reng ri rong rou ru ruan rui run ruo",
  "za zai zan zang zao ze zei zen zeng zi zong zou zu zuan zui zun zuo",
  "ca cai can cang cao ce cen ceng ci cong cou cu cuan cui cun cuo",
  "sa sai san sang sao se sen seng si song sou su suan sui sun suo",
  "ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun",
  "wa wai wan wang wei wen weng wo wu",
];
const inventory = new Set(groups.join(" ").split(" "));
const zero: Record<string, string> = {
  ya: "ia",
  yan: "ian",
  yang: "iang",
  yao: "iao",
  ye: "ie",
  yi: "i",
  yin: "in",
  ying: "ing",
  yo: "io",
  yong: "iong",
  you: "iou",
  yu: "ü",
  yuan: "üan",
  yue: "üe",
  yun: "ün",
  wa: "ua",
  wai: "uai",
  wan: "uan",
  wang: "uang",
  wei: "uei",
  wen: "uen",
  weng: "ueng",
  wo: "uo",
  wu: "u",
};
const marks: Record<string, PinyinTone> = { "\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4 };
export type ParsedPinyin = {
  spelling: string;
  initial: string;
  final: string;
  tone: PinyinTone | null;
  apicalI: boolean;
};
export function parsePinyinSyllable(input: string): ParsedPinyin | null {
  if (input.length > 32) return null;
  const text = input.trim().toLowerCase().replace(/u:/g, "ü").replace(/v/g, "ü").normalize("NFD");
  const number = text.match(/[0-5]$/)?.[0];
  const body = number ? text.slice(0, -1) : text;
  let plain = "",
    tone: PinyinTone | null = number ? (number === "0" ? 5 : (Number(number) as PinyinTone)) : null,
    markIndex = -1;
  for (const ch of body) {
    if (/^[a-z]$/.test(ch)) {
      plain += ch;
      continue;
    }
    if (ch === "\u0308" && plain.endsWith("u")) {
      plain = plain.slice(0, -1) + "ü";
      continue;
    }
    if (Object.hasOwn(marks, ch) && tone === null && /[aeiouü]$/.test(plain)) {
      tone = marks[ch];
      markIndex = plain.length - 1;
      continue;
    }
    return null;
  }
  if (!inventory.has(plain)) return null;
  const preferred = plain.includes("a")
    ? plain.indexOf("a")
    : plain.includes("e")
      ? plain.indexOf("e")
      : plain.includes("ou")
        ? plain.indexOf("o")
        : Math.max(...Array.from(plain, (c, i) => (/[aeiouü]/.test(c) ? i : -1)));
  if (markIndex >= 0 && markIndex !== preferred) return null;
  const initial = Object.hasOwn(zero, plain)
    ? ""
    : (plain.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])/)?.[0] ?? "");
  let final = Object.hasOwn(zero, plain) ? zero[plain] : plain.slice(initial.length);
  if (/^[jqx]$/.test(initial) && final.startsWith("u")) final = "ü" + final.slice(1);
  else if (initial)
    final = ({ iu: "iou", ui: "uei", un: "uen" } as Record<string, string>)[final] ?? final;
  return {
    spelling: plain,
    initial,
    final,
    tone,
    apicalI: final === "i" && /^(zh|ch|sh|r|z|c|s)$/.test(initial),
  };
}
export const commonSyllableCount = inventory.size;
