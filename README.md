# 🇨🇳 nunepaho — Ứng Dụng Học Tiếng Trung & Ôn Tập FSRS

> **Ứng dụng học từ vựng tiếng Trung thực chiến cho người Việt**, tận dụng sức mạnh **Âm Hán-Việt** giúp nạp từ siêu tốc cùng thuật toán ghi nhớ lặp lại ngắt quãng thông minh **FSRS (Free Spaced Repetition Scheduler)**.
>
> 🌐 **Live Demo (Production):** [https://learning-chinese-bice.vercel.app](https://learning-chinese-bice.vercel.app)

---

## 🌟 Giới Thiệu Dự Án

**nunepaho** được xây dựng với mục tiêu giúp người học tiếp cận và làm chủ từ vựng tiếng Trung (HSK) một cách trực tiếp, bài bản và hiệu quả:
1. **Trực diện Chữ Hán & Phiên âm Pinyin:** Nhận diện mặt chữ, nhớ thanh điệu và phát âm chuẩn bản ngữ, kết hợp **Âm Hán-Việt** giúp người Việt ghi nhớ từ vựng dễ dàng và tự nhiên hơn nhiều.
2. **Khắc sâu vào trí nhớ dài hạn:** Ứng dụng thuật toán khoa học hiện đại **FSRS** để tối ưu hóa tần suất ôn tập.
3. **Thực hành đa giác quan:** Học qua Flashcard, luyện viết thứ tự nét bút, luyện nghe nhận diện thanh điệu và bài tập cấu trúc câu.
4. **Tra cứu tốc độ cao:** Phản hồi tức thì, hỗ trợ gõ Pinyin số chống kẹt phím.

---

## 🚀 Các Tính Năng Nổi Bật

### 1. 🔍 Tra Cứu Từ Điển Đa Chế Độ (Universal Dictionary)
- **Tốc độ vượt trội:** Phản hồi dưới 200ms với kỹ thuật Debounce thông minh.
- **Chấp mọi kiểu gõ:**
  - Chữ Hán giản thể: `你好`, `学生`
  - Pinyin có dấu / không dấu: `nǐ hǎo`, `nihao`, `ni hao`
  - Pinyin kèm số thanh điệu: `ni3 hao3` *(tuyệt chiêu chống kẹt phím khi dùng bộ gõ Unikey/EVKey)*
  - Nghĩa tiếng Việt & Âm Hán-Việt: `học sinh`, `thời gian`
- **Bộ lọc 2 chiều:** Dễ dàng chuyển đổi giữa `[Tất cả]`, `[🇨🇳 Trung ➔ Việt]` và `[🇻🇳 Việt ➔ Trung]`.
- **Giao diện Master-Detail:** Danh sách kết quả bên trái, chi tiết từ vựng khổ lớn bên phải kèm ví dụ ngữ cảnh thực tế.
- **Phát âm chuẩn bản ngữ:** Tích hợp Web Speech API (`zh-CN`), nghe phát âm trực tiếp chỉ bằng 1 cú click.

### 2. 🧠 Thuật Toán Ghi Nhớ Lặp Lại Ngắt Quãng (FSRS Engine)
- Thay thế thuật toán SM-2 cổ điển của thế kỷ trước bằng **FSRS (Free Spaced Repetition Scheduler)** thế hệ mới.
- Tự động tính toán chu kỳ lặp lại dựa trên độ bền trí nhớ (Stability) và độ khó của từng từ vựng (Difficulty).
- 4 nút đánh giá trực quan: **Lại (Again)**, **Khó (Hard)**, **Tốt (Good)**, **Dễ (Easy)**.

### 3. 🗂️ Quản Lý Bộ Thẻ Cá Nhân & Hệ Thống (Decks)
- Bộ thẻ hệ thống: Trọn bộ 150 từ vựng HSK 1 chuẩn quốc tế đã được chuẩn hóa sẵn.
- Tạo bộ thẻ cá nhân: Người học tự tạo các chủ đề yêu thích (Đi du lịch, Mua sắm, Đồ ăn...).
- Thêm từ nhanh: Tra từ điển và lưu thẳng vào bộ thẻ chỉ với 1 click.

### 4. 📚 Học Theo Giáo Trình (Hán Ngữ 6 Quyển / 76 Bài)
- Lộ trình **Hán Ngữ 6 quyển / 76 bài** (`src/core/curriculum/hanyu-data/`), hỗ trợ đồng bộ tiến độ `lesson_progress` theo tài khoản Supabase và lưu trữ cục bộ cho khách.
- Bài khóa, karaoke theo câu/đoạn, từ mới, ngữ pháp, bài tập tương tác, cùng **Studio luyện nói & luyện viết**.
- Nút **Lưu từ mới vào FSRS** cho phép xuất trực tiếp từ vựng từng bài sang bộ thẻ ôn tập FSRS.
- MP3 giáo trình cá nhân có thể chọn trực tiếp từ thiết bị mà không tải lên máy chủ; có bản thu mẫu được ghi công.

### 5. 🎨 Trải Nghiệm Người Dùng Tinh Tế (Focused Studio UI)
- **Chuẩn hóa chữ Hán:** Cỡ chữ Hán luôn từ 18px trở lên, chữ Flashcard 56px, hạn chế tối đa bết nét khi học.
- **Bảo toàn tiếng Việt:** Thiết lập `line-height >= 1.5` chống tuyệt đối lỗi cụt dấu mũ/móc/nặng (`ể`, `ự`).
- **Phím tắt tiện lợi:** Nhấn phím `/` ở bất kỳ đâu để nhảy nhanh vào ô tìm kiếm.

---

## 🛠️ Công Nghệ Sử Dụng (Tech Stack)

| Thành phần | Công nghệ | Chi tiết sử dụng |
|---|---|---|
| **Core Framework** | **Next.js 16 (App Router)** | React 19, Server Components, Turbopack |
| **Styling** | **Tailwind CSS v4** | Theme *Focused Studio*, tối ưu responsive Mobile & Desktop |
| **Database, Auth & ORM** | **Supabase (PostgreSQL + SSR Auth) + Drizzle ORM** | 7 bảng bật RLS (`users`, `words`, `decks`, `deck_cards`, `card_states`, `review_logs`, `lesson_progress`), thu hồi quyền Data API |
| **Algorithm** | **`ts-fsrs`** | Thuật toán Spaced Repetition mã nguồn mở hàng đầu |
| **Testing & Quality** | **Playwright + `tsx --test` + ESLint + Prettier** | 3 tầng kiểm thử: unit/contract (`tests/`), DB integration (`tests/database.integration.ts`), E2E Chromium (`e2e/`) |
| **Icons & Audio** | **Lucide React + Web Speech API / MP3** | Icon, giọng đọc hệ điều hành và bản thu được cấp phép |
| **Language** | **TypeScript 5** | Strict mode (`tsc --noEmit`) |

---

## 📂 Cấu Trúc Thư Mục Dự Án

```text
src/
├── proxy.ts                      # Next.js 16 proxy: refresh session Supabase SSR & guard dev preview
├── app/                          # Next.js App Router (routes & composition)
│   ├── page.tsx                  # Trang chủ Dashboard & Thống kê tiến độ
│   ├── layout.tsx                # AppShell + CurriculumProgressProvider
│   ├── account/page.tsx          # Đăng nhập / Đăng ký / Đăng xuất Supabase Auth
│   ├── auth/confirm/route.ts     # Xác thực email OTP/token
│   ├── dictionary/page.tsx       # Tra cứu từ điển & Khám phá từ vựng
│   ├── decks/                    # Danh sách & chi tiết bộ thẻ (/decks, /decks/[id])
│   ├── review/page.tsx           # Không gian lật thẻ ôn tập FSRS
│   ├── practice/                 # Trung tâm luyện tập & 3 mini-game (sentence, fill-blank, listening)
│   ├── learn/                    # Giáo trình Hán Ngữ 76 bài (/learn/hanyu/v/[volume]/[lesson]) & Studio
│   └── api/                      # dictionary/search, handwriting/recognize, local-textbook-audio
│
├── features/                     # Feature modules (hooks & UI theo luồng)
│   ├── decks/                    # Overview, detail, system/user deck components
│   ├── dictionary/               # Search hook, header, discover, master-detail
│   ├── review/                   # Session hook, flashcard controls, states
│   └── practice/                 # fill-blank/, listening/, sentence/
│
├── core/                         # Pure Functions & Domain Data (không DB, không React)
│   ├── fsrs.ts                   # Cấu hình & wrapper thuật toán FSRS
│   ├── review-queue.ts           # Hàng đợi ôn tập mỗi ngày
│   ├── review-session.ts         # State machine phiên ôn tập
│   ├── search-normalize.ts       # Chuẩn hóa Pinyin, chữ Hán, tiếng Việt
│   ├── dictionary/search.ts      # Bộ lọc & xếp hạng tra từ
│   ├── practice/                 # Logic thuần cho fill-blank, listening, sentence
│   ├── grammar/                  # Kho ngữ pháp HSK 1 & matcher
│   ├── streak.ts & study-day.ts  # Chuỗi ngày học theo múi giờ local
│   └── curriculum/               # Hợp đồng, sync, vocab-export & dữ liệu Hán Ngữ 76 bài (hanyu-data/)
│
├── server/                       # Backend, Auth & Database
│   ├── db/                       # schema.ts (7 bảng), index.ts, hsk1-data.ts, seed.ts, migrate.ts, health.ts
│   ├── auth/                     # session.ts, deck-access.ts, deck-predicates.ts
│   ├── services/review-write.ts  # Transaction ghi nhận review FSRS an toàn đồng thời
│   └── actions/                  # curriculum.ts, decks.ts, practice.ts, progress.ts, reviews.ts
│
└── components/                   # UI Components dùng chung & curriculum/ (AdaptiveLessonRenderer, HanyuRoadmap...)

e2e/                              # Playwright Chromium E2E specs (auth-hanyu-fsrs, dictionary, hanyu-lesson, practice, review, roadmap)
tests/                            # Unit/contract tests (*.test.ts), DB integration (database.integration.ts) & browser checks
curriculum-pipeline/              # Python pipeline trích xuất catalog PDF & inventory audio
```

---

## ⚡ Hướng Dẫn Cài Đặt & Chạy Môi Trường Local

### 1. Yêu cầu hệ thống
- **Node.js** phiên bản 20 trở lên.
- Trình quản lý gói: `npm` (khuyến nghị), `pnpm` hoặc `yarn`.
- Một tài khoản cơ sở dữ liệu **Supabase (PostgreSQL)** miễn phí.

### 2. Cài đặt các bước

```bash
# 1. Clone mã nguồn về máy
git clone https://github.com/Bachchuy/learning-chinese.git
cd learning-chinese

# 2. Cài đặt các dependencies
npm install

# 3. Tạo file cấu hình môi trường (.env.local)
# Cấu hình DATABASE_URL trỏ tới cơ sở dữ liệu PostgreSQL của bạn:
echo "DATABASE_URL=postgresql://postgres:[PASSWORD]@[HOST]:5432/postgres" > .env.local

# 4. Áp dụng migration (chỉ sau khi kiểm tra/backup DB hiện có)
npm run db:migrate

# 5. Nạp dữ liệu từ vựng HSK 1 ban đầu
npm run db:seed

# 6. Khởi động ứng dụng ở môi trường phát triển
npm run dev
```

Mở trình duyệt tại: **`http://localhost:3000`** để bắt đầu trải nghiệm!

---

## Kiểm tra chất lượng, Database & CI Workflow

Cần cấu hình `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` trong `.env.local` (xem `.env.example`) trước khi chạy:

```bash
# Kiểm tra kết nối DB, 7 bảng RLS & quyền Data API
npm run db:health

# Cổng kiểm tra chất lượng chuẩn
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build

# Kiểm thử E2E (Playwright Chromium trên 127.0.0.1:3107)
npm run test:e2e

# Kiểm thử DB integration cô lập (yêu cầu Supabase local Postgres cổng 55439)
TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55439/postgres npm run test:integration
```

## 🌿 Quy Trình Phát Triển & CI (Git Flow & Standards)

- **Nhánh phát triển & phát hành:** Công việc hiện tại triển khai trên `release/hanyu-76` và tích hợp về `main` thông qua Pull Request sau khi kiểm chứng đầy đủ.
- **GitHub Actions (`.github/workflows/ci.yml`):** Tự động chạy 3 job độc lập:
  - `quality`: `lint`, `format:check`, `typecheck`, `npm test`, `npm run build`.
  - `e2e`: Khởi động Supabase local cô lập (`db:migrate` + `db:seed`), build và chạy `npm run test:e2e` (Chromium).
  - `integration`: Khởi động Postgres local cô lập trên cổng `55439`, chạy `db:migrate`, `db:seed` và `npm run test:integration`.
- **Commit Message**: Tuân thủ chuẩn [Conventional Commits](https://www.conventionalcommits.org/):
  - `feat(...)`, `fix(...)`, `docs(...)`, `style(...)`, `refactor(...)`, `test(...)`, `ci(...)`, `chore(...)`.

---

## 👤 Tác Giả & Bản Quyền

- **Phát triển bởi:** [Bạch Chuy](https://github.com/Bachchuy)
- Mã nguồn: chưa có tệp LICENSE chính thức.
- Các bản thu phát âm có giấy phép riêng; xem [nguồn và ghi công](public/audio/hanyu/v1/l1-native-v2/credits.json). Không phân phối PDF hoặc MP3 giáo trình gốc.
