# 🗺️ HSK 1 Tutor — Bản Đồ Kiến Trúc & Sổ Tay Vận Hành Dự Án (Project Architecture & File Map)

> **Dành cho:** Người điều hành dự án, Kỹ sư bảo trì, Lập trình viên mới onboard.  
> **Mục đích:** Cung cấp bức tranh toàn cảnh về kiến trúc hệ thống, danh mục tác dụng của từng file/thư mục, và quy trình chuẩn mỗi khi tạo mới hoặc bảo trì mã nguồn.

---

## 📌 MỤC LỤC
1. [Nguyên Tắc Thiết Kế & Kiến Trúc 4 Tầng](#1-nguyên-tắc-thiết-kế--kiến-trúc-4-tầng)
2. [Quy Trình & Checklist Khi Thêm / Chỉnh Sửa File Mới](#2-quy-trình--checklist-khi-thêm--chỉnh-sửa-file-mới)
3. [Từ Điển Chi Tiết Toàn Bộ File & Thư Mục](#3-từ-điển-chi-tiết-toàn-bộ-file--thư-mục)
   - [3.1. Cấu hình hệ thống & Môi trường](#31-cấu-hình-hệ-thống--môi-trường-root-configs)
   - [3.2. Tài liệu & Migrations](#32-tài-liệu--migrations-document--drizzle)
   - [3.3. Tài nguyên tĩnh](#33-tài-nguyên-tĩnh-public)
   - [3.4. Tầng Database (`src/server/db/`)](#34-tầng-database-srcserverdb)
   - [3.5. Tầng Thuật toán thuần (`src/core/`)](#35-tầng-thuật-toán-thuần-srccore)
   - [3.6. Tầng Tác vụ Server (`src/server/actions/`)](#36-tầng-tác-vụ-server-srcserveractions)
   - [3.7. Tầng Supabase & Middleware (`src/lib/` & `src/middleware.ts`)](#37-tầng-supabase--middleware-srclib--srcmiddlewarets)
   - [3.8. Tầng API Route Handlers (`src/app/api/`)](#38-tầng-api-route-handlers-srcappapi)
   - [3.9. Tầng Giao diện & Điều hướng (`src/app/`)](#39-tầng-giao-diện--điều-hướng-srcapp)
   - [3.10. Tầng Linh kiện UI dùng chung (`src/components/`)](#310-tầng-linh-kiện-ui-dùng-chung-srccomponents)
4. [Sơ Đồ Luồng Dữ Liệu (Data Flows)](#4-sơ-đồ-luồng-dữ-liệu-data-flows)
5. [Nhật Ký Cập Nhật (Maintainer Changelog)](#5-nhật-ký-cập-nhật-maintainer-changelog)

---

## 🏛️ 1. Nguyên Tắc Thiết Kế & Kiến Trúc 4 Tầng

Dự án áp dụng nguyên lý **Clean Architecture (Tách biệt trách nhiệm - Separation of Concerns)** để giữ cho code luôn dễ đọc, dễ test và tránh phụ thuộc chéo:

```mermaid
flowchart TD
    subgraph UI ["Tầng 4: Giao Diện (Presentation Layer)"]
        App["Next.js App Router (src/app/)"]
        Components["Shared Components (src/components/)"]
    end

    subgraph ServerLayer ["Tầng 3: Tác Vụ Server & API (Application/Server Layer)"]
        Actions["Server Actions (src/server/actions/)"]
        APIs["Route Handlers (src/app/api/)"]
    end

    subgraph Core ["Tầng 2: Nghiệp Vụ Thuần Túy (Domain Core Layer)"]
        FSRS["FSRS Scheduler (fsrs.ts, review-queue.ts)"]
        Normalize["Search Normalizer (search-normalize.ts)"]
        Streak["Streak Calculator (streak.ts)"]
        Grammar["Grammar Catalog & Matcher (grammar/)"]
    end

    subgraph DataLayer ["Tầng 1: Dữ Liệu & Hạ Tầng (Infrastructure Layer)"]
        Schema["Drizzle Schema (src/server/db/schema.ts)"]
        Client["PostgreSQL DB Client (src/server/db/index.ts)"]
        Supabase["Supabase SDK (src/lib/supabase/)"]
    end

    UI --> ServerLayer
    UI --> Core
    ServerLayer --> Core
    ServerLayer --> DataLayer
```

### Quy tắc "bất di bất dịch" của 4 tầng:
1. **Tầng 1 (Database):** Chỉ chứa định nghĩa bảng (Schema) và kết nối DB. Tuyệt đối không viết logic tính điểm hay validate nghiệp vụ tại đây.
2. **Tầng 2 (Core):** Toàn bộ là **Hàm thuần (Pure Functions)**: Input $\rightarrow$ Output. **Không được `import` database, không dùng hook React, không dùng thư viện của Next.js**. Mục đích: Dễ dàng viết Unit Test độc lập.
3. **Tầng 3 (Server Actions & API):** Cầu nối nhận yêu cầu từ giao diện, gọi hàm tính toán ở Tầng 2, rồi lưu kết quả xuống Tầng 1. Chạy an toàn 100% trên Server.
4. **Tầng 4 (UI):** Chỉ chịu trách nhiệm hiển thị và nhận sự kiện từ người dùng (click, gõ phím). Không viết truy vấn SQL trực tiếp trong file UI.

---

## 📋 2. Quy Trình & Checklist Khi Thêm / Chỉnh Sửa File Mới

Mỗi khi bạn muốn thêm một tính năng hoặc tạo file mới, hãy làm theo đúng 4 bước sau và **cập nhật lại tài liệu này**:

### ✅ Checklist thêm file mới:
- [ ] **Bước 1 — Định vị tầng kiến trúc:** Xác định file bạn sắp tạo thuộc tầng nào:
  - Cần thêm bảng hoặc cột mới $\rightarrow$ Vào `src/server/db/schema.ts`.
  - Cần viết thuật toán tính toán/xử lý chuỗi $\rightarrow$ Vào `src/core/`.
  - Cần thêm hàm đọc/ghi DB cho giao diện $\rightarrow$ Tạo file trong `src/server/actions/`.
  - Cần thêm màn hình mới $\rightarrow$ Tạo thư mục trong `src/app/` kèm file `page.tsx`.
  - Cần thêm component giao diện tái sử dụng $\rightarrow$ Tạo file trong `src/components/`.
- [ ] **Bước 2 — Đặt tên file chuẩn quy ước:**
  - Component React: Viết hoa chữ cái đầu (`PascalCase.tsx`), ví dụ: `DailyTargetModal.tsx`.
  - Hàm thuần túy / server action: Viết thường nối gạch ngang (`kebab-case.ts`), ví dụ: `search-normalize.ts`.
  - Trang App Router: Luôn đặt tên là `page.tsx` nằm trong thư mục mang tên route.
- [ ] **Bước 3 — Đảm bảo tính đóng gói:**
  - File chạy ở server phải có directive `"use server";` ở dòng 1.
  - File component có dùng `useState`, `useEffect`, sự kiện click phải có directive `"use client";` ở dòng 1.
- [ ] **Bước 4 — Cập nhật mục lục:** Bổ sung dòng mô tả cho file vừa tạo vào **Mục 3** của tài liệu này kèm ghi chú phiên bản tại **Mục 5**.

---

## 📚 3. Từ Điển Chi Tiết Toàn Bộ File & Thư Mục

---

### 3.1. Cấu hình hệ thống & Môi trường (Root Configs)

| Đường dẫn file | Nhiệm vụ & Vai trò | Lưu ý khi bảo trì / chỉnh sửa |
|---|---|---|
| `package.json` | Khai báo toàn bộ thư viện (dependencies) và các lệnh chạy script (`dev`, `build`, `seed`, `db:push`). | Khi cài thư viện mới qua `npm install`, hãy kiểm tra file này xem thư viện được đưa vào đúng `dependencies` hay `devDependencies`. |
| `package-lock.json` | Khóa phiên bản chi tiết của từng package con để môi trường nào cũng cài giống hệt nhau. | Không chỉnh sửa file này bằng tay. File này tự sinh khi chạy lệnh `npm`. |
| `tsconfig.json` | Cấu hình TypeScript: Thiết lập chế độ kiểm tra nghiêm ngặt (`strict: true`), cấu hình alias `@/*` trỏ về `./src/*`. | Giữ nguyên alias `@/*` để import module thuận tiện, không phải dùng đường dẫn tương đối dài `../../`. |
| `next.config.ts` | File cấu hình trung tâm của framework Next.js. | Dùng khi cần cấu hình Turbopack, tối ưu hóa ảnh ngoài domain, hoặc thiết lập header bảo mật. |
| `eslint.config.mjs` | Bộ quy tắc linter phát hiện lỗi cú pháp, biến thừa và chuẩn hóa cách viết mã nguồn. | Đảm bảo mã nguồn đạt chuẩn trước khi commit. Chạy lệnh `npm run lint` để kiểm tra. |
| `drizzle.config.ts` | Cấu hình cho Drizzle ORM CLI (`drizzle-kit`). Trỏ đến file schema và thư mục chứa migration. | Cần cung cấp biến môi trường `DATABASE_URL` để Drizzle Kit biết kết nối vào đâu. |
| `.env.local` | Lưu trữ các biến bảo mật: Kết nối DB (`DATABASE_URL`), thông số Supabase API. | **Tuyệt đối KHÔNG commit file này lên Git.** Bất kỳ key nào bắt đầu bằng `NEXT_PUBLIC_` sẽ bị lộ ra trình duyệt. |
| `.gitignore` | Danh sách các file và thư mục mà Git sẽ bỏ qua không theo dõi (`node_modules/`, `.next/`, `.env.local`...). | Khi thấy thư mục rác nào bị Git nhận diện, hãy thêm vào file này. |
| `next-env.d.ts` | File type định nghĩa môi trường tự sinh bởi Next.js. | Không chạm vào file này; Next.js tự cập nhật khi build. |
| `README.md` | Tài liệu giới thiệu tổng quan, tính năng cốt lõi và hướng dẫn chạy project. | Cập nhật file này khi có tính năng mới quan trọng hoặc thay đổi cách chạy dự án. |
| `ROADMAP.md` | Bản đồ lộ trình sản phẩm: Các tính năng đã hoàn thiện (Done) và các hạng mục chuẩn bị triển khai. | Dùng để tra cứu tiến độ phát triển và định hướng kỹ thuật cho các giai đoạn tiếp theo. |
| `AI_MENTOR_GUIDE.md` | Bản hướng dẫn vai trò "Tech Lead & AI Mentor" kèm cặp lập trình viên học việc. | Đảm bảo AI luôn giảng giải nguyên lý kiến trúc, giải thích "Tại sao" trước khi viết code. |
| `AGENTS.md` | Quy chuẩn hoạt động cho các công cụ AI Assistant tự động trong repository. | Thiết lập ranh giới vận hành cho trợ lý AI. |

---

### 3.2. Tài liệu & Migrations (`document/` & `drizzle/`)

| Đường dẫn file | Nhiệm vụ & Vai trò | Lưu ý khi bảo trì / chỉnh sửa |
|---|---|---|
| `document/erd_diagram.svg` | Sơ đồ quan hệ thực thể (ERD) trực quan của toàn bộ 6 bảng cơ sở dữ liệu. | Xem file này khi cần nắm mối quan hệ Khóa chính (PK) / Khóa ngoại (FK) giữa các bảng. |
| `document/Giai_doan_1_Chi_tiet.md` | Hồ sơ thiết kế kỹ thuật chi tiết của Giai đoạn 1 (MVP Học từ vựng & FSRS). | Tài liệu tham khảo lịch sử kiến trúc giai đoạn đầu. |
| `document/Giai_doan_2_Thiet_ke.md` | Hồ sơ thiết kế phân hệ tương tác (Interactive Lab, HanziWriter, Canvas vẽ tay, Mini-games). | Tham khảo khi muốn mở rộng thêm game học tập mới. |
| `document/Giai_doan_3_Hoa_tat.md` | Kế hoạch mở rộng (Tài khoản đám mây, Mở rộng HSK 2, CMS Giảng viên). | Dùng làm kim chỉ nam khi phát triển giai đoạn tiếp theo. |
| `drizzle/0000_dry_naoko.sql` | Mã SQL sinh tự động bởi Drizzle Kit dùng để tạo các bảng lần đầu tiên. | Lưu vết cấu trúc DB trong Git. |
| `drizzle/meta/_journal.json` & `0000_snapshot.json` | Metadata giúp Drizzle ORM theo dõi lịch sử và trạng thái các lần migration. | Không sửa tay; Drizzle Kit tự quản lý để tránh xung đột cấu trúc DB. |

---

### 3.3. Tài nguyên tĩnh (`public/`)

| Đường dẫn file | Nhiệm vụ & Vai trò |
|---|---|
| `public/logo.svg` | Logo ứng dụng dạng vector SVG hiển thị ở Header và trang chủ. |
| `public/logo-concept-b.svg` | Bản vẽ logo biến thể dự phòng. |
| `public/file.svg`, `globe.svg`, `window.svg`, `next.svg`, `vercel.svg` | Các icon hệ thống mặc định của dự án Next.js. |

---

### 3.4. Tầng Database (`src/server/db/`)

| Đường dẫn file | Nhiệm vụ & Vai trò | Chi tiết kỹ thuật & Quy tắc |
|---|---|---|
| [`schema.ts`](file:///d:/code/learning-chinese/learning-chinese/src/server/db/schema.ts) | **Khai báo 6 bảng DB:** `users`, `words`, `decks`, `deck_cards`, `card_states`, `review_logs`. | Khi thêm cột mới, nhớ khai báo index thích hợp để tối ưu tốc độ tìm kiếm. Sau đó chạy `npx drizzle-kit push` để đồng bộ DB. |
| [`index.ts`](file:///d:/code/learning-chinese/learning-chinese/src/server/db/index.ts) | Khởi tạo client kết nối Drizzle ORM với PostgreSQL qua thư viện `postgres`. | Sử dụng connection pool để tối ưu số lượng kết nối đồng thời lên Supabase. |
| [`hsk1-data.ts`](file:///d:/code/learning-chinese/learning-chinese/src/server/db/hsk1-data.ts) | Kho dữ liệu chuẩn gồm 151 từ vựng HSK 1 (Hán tự, Pinyin, Hán-Việt, Nghĩa, Câu ví dụ). | Dữ liệu tĩnh nguồn gốc dùng để nạp vào DB khi khởi tạo dự án. |
| [`seed.ts`](file:///d:/code/learning-chinese/learning-chinese/src/server/db/seed.ts) | Kịch bản tự động xóa dữ liệu cũ và nạp lại toàn bộ 151 từ HSK 1 vào bảng `words`. | Chạy qua lệnh `npm run db:seed`. Chỉ chạy khi cần khởi tạo hoặc reset lại dữ liệu mẫu. |
| [`migrate.ts`](file:///d:/code/learning-chinese/learning-chinese/src/server/db/migrate.ts) | Script áp dụng các file SQL migration từ thư mục `./drizzle` vào cơ sở dữ liệu. | Dùng khi triển khai môi trường Production độc lập. |

---

### 3.5. Tầng Thuật toán thuần (`src/core/`)

> [!IMPORTANT]
> Toàn bộ các file trong thư mục này **TUYỆT ĐỐI KHÔNG ĐƯỢC** gọi database hay sử dụng hook React. Đây là tầng logic tinh khiết.

| Đường dẫn file | Nhiệm vụ & Vai trò | Chi tiết kỹ thuật & Quy tắc |
|---|---|---|
| [`fsrs.ts`](file:///d:/code/learning-chinese/learning-chinese/src/core/fsrs.ts) | Wrapper bọc quanh thuật toán `ts-fsrs`. Chuyển đổi dữ liệu DB sang Object FSRS Card, tính khoảng cách ôn tập cho 4 nút (Again, Hard, Good, Easy). | Hàm `formatReviewInterval()` tính toán hiển thị chu kỳ thân thiện (`10m`, `1d`, `3d`). |
| [`review-queue.ts`](file:///d:/code/learning-chinese/learning-chinese/src/core/review-queue.ts) | Xây dựng hàng đợi ôn tập mỗi ngày. | Lọc theo thứ tự ưu tiên: Đang học $\rightarrow$ Đến hạn ôn (`due <= now`) $\rightarrow$ Từ mới (chặn bởi giới hạn ngày `dailyNewLimit`). |
| [`search-normalize.ts`](file:///d:/code/learning-chinese/learning-chinese/src/core/search-normalize.ts) | Chuẩn hóa chuỗi tìm kiếm thông minh. | Hỗ trợ tìm kiếm không phân biệt: Chữ Hán, Pinyin có dấu, Pinyin không dấu, Pinyin kèm số thanh điệu (`ni3 hao3`), Tiếng Việt có dấu/không dấu. |
| [`streak.ts`](file:///d:/code/learning-chinese/learning-chinese/src/core/streak.ts) | Tính toán chuỗi ngày học liên tục (Streak). | Xử lý theo **múi giờ Local** của trình duyệt người học thay vì giờ UTC server để tránh tính sai lệch ngày. |
| [`grammar/types.ts`](file:///d:/code/learning-chinese/learning-chinese/src/core/grammar/types.ts) | Định nghĩa TypeScript Interface cho hệ thống điểm ngữ pháp (`GrammarPoint`, `Formula`). | Đảm bảo tính nhất quán cấu trúc khi mở rộng sang HSK 2, HSK 3. |
| [`grammar/catalog/hsk1.ts`](file:///d:/code/learning-chinese/learning-chinese/src/core/grammar/catalog/hsk1.ts) | Kho tri thức 15 cấu trúc ngữ pháp HSK 1 nền tảng kèm hàm `matcher` cho từng mẫu. | Khi muốn bổ sung mẫu ngữ pháp mới cho HSK 1, khai báo thêm phần tử vào mảng này. |
| [`grammar/matcher.ts`](file:///d:/code/learning-chinese/learning-chinese/src/core/grammar/matcher.ts) | Engine phân tích câu ví dụ dựa trên các token từ vựng để trả về điểm ngữ pháp phù hợp nhất. | Chạy với độ trễ 0ms vì toàn bộ phân tích đều diễn ra trong bộ nhớ. |
| [`grammar/index.ts`](file:///d:/code/learning-chinese/learning-chinese/src/core/grammar/index.ts) | Điểm xuất (Export Hub) tập trung cho toàn bộ module ngữ pháp. | Cho phép import gọn gàng: `import { analyzeSentenceGrammar } from "@/core/grammar"`. |

---

### 3.6. Tầng Tác vụ Server (`src/server/actions/`)

Tất cả các file đều bắt đầu bằng `"use server";`. Được gọi trực tiếp từ Client Component giống như hàm thông thường nhưng chạy 100% tại Backend.

| Đường dẫn file | Nhiệm vụ & Vai trò | Các hàm xuất khẩu chính |
|---|---|---|
| [`reviews.ts`](file:///d:/code/learning-chinese/learning-chinese/src/server/actions/reviews.ts) | Quản lý phiên ôn tập Flashcard. | - `getReviewQueueAction`: Lấy danh sách thẻ cần học hôm nay.<br>- `submitCardReviewAction`: Nhận điểm đánh giá FSRS và ghi vào DB.<br>- `getCardFsrsPreviewAction`: Xem trước lịch ôn tiếp theo. |
| [`decks.ts`](file:///d:/code/learning-chinese/learning-chinese/src/server/actions/decks.ts) | Quản lý bộ thẻ học tập. | - `getUserDecksAction`: Lấy danh sách bộ thẻ.<br>- `createDeckAction`: Tạo bộ thẻ cá nhân.<br>- `deleteDeckAction`: Xóa bộ thẻ.<br>- `addWordToDeckAction`: Thêm từ vào bộ thẻ. |
| [`practice.ts`](file:///d:/code/learning-chinese/learning-chinese/src/server/actions/practice.ts) | Sinh dữ liệu cho các phân hệ mini-game luyện tập. | - `getSentenceScrambleQuestion`: Sinh câu đố sắp xếp ghép câu (dùng `Intl.Segmenter`).<br>- `getFillBlankQuestion`: Sinh câu đố đục lỗ `_____` kèm 3 đáp án nhiễu.<br>- `getListeningQuestion`: Sinh câu đố luyện nghe âm thanh. |
| [`progress.ts`](file:///d:/code/learning-chinese/learning-chinese/src/server/actions/progress.ts) | Thống kê số liệu tiến trình học tập và Gamification. | - `getLearningStats`: Thống kê số lượng từ Đã thuộc / Đang học / Chưa học.<br>- `getGamificationStats`: Lấy số ngày Streak và tiến độ mục tiêu từ mới trong ngày. |

---

### 3.7. Tầng Supabase & Middleware (`src/lib/` & `src/middleware.ts`)

| Đường dẫn file | Nhiệm vụ & Vai trò | Lưu ý kỹ thuật |
|---|---|---|
| [`src/middleware.ts`](file:///d:/code/learning-chinese/learning-chinese/src/middleware.ts) | Middleware toàn cục chặn các request vào ứng dụng. | Cấu hình bộ lọc `matcher` để không chạy qua ảnh tĩnh, favicon, CSS nhằm tiết kiệm tài nguyên. |
| [`src/lib/supabase/client.ts`](file:///d:/code/learning-chinese/learning-chinese/src/lib/supabase/client.ts) | Tạo Supabase client chạy tại trình duyệt bằng `@supabase/ssr`. | Dùng trong các Client Component khi cần lắng nghe trạng thái đăng nhập. |
| [`src/lib/supabase/server.ts`](file:///d:/code/learning-chinese/learning-chinese/src/lib/supabase/server.ts) | Tạo Supabase client chạy tại server có quyền đọc/ghi Cookie phiên làm việc. | Dùng trong Server Components và Server Actions để xác thực user đang đăng nhập. |
| [`src/lib/supabase/middleware.ts`](file:///d:/code/learning-chinese/learning-chinese/src/lib/supabase/middleware.ts) | Chứa hàm `updateSession` dùng bởi `src/middleware.ts` để tự động làm mới token phiên. | Giúp user không bị văng đăng nhập khi token hết hạn giữa chừng. |

---

### 3.8. Tầng API Route Handlers (`src/app/api/`)

Endpoints REST API phục vụ các tác vụ đặc thù cần gọi qua HTTP fetch:

| Đường dẫn file | Endpoint HTTP | Nhiệm vụ & Cơ chế |
|---|---|---|
| [`api/dictionary/search/route.ts`](file:///d:/code/learning-chinese/learning-chinese/src/app/api/dictionary/search/route.ts) | `GET /api/dictionary/search?q=...` | **Tra cứu từ điển tức thời:** Có tích hợp **In-Memory Cache (RAM)** 30 phút, tải toàn bộ từ vào bộ nhớ server để lọc kết quả cực nhanh ($< 2\text{ms}$) mà không cần liên tục query SQL. |
| [`api/handwriting/recognize/route.ts`](file:///d:/code/learning-chinese/learning-chinese/src/app/api/handwriting/recognize/route.ts) | `POST /api/handwriting/recognize` | **Nhận diện chữ Hán viết tay:** Nhận mảng tọa độ nét vẽ $X, Y, T$ từ canvas, chuyển tiếp lên API Google Input Tools IME và trả về danh sách 10 chữ Hán ứng viên. |

---

### 3.9. Tầng Giao diện & Điều hướng (`src/app/`)

Áp dụng mô hình **Next.js App Router**:

| Đường dẫn file | Route hiển thị | Nhiệm vụ chính |
|---|---|---|
| [`globals.css`](file:///d:/code/learning-chinese/learning-chinese/src/app/globals.css) | Toàn ứng dụng | Cấu hình Tailwind CSS v4, font chữ tiếng Trung và reset CSS. |
| [`layout.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/app/layout.tsx) | Toàn ứng dụng | Layout bọc ngoài cùng, nhúng font và component khung điều hướng `AppShell`. |
| [`favicon.ico`](file:///d:/code/learning-chinese/learning-chinese/src/app/favicon.ico) & [`icon.svg`](file:///d:/code/learning-chinese/learning-chinese/src/app/icon.svg) | Trình duyệt | Icon hiển thị trên tab trình duyệt và bookmark. |
| [`page.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/app/page.tsx) | `/` | **Trang chủ Dashboard:** Đo lường tổng quan tiến độ (Đã học, Đã thuộc), huy hiệu ngọn lửa Streak 🔥, nút bắt đầu phiên học nhanh và lối tắt vào các phân hệ. |
| [`dictionary/page.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/app/dictionary/page.tsx) | `/dictionary` | **Tra cứu từ điển:** Bố cục Master-Detail. Danh sách kết quả bên trái, chi tiết từ vựng khổ lớn bên phải kèm tab tập viết nét chữ Hán và nút mở bàn vẽ tay. |
| [`review/page.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/app/review/page.tsx) | `/review` | **Phiên lật Flashcard FSRS:** Ẩn thanh menu để tập trung 100%. Mặt trước là chữ Hán lớn, phím cách (`Space`) lật ra mặt sau, phím số `1, 2, 3, 4` chấm điểm. |
| [`decks/page.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/app/decks/page.tsx) | `/decks` | **Danh sách bộ thẻ:** Quản lý bộ thẻ hệ thống HSK 1 và các bộ thẻ do người dùng tự tạo. |
| [`decks/[id]/page.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/app/decks/[id]/page.tsx) | `/decks/[id]` | **Chi tiết một bộ thẻ:** Xem danh sách từ vựng trong bộ thẻ, lọc từ, và xóa từ khỏi bộ thẻ. |
| [`practice/page.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/app/practice/page.tsx) | `/practice` | **Trung tâm luyện tập:** Bảng điều khiển chọn 1 trong 3 mini-game thực chiến. |
| [`practice/sentence/page.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/app/practice/sentence/page.tsx) | `/practice/sentence` | **Mini-game Ghép câu:** Sắp xếp các mảnh từ thành câu chuẩn, bấm vào từ nào phát âm từ đó, tự động mở hộp phân tích ngữ pháp khi hoàn thành. |
| [`practice/fill-blank/page.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/app/practice/fill-blank/page.tsx) | `/practice/fill-blank` | **Mini-game Điền từ vào chỗ trống:** Chọn 1 trong 4 đáp án điền vào `_____`, hỗ trợ phím tắt `1, 2, 3, 4` và `Enter`. |
| [`practice/listening/page.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/app/practice/listening/page.tsx) | `/practice/listening` | **Mini-game Luyện nghe:** Nút phát âm thanh trung tâm, hỗ trợ chỉnh tốc độ `0.75x` / `1.0x` và chọn chữ Hán khớp với âm thanh vừa nghe. |

---

### 3.10. Tầng Linh kiện UI dùng chung (`src/components/`)

Các khối giao diện tái sử dụng linh hoạt:

| File Component | Nhiệm vụ & Vai trò | Vị trí thường xuất hiện |
|---|---|---|
| [`AppShell.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/components/AppShell.tsx) | Khung điều hướng responsive: Thanh Sidebar cố định bên trái (Desktop) hoặc thanh điều hướng Bottom Navigation dưới đáy (Mobile). Tự động ẩn trên trang `/review`. | Bao bọc toàn bộ nội dung trong `src/app/layout.tsx`. |
| [`BrandLogo.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/components/BrandLogo.tsx) | Hiển thị logo ứng dụng kèm chữ HSK 1 Tutor đồng bộ phong cách. | Header, Sidebar, trang đăng nhập. |
| [`Badge.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/components/Badge.tsx) | Nhãn nhỏ định dạng màu chuẩn: Nhãn HSK 1, nhãn Âm Hán-Việt `[HỌC SINH]`, nhãn trạng thái FSRS (New, Learning, Review). | Từ điển, danh sách từ, chi tiết bộ thẻ. |
| [`ConfirmModal.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/components/ConfirmModal.tsx) | Hộp thoại popup hỏi xác nhận trước khi thực hiện hành động nguy hiểm (xóa bộ thẻ, xóa từ). | Trang quản lý bộ thẻ. |
| [`CreateDeckModal.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/components/CreateDeckModal.tsx) | Hộp thoại nhập tên và mô tả để tạo một bộ thẻ học tập cá nhân mới. | Trang `/decks`. |
| [`DailyTargetModal.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/components/DailyTargetModal.tsx) | Hộp thoại cho phép người học chọn mục tiêu số từ mới mỗi ngày (5, 10, 15, 20 từ) lưu vào `localStorage`. | Mở khi bấm vào huy hiệu mục tiêu ngày trên Header. |
| [`HeaderGamificationBadges.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/components/HeaderGamificationBadges.tsx) | Thanh trạng thái góc trên bên phải hiển thị ngọn lửa Streak 🔥 và mục tiêu ngày 🎯. Bấm vào mở popover xem chi tiết các ngày học trong tuần. | Xuất hiện trên thanh Header của `AppShell`. |
| [`AddToDeckModal.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/components/AddToDeckModal.tsx) | Cửa sổ popup chọn bộ thẻ để lưu từ vựng đang xem. | Chi tiết từ vựng. |
| [`AddToDeckPopover.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/components/AddToDeckPopover.tsx) | Phiên bản menu popover thả xuống nhanh giúp lưu từ vào bộ thẻ chỉ với 1 click, có hiệu ứng tick xanh xác nhận. | Từ điển, danh sách từ. |
| [`HandwritingCanvas.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/components/HandwritingCanvas.tsx) | Bàn vẽ canvas ô Mễ đỏ nhạt hỗ trợ vẽ nét chữ Hán mượt mà bằng chuột hoặc ngón tay cảm ứng, có tính năng Hoàn tác (Undo). | Tích hợp trong các popup vẽ tay. |
| [`HandwritingSearchDropdown.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/components/HandwritingSearchDropdown.tsx) | Khung vẽ tay xổ xuống trực tiếp ngay dưới ô nhập liệu tìm kiếm của từ điển. | Trang `/dictionary`. |
| [`HandwritingSearchModal.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/components/HandwritingSearchModal.tsx) | Phiên bản popup toàn màn hình của bàn vẽ tay (tiện lợi cho màn hình di động nhỏ). | Nút vẽ tay trên thanh tìm kiếm. |
| [`HanziWriterView.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/components/HanziWriterView.tsx) | Component nhúng thư viện `hanzi-writer` để xem hoạt hình thứ tự nét bút SVG, xem từng nét (Step) và làm Quiz tập viết. | Nhúng trong từ điển và mặt sau Flashcard. |
| [`HanziWriterModal.tsx`](file:///d:/code/learning-chinese/learning-chinese/src/components/HanziWriterModal.tsx) | Cửa sổ popup phóng to bàn tập viết nét chữ Hán khi người học bấm nút bút lông ở bất kỳ đâu. | Các thẻ từ vựng và bài tập. |

---

## 🔄 4. Sơ Đồ Luồng Dữ Liệu (Data Flows)

### 4.1. Luồng Lật Thẻ Flashcard & Cập Nhật Thuật Toán FSRS
```mermaid
sequenceDiagram
    autonumber
    actor User as Người học
    participant UI as Trang /review
    participant Server as Server Action (reviews.ts)
    participant Core as FSRS Core (fsrs.ts)
    participant DB as Supabase PostgreSQL

    User->>UI: Mở trang ôn tập
    UI->>Server: Gọi getReviewQueueAction()
    Server->>DB: Truy vấn words + card_states
    Server-->>UI: Trả về danh sách thẻ cần học hôm nay
    User->>UI: Xem mặt trước (Chữ Hán) -> Bấm lật thẻ (Mặt sau)
    User->>UI: Bấm điểm đánh giá [Good] (hoặc phím số 3)
    UI->>Server: Gọi submitCardReviewAction(wordId, grade=3)
    Server->>Core: Tính toán trạng thái mới: repeat(card, now)
    Core-->>Server: Trả về due mới, stability mới, difficulty mới
    Server->>DB: Cập nhật card_states & Chèn 1 dòng vào review_logs
    Server-->>UI: Báo hoàn tất -> Chuyển thẻ tiếp theo
```

### 4.2. Luồng Vẽ Tay Nhận Diện Chữ Hán
```mermaid
sequenceDiagram
    autonumber
    actor User as Người học
    participant Canvas as HandwritingCanvas
    participant API as /api/handwriting/recognize
    participant Google as Google Input Tools IME
    participant Dict as Trang Từ điển

    User->>Canvas: Dùng chuột/ngón tay vẽ chữ Hán lên ô Mễ
    Canvas->>Canvas: Ghi nhận tọa độ nét vẽ [X[], Y[], T[]]
    Canvas->>API: Gửi POST payload chứa danh sách strokes (sau 200ms debounce)
    API->>Google: Chuyển tiếp request nhận diện tiếng Trung zh_sim_tw
    Google-->>API: Trả về 10 ký tự ứng viên (ví dụ: ["你", "们", "什"...])
    API-->>Canvas: Trả về danh sách ứng viên cho giao diện
    User->>Canvas: Nhấp chọn chữ "你"
    Canvas->>Dict: Điền chữ "你" vào thanh tìm kiếm từ điển
```

---

## 📝 5. Nhật Ký Cập Nhật (Maintainer Changelog)

> Mỗi khi thêm file mới hoặc tái cấu trúc thư mục, hãy thêm một dòng vào bảng này để người sau nắm được lịch sử thay đổi:

| Ngày cập nhật | Người thực hiện | File / Thư mục thay đổi | Mục đích thay đổi |
|---|---|---|---|
| 2026-11-09 | AI Tech Lead & Dev | `PROJECT_ARCHITECTURE.md` | Khởi tạo tài liệu kiến trúc, bản đồ file và sổ tay vận hành toàn diện cho dự án. |

---

> [!TIP]
> **Mẹo cho người bảo trì:** Hãy giữ tài liệu này luôn phản ánh đúng 100% hiện trạng thư mục dự án. Bất cứ khi nào bạn chạy lệnh tạo file mới, hãy dành 30 giây để thêm nó vào bảng từ điển ở mục 3!
