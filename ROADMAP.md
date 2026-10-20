# 🚀 Chinese Tutor — Lộ Trình Phát Triển & Bản Đồ Tính Năng (Roadmap)

> **Dành cho Developer / Intern:** Tài liệu tóm tắt súc tích, lược bỏ các nội dung lý thuyết dài dòng để tra cứu nhanh tiến độ, định vị cạnh tranh và định hướng kỹ thuật.

---

## 🛠️ 1. Công nghệ Cốt lõi (Tech Stack)

- **Frontend:** Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS v4, Lucide Icons.
- **Backend & Database:** Next.js Server Actions, PostgreSQL (Supabase Singapore `ap-southeast-1`), Drizzle ORM.
- **Engine Học tập:** 
  - `ts-fsrs` (Thuật toán lặp lại ngắt quãng Free Spaced Repetition Scheduler v5).
  - `hanzi-writer` (Hoạt hình thứ tự nét bút SVG, chấm điểm luyện viết chữ Hán).
  - `Google Input Tools IME API` (Nhận diện chữ Hán viết tay thời gian thực).
  - `Web Speech API` (Phát âm chuẩn tiếng Trung zh-CN).

---

## 🏆 2. Các Tính năng ĐÃ HOÀN THÀNH (Done 100%)

### Giai đoạn 1: Nền tảng Học từ vựng & FSRS (MVP)
- [x] **Ôn tập Flashcard thông minh (`/review`):** Lật thẻ 2 mặt, thuật toán FSRS chấm 4 mức (Again, Hard, Good, Easy), giới hạn từ mới mỗi ngày, tự động phát âm.
- [x] **Từ điển tra cứu nhanh (`/dictionary`):** Tra cứu tức thì theo Hán tự, Pinyin (có dấu/không dấu), Nghĩa tiếng Việt, Hán-Việt; In-memory cache phản hồi < 10ms.
- [x] **Quản lý Bộ thẻ (`/decks`):** Lộ trình chuẩn HSK 1 (151 từ) + Tạo, xóa, quản lý bộ thẻ cá nhân.
- [x] **Lưu từ 1 chạm (`AddToDeckPopover`):** Menu popover thả xuống nhanh, tick xanh xác nhận.

### Giai đoạn 2: Tương tác & Luyện tập Thực chiến (Interactive Lab)
- [x] **Nét bút thuận & Tập viết (`HanziWriterView`):** 
  - Xem animation thứ tự nét, đếm tổng nét, chế độ xem từng nét (Step), làm bài Quiz viết nét.
  - Tích hợp dạng **Inline Tab** ngay trong Từ điển và nhúng trực tiếp trong mặt sau Flashcard (không dùng popup che màn hình).
- [x] **Tra cứu chữ Hán bằng vẽ tay (`HandwritingSearchDropdown`):** 
  - Bàn vẽ canvas ô Mễ đỏ nhạt, nét cọ mượt mà, hỗ trợ nút Undo và phím tắt `Alt + W`.
  - Nhận diện ký tự thời gian thực (200ms debounce), trả về 10 chữ Hán ứng viên.
- [x] **Trung tâm Luyện tập (`/practice`):** 
  - Mở rộng thanh điều hướng Navigation (`AppShell`).
  - Giao diện Dashboard tổng hợp các dạng bài tập tương tác HSK 1.
- [x] **Game Sắp xếp ghép câu (`/practice/sentence`):**
  - Tự động bóc tách 150 câu ví dụ HSK 1 thành các mảnh ghép từ vựng bằng `Intl.Segmenter`.
  - Kho từ xáo trộn Fisher-Yates, tương tác bấm gỡ, hỗ trợ phím tắt `Enter` và `Backspace`.
  - **Âm thanh:** 🔊 Bấm vào từ nào phát âm từ đó.
  - **Ngữ pháp:** 💡 Hộp phân tích cấu trúc ngữ pháp tự động (bo góc nhẹ, icon bóng đèn, font sans-serif tự nhiên).
- [x] **Trắc nghiệm Điền từ vào chỗ trống (`/practice/fill-blank`):**
  - Câu hỏi đục lỗ trực quan `_____`, tự động điền từ chọn vào câu để đọc thử.
  - 4 đáp án A, B, C, D (1 đúng + 3 từ gây nhiễu cùng cấp HSK).
  - **Chống spoil đáp án:** Ẩn nghĩa tiếng Việt và Pinyin trên thẻ phương án lúc làm bài; hỗ trợ phím tắt số `1, 2, 3, 4` và `Enter`.
