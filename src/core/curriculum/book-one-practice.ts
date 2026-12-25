// Original practice based on the first three printed pages of each lesson.
// Selected vocabulary, not a complete transcription of the textbook.
type Word = readonly [string, string, string];
type Lesson = { lesson: number; title: string; focus: string; words: Word[]; lines: Word[] };
const data: [number, string, string, string, string][] = [
  [
    2,
    "汉语不太难",
    "Hỏi có/không bằng 吗; 很, 不太; thanh nhẹ và vận mẫu mũi.",
    "忙|máng|bận;吗|ma|trợ từ nghi vấn;很|hěn|rất;汉语|Hànyǔ|tiếng Hán;难|nán|khó;太|tài|quá;爸爸|bàba|bố;妈妈|māma|mẹ;他|tā|anh ấy;她|tā|cô ấy;男|nán|nam;哥哥|gēge|anh trai;弟弟|dìdi|em trai;妹妹|mèimei|em gái",
    "你妈妈忙吗？|Nǐ māma máng ma?|Mẹ bạn bận không?;她不太忙。|Tā bú tài máng.|Bà ấy không bận lắm.",
  ],
  [
    3,
    "明天见",
    "Câu hỏi 吗, phủ định 不, động từ 去; j/q/x.",
    "学|xué|học;英语|Yīngyǔ|tiếng Anh;对|duì|đúng;明天|míngtiān|ngày mai;见|jiàn|gặp;去|qù|đi;邮局|yóujú|bưu điện;寄|jì|gửi;信|xìn|thư;银行|yínháng|ngân hàng;取|qǔ|rút, lấy;钱|qián|tiền;六|liù|sáu;七|qī|bảy;九|jiǔ|chín",
    "明天你去邮局吗？|Míngtiān nǐ qù yóujú ma?|Mai bạn đi bưu điện không?;我去银行。明天见！|Wǒ qù yínháng. Míngtiān jiàn!|Tôi đi ngân hàng. Mai gặp nhé!",
  ],
  [
    4,
    "你去哪儿",
    "Hỏi địa điểm 哪儿, ngày trong tuần, câu hỏi chính phản.",
    "今天|jīntiān|hôm nay;星期|xīngqī|tuần;几|jǐ|mấy;二|èr|hai;三|sān|ba;四|sì|bốn;哪儿|nǎr|ở đâu;那儿|nàr|ở đó;我|wǒ|tôi;回|huí|trở về;学校|xuéxiào|trường học;再见|zàijiàn|tạm biệt;对不起|duìbuqǐ|xin lỗi;没关系|méi guānxi|không sao",
    "今天你去哪儿？|Jīntiān nǐ qù nǎr?|Hôm nay bạn đi đâu?;我回学校。|Wǒ huí xuéxiào.|Tôi về trường.",
  ],
  [
    5,
    "这是王老师",
    "Giới thiệu bằng 是; lời mời và đáp lễ.",
    "这|zhè|đây;是|shì|là;老师|lǎoshī|giáo viên;您|nín|ngài;请|qǐng|mời;进|jìn|vào;坐|zuò|ngồi;喝|hē|uống;茶|chá|trà;谢谢|xièxie|cảm ơn;不客气|bú kèqi|không có gì;工作|gōngzuò|làm việc;身体|shēntǐ|sức khỏe;十|shí|mười;日|rì|ngày",
    "这是我老师。|Zhè shì wǒ lǎoshī.|Đây là giáo viên của tôi.;老师，您好！|Lǎoshī, nín hǎo!|Em chào thầy/cô!",
  ],
  [
    6,
    "我学习汉语",
    "Hỏi tên, quốc tịch, học gì; sở hữu 的.",
    "请问|qǐngwèn|xin hỏi;贵姓|guìxìng|quý danh;姓|xìng|họ;叫|jiào|gọi là;名字|míngzi|tên;哪|nǎ|nào;国|guó|nước;学习|xuéxí|học tập;什么|shénme|gì;书|shū|sách;杂志|zázhì|tạp chí;谁|shéi|ai",
    "你叫什么名字？|Nǐ jiào shénme míngzi?|Bạn tên gì?;我叫小林。我学习汉语。|Wǒ jiào Xiǎolín. Wǒ xuéxí Hànyǔ.|Tôi tên Tiểu Lâm. Tôi học tiếng Hán.",
  ],
  [
    7,
    "你吃什么",
    "Hỏi món ăn, số lượng; biến điệu 一.",
    "中午|zhōngwǔ|buổi trưa;吃|chī|ăn;饭|fàn|cơm;食堂|shítáng|nhà ăn;馒头|mántou|bánh bao chay;米饭|mǐfàn|cơm;要|yào|muốn;个|gè|cái;碗|wǎn|bát;鸡蛋|jīdàn|trứng;汤|tāng|canh;饺子|jiǎozi|sủi cảo;包子|bāozi|bánh bao;面条|miàntiáo|mì sợi",
    "中午你吃什么？|Zhōngwǔ nǐ chī shénme?|Trưa bạn ăn gì?;我要一碗面条。|Wǒ yào yì wǎn miàntiáo.|Tôi muốn một bát mì.",
  ],
  [
    8,
    "苹果一斤多少钱",
    "Hỏi giá; lượng từ 斤, 块, 两.",
    "买|mǎi|mua;水果|shuǐguǒ|hoa quả;苹果|píngguǒ|táo;斤|jīn|cân Trung Quốc (500 g);贵|guì|đắt;多少|duōshao|bao nhiêu;块|kuài|đồng (khẩu ngữ);橘子|júzi|quýt;卖|mài|bán;两|liǎng|hai (trước lượng từ);一共|yígòng|tổng cộng;给|gěi|cho;找|zhǎo|trả tiền thừa",
    "橘子一斤多少钱？|Júzi yì jīn duōshao qián?|Một cân quýt bao nhiêu tiền?;四块。|Sì kuài.|Bốn đồng.",
  ],
  [
    9,
    "我换人民币",
    "Đổi tiền, số lượng lớn, lời nói lịch sự.",
    "下午|xiàwǔ|buổi chiều;图书馆|túshūguǎn|thư viện;换|huàn|đổi;小姐|xiǎojie|cô;营业员|yíngyèyuán|nhân viên giao dịch;人民币|rénmínbì|nhân dân tệ;百|bǎi|trăm;千|qiān|nghìn;万|wàn|vạn;美元|měiyuán|đô la Mỹ;等|děng|đợi;一会儿|yíhuìr|một lát;先生|xiānsheng|ông, ngài;数|shǔ|đếm",
    "您要换什么钱？|Nín yào huàn shénme qián?|Ông muốn đổi tiền gì?;我要换人民币。|Wǒ yào huàn rénmínbì.|Tôi muốn đổi nhân dân tệ.",
  ],
  [
    10,
    "他住哪儿",
    "Hỏi nơi ở, số phòng, số điện thoại; 在 và 呢.",
    "办公室|bàngōngshì|văn phòng;职员|zhíyuán|nhân viên;找|zhǎo|tìm;在|zài|ở;家|jiā|nhà;呢|ne|trợ từ ngữ khí;住|zhù|cư trú;楼|lóu|tầng, tòa nhà;门|mén|cửa;房间|fángjiān|phòng;号|hào|số;知道|zhīdào|biết;电话|diànhuà|điện thoại;号码|hàomǎ|số;零|líng|số không;手机|shǒujī|điện thoại di động",
    "你知道他的电话号码吗？|Nǐ zhīdào tā de diànhuà hàomǎ ma?|Bạn biết số điện thoại anh ấy không?;不知道，他在家呢。|Bù zhīdào, tā zài jiā ne.|Không biết, anh ấy đang ở nhà.",
  ],
  [
    11,
    "我们都是留学生",
    "Đại từ số nhiều, 都, 也 và giới thiệu người.",
    "秘书|mìshū|thư ký;先|xiān|trước tiên;介绍|jièshào|giới thiệu;一下儿|yíxiàr|một chút;位|wèi|vị (lượng từ);教授|jiàoshòu|giáo sư;校长|xiàozhǎng|hiệu trưởng;欢迎|huānyíng|hoan nghênh;留学生|liúxuéshēng|du học sinh;也|yě|cũng;我们|wǒmen|chúng tôi;都|dōu|đều;俩|liǎ|hai người;学生|xuésheng|học sinh;没什么|méi shénme|không có gì",
    "你们都是学生吗？|Nǐmen dōu shì xuésheng ma?|Các bạn đều là học sinh à?;是，我们都是留学生。|Shì, wǒmen dōu shì liúxuéshēng.|Vâng, chúng tôi đều là du học sinh.",
  ],
  [
    12,
    "你在哪儿学习",
    "Hỏi nơi học, 怎么样, 觉得, 但是.",
    "语言|yǔyán|ngôn ngữ;大学|dàxué|đại học;怎么样|zěnmeyàng|như thế nào;觉得|juéde|cảm thấy;语法|yǔfǎ|ngữ pháp;听|tīng|nghe;和|hé|và;说|shuō|nói;比较|bǐjiào|tương đối;容易|róngyì|dễ;读|dú|đọc;写|xiě|viết;但是|dànshì|nhưng;新|xīn|mới;同学|tóngxué|bạn học;班|bān|lớp",
    "你觉得汉语怎么样？|Nǐ juéde Hànyǔ zěnmeyàng?|Bạn thấy tiếng Hán thế nào?;听比较容易，但是写很难。|Tīng bǐjiào róngyì, dànshì xiě hěn nán.|Nghe khá dễ nhưng viết khó.",
  ],
  [
    13,
    "这是不是中药",
    "Câu hỏi 是不是, 有/没有; màu sắc, lượng từ.",
    "没有|méiyǒu|không có;箱子|xiāngzi|vali, hòm;有|yǒu|có;这儿|zhèr|ở đây;重|zhòng|nặng;黑|hēi|đen;红|hóng|đỏ;轻|qīng|nhẹ;旧|jiù|cũ;药|yào|thuốc;中药|zhōngyào|thuốc Đông y;茶叶|cháyè|lá trà;里|lǐ|bên trong;衣服|yīfu|quần áo;雨伞|yǔsǎn|ô, dù;本|běn|quyển",
    "你的箱子重不重？|Nǐ de xiāngzi zhòng bu zhòng?|Vali bạn có nặng không?;不太重，里面有两本书。|Bú tài zhòng, lǐmiàn yǒu liǎng běn shū.|Không nặng lắm, bên trong có hai quyển sách.",
  ],
  [
    14,
    "你的车是新的还是旧的",
    "Câu hỏi lựa chọn 还是; thuộc tính với 的.",
    "经理|jīnglǐ|giám đốc;好久|hǎojiǔ|lâu rồi;最近|zuìjìn|gần đây;刚|gāng|vừa mới;开学|kāixué|khai giảng;有点儿|yǒudiǎnr|hơi;还是|háishi|hay là;咖啡|kāfēi|cà phê;杯|bēi|cốc;车|chē|xe;自行车|zìxíngchē|xe đạp;汽车|qìchē|ô tô;颜色|yánsè|màu sắc;蓝|lán|xanh lam",
    "你喝茶还是咖啡？|Nǐ hē chá háishi kāfēi?|Bạn uống trà hay cà phê?;我喝咖啡，谢谢。|Wǒ hē kāfēi, xièxie.|Tôi uống cà phê, cảm ơn.",
  ],
  [
    15,
    "你们公司有多少职员",
    "Hỏi số người, nghề nghiệp; lượng từ 家 và 口.",
    "全|quán|toàn bộ;照片|zhàopiàn|ảnh;看|kàn|nhìn, xem;姐姐|jiějie|chị gái;只|zhǐ|chỉ;做|zuò|làm;大夫|dàifu|bác sĩ;医院|yīyuàn|bệnh viện;公司|gōngsī|công ty;商店|shāngdiàn|cửa hàng;律师|lǜshī|luật sư;外贸|wàimào|ngoại thương;小|xiǎo|nhỏ",
    "你家有几口人？|Nǐ jiā yǒu jǐ kǒu rén?|Nhà bạn có mấy người?;我家有三口人。妈妈在医院工作。|Wǒ jiā yǒu sān kǒu rén. Māma zài yīyuàn gōngzuò.|Nhà tôi có ba người. Mẹ tôi làm việc ở bệnh viện.",
  ],
];
const parse = (s: string): Word[] =>
  s.split(";").map((row) => {
    const a = row.split("|");
    if (a.length !== 3) throw Error("Invalid practice row");
    return [a[0], a[1], a[2]];
  });
export const bookOnePractice: Lesson[] = data.map(([lesson, title, focus, words, lines]) => ({
  lesson,
  title,
  focus,
  words: parse(words),
  lines: parse(lines),
}));
export const findPractice = (n: number) => bookOnePractice.find((p) => p.lesson === n);
