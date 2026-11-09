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

### Giai đoạn 2: Tương tác & Luyện tập Thực chiến (Interactive Lab - 4/4 Phân hệ Hoàn tất)
- [x] **Hệ thống Gamification Duy trì Thói quen (Streak & Daily Goal):**
  - **🔥 Chuỗi ngày học liên tục (Streak):** Thuật toán pure logic (`src/core/streak.ts`) tính ngày học chuẩn theo múi giờ local, nhận diện trạng thái Active hôm nay và cảnh báo nguy cơ đứt chuỗi.
  - **🎯 Mục tiêu nạp từ mới hôm nay (Daily Goal):** Huy hiệu tương tác trên Header (`HeaderGamificationBadges.tsx`), tích hợp mở nhanh popup chọn hạn mức học (`DailyTargetModal`), đổi màu xanh Emerald và tick mừng khi hoàn thành.
  - **Thống kê Dashboard:** Thẻ đo lường Streak ngay trên lưới chỉ số Trang chủ (`/`).
- [x] **Nét bút thuận & Tập viết (`HanziWriterView`):** 
  - Xem animation thứ tự nét, đếm tổng nét, chế độ xem từng nét (Step), làm bài Quiz viết nét.
  - Tích hợp dạng **Inline Tab** ngay trong Từ điển và nhúng trực tiếp trong mặt sau Flashcard.
- [x] **Tra cứu chữ Hán bằng vẽ tay (`HandwritingSearchDropdown`):** 
  - Bàn vẽ canvas ô Mễ đỏ nhạt, nét cọ mượt mà, hỗ trợ nút Undo và phím tắt `Alt + W`.
  - Nhận diện ký tự thời gian thực (200ms debounce), trả về 10 chữ Hán ứng viên.
- [x] **Trung tâm Luyện tập (`/practice`):** 
  - Mở rộng thanh điều hướng Navigation (`AppShell`), Dashboard tổng hợp 4 phân hệ luyện tập chuẩn HSK 1.
- [x] **Game Sắp xếp ghép câu (`/practice/sentence`):**
  - Bóc tách câu ví dụ thành token bằng `Intl.Segmenter`, xáo trộn Fisher-Yates, phím tắt `Enter` / `Backspace`.
  - **Âm thanh:** 🔊 Bấm vào từ nào phát âm từ đó.
  - **Ngữ pháp:** 💡 Hộp phân tích cấu trúc ngữ pháp tự động (bo góc nhẹ, icon bóng đèn, font sans-serif tự nhiên).
- [x] **Trắc nghiệm Điền từ vào chỗ trống (`/practice/fill-blank`):**
  - Câu hỏi đục lỗ `_____`, 4 đáp án A, B, C, D (1 đúng + 3 nhiễu cùng cấp HSK).
  - **Chống spoil:** Ẩn nghĩa tiếng Việt và Pinyin trên thẻ lúc làm bài, phím tắt `1, 2, 3, 4` và `Enter`.
- [x] **Luyện tập Nghe & Nhận diện âm (`/practice/listening`):**
  - Nút loa tròn lớn trung tâm, hỗ trợ nghe lại vô hạn (phím tắt `Space` / `R`), chỉnh tốc độ đọc `0.75x` / `1.0x`.
  - 4 phương án Hán tự độc lập (ẩn nghĩa & pinyin lúc nghe), bung giải thích ngữ cảnh và câu ví dụ khi trả lời.
- [x] **Hệ thống Tri thức Ngữ pháp lõi (`src/core/grammar/`):**
  - Module độc lập quản lý 15 cấu trúc ngữ pháp HSK 1 nền tảng, engine nhận diện thông minh theo Token.

---

## 🔍 3. Nghiên cứu Đối thủ Cạnh tranh & Định vị Độc quyền (Competitor Matrix)

| Tiêu chí | Duolingo | HelloChinese | SuperChinese | Pleco | Migii HSK | Skritter | **nunepaho (Chúng ta)** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Thẻ từ vựng toàn diện** | ❌ | ❌ | ❌ | ❌ | ⚠️ Sơ sài | ❌ | 🏆 **Chữ Hán ➔ Pinyin ➔ Nghĩa + Ví dụ ngữ cảnh** |
| **Thuật toán Ghi nhớ** | Leitner ẩn | SRS riêng | AI SRS | Cơ bản | Cơ bản | SRS chữ | 🏆 **FSRS v5 (Tiên tiến nhất hiện nay)** |
| **Animation nét bút** | ❌ | ✅ | ✅ | ✅ (Có phí) | ❌ | ✅ | ✅ **Miễn phí tích hợp sẵn** |
| **Vẽ tay tra cứu AI** | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ✅ **Canvas vẽ tay nhận diện realtime** |
| **Ghép câu + Ngữ pháp**| ⚠️ Nhàm | ✅ | ✅ | ❌ | ✅ | ❌ | ✅ **Tự động nhận diện mẫu ngữ pháp** |
| **Luyện nghe phân âm**| ⚠️ Cơ bản | ✅ | ✅ | ❌ | ✅ | ❌ | ✅ **Tốc độ 0.75x/1.0x + Phản xạ thanh điệu** |
| **Rào cản chi phí** | Freemium | ~$70/năm | ~$80/năm | Mua add-on | Quảng cáo dày | ~$100/năm | 🏆 **100% Free & Không quảng cáo** |
| **Nền tảng** | App/Web | App-only | App-only | App-only | App-only | App/Web | 🏆 **Web-first: Mở là học, 0 cần cài đặt** |

---

## 🚀 4. Hạng mục TIẾP THEO CẦN LÀM (Next Up)

### Ưu tiên 1: Giai đoạn 3 — Tài khoản Cloud & Mở rộng từ vựng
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