- [x] **Hệ thống Tri thức Ngữ pháp lõi (`src/core/grammar/`):**
  - Module độc lập quản lý 15 cấu trúc ngữ pháp HSK 1 nền tảng (câu chữ 是, câu chữ 有, 吗, 呢, 在, 很, 太...了, S-V-O...).
  - Engine nhận diện thông minh theo Token ngữ cảnh (không dùng string includes thô thiển).

---

## 🔍 3. Nghiên cứu Đối thủ Cạnh tranh & Định vị Độc quyền (Competitor Matrix)

| Tiêu chí | Duolingo | HelloChinese | SuperChinese | Pleco | Migii HSK | Skritter | **nunepaho (Chúng ta)** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Âm Hán-Việt 4 tầng** | ❌ | ❌ | ❌ | ❌ | ⚠️ Sơ sài | ❌ | 🏆 **ĐỘC QUYỀN: Hán tự ➔ Pinyin ➔ Hán-Việt ➔ Nghĩa** |
| **Thuật toán Ghi nhớ** | Leitner ẩn | SRS riêng | AI SRS | Cơ bản | Cơ bản | SRS chữ | 🏆 **FSRS v5 (Tiên tiến nhất hiện nay)** |
| **Animation nét bút** | ❌ | ✅ | ✅ | ✅ (Có phí) | ❌ | ✅ | ✅ **Miễn phí tích hợp sẵn** |
| **Vẽ tay tra cứu AI** | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ✅ **Canvas vẽ tay nhận diện realtime** |
| **Ghép câu + Ngữ pháp**| ⚠️ Nhàm | ✅ | ✅ | ❌ | ✅ | ❌ | ✅ **Tự động nhận diện mẫu ngữ pháp** |
| **Rào cản chi phí** | Freemium | ~$70/năm | ~$80/năm | Mua add-on | Quảng cáo dày | ~$100/năm | 🏆 **100% Free & Không quảng cáo** |
| **Nền tảng** | App/Web | App-only | App-only | App-only | App-only | App/Web | 🏆 **Web-first: Mở là học, 0 cần cài đặt** |

---

## 🚀 4. Hạng mục TIẾP THEO CẦN LÀM (Next Up)

### Ưu tiên 1: Luyện tập Nghe & Nhận diện âm (`/practice/listening`)
- **Mục tiêu:** Rèn luyện đôi tai phân biệt 4 thanh điệu tiếng Trung.
- **Cơ chế:** Phát âm thanh một từ/câu HSK 1 qua loa (Web Speech API) mà không hiện chữ ➔ Người học nghe và chọn 1 trong 4 chữ Hán tương ứng.

### Ưu tiên 2: Hệ thống Gamification trên Header
- **Mục tiêu:** Tạo động lực duy trì thói quen học tập mỗi ngày (Habit Loop).
- **Giao diện:** 2 huy hiệu nhỏ gọn ở góc phải Header:
  - 🔥 **Chuỗi ngày học liên tục (Streak):** Ví dụ: `🔥 3 ngày`.
  - 🎯 **Mục tiêu hôm nay:** Ví dụ: `🎯 8/10 từ`.

### Ưu tiên 3: Giai đoạn 3 — Tài khoản Cloud & Mở rộng từ vựng
- **Supabase Auth Integration:** Đăng nhập Google / Email để đồng bộ lịch ôn tập FSRS xuyên suốt giữa Máy tính và Điện thoại.
- **Mở rộng kho từ vựng HSK 2:** Nạp thêm 150 từ vựng HSK 2 kèm câu ví dụ và mở rộng catalog ngữ pháp `hsk2.ts`.

---

## 🏛️ 5. Chiến lược Kiến trúc Ngữ pháp (Architecture Evolution)

Hệ thống ngữ pháp được thiết kế theo **Mô hình Chuyển tiếp 2 giai đoạn (Two-stage Evolution)**:

```
[Giai đoạn 2: Hiện tại]
Domain-Driven Catalog (src/core/grammar/)
├── types.ts (Interface: GrammarPoint, Formula, Explanation)
├── catalog/hsk1.ts (Bộ tri thức HSK 1 chuẩn hóa)
└── matcher.ts (Engine nhận diện theo Tokens)
  └─► Ưu điểm: Tốc độ 0ms, Type-Safe 100%, không cần migrate Database.

          │  (Sau này khi làm CMS cho Giảng viên / Admin)
          ▼
[Giai đoạn 4: Tương lai]
Database-Driven Architecture (PostgreSQL Schema)
├── Bảng `grammar_points` (id, code, hsk_level, title, formula, explanation)
└── Liên kết quan hệ với `words` hoặc `sentence_examples`
  └─► Ưu điểm: Giảng viên có thể vào web CMS tự sửa/thêm ngữ pháp không cần đụng đến code.
```

---

*Cập nhật lần cuối: Tháng 10/2026 bởi Team Chinese Tutor.*
