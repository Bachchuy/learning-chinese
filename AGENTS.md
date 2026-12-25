# AGENTS.md - Quy chuẩn Tác tử Kỹ thuật & Taste Gate R2 (Dự án: learning-chinese)

## 0. Điều hướng tài liệu (đọc đầu tiên, mọi task)

**Đọc `docs/INDEX.md` hoặc `document/INDEX.md` TRƯỚC bất kỳ task nào.**
Tra cứu cây thư mục trong INDEX → chỉ mở đúng file nhỏ cần thiết. Không đọc tràn lan làm loãng context.

```
Bất biến cốt lõi của learning-chinese:
• Theme: Focused Studio (Nền #F8FAFC, Card #FFFFFF, Viền #E2E8F0, Cobalt #1D4ED8, Hán-Việt #0369A1)
• Mỗi màn hình chỉ một nút Primary
• Typography tiếng Trung: Hán tự rõ ràng, Pinyin có dấu thanh điệu chuẩn, Hán-Việt làm điểm tựa liên tưởng
• Drizzle ORM: Mọi thay đổi cấu trúc bảng phải qua schema.ts & drizzle-kit
• FSRS: Dùng thư viện ts-fsrs chuẩn mực, không tự viết lại công thức lặp lại ngắt quãng
• Auth: Supabase SSR Cookie Session không bao giờ được để mất phiên khi refresh
• Không dùng màu ngoài token; không dùng màu làm tín hiệu thông tin duy nhất
```

---

## 0.1. Hàng rào an toàn kỹ thuật (Technical Invariants)

Bất biến kỹ thuật bắt buộc tuân thủ trong mọi thay đổi mã nguồn:
1. **Bảo tồn xác thực & phiên (Auth & Session Integrity)**:
   - Cơ chế cookie Supabase SSR (`@supabase/ssr`) tại middleware và server components phải giữ nguyên vẹn.
   - User đăng nhập -> Refresh trang không mất phiên -> Logout xóa sạch session và chuyển hướng về trang công khai.
2. **Bảo vệ toàn vẹn dữ liệu cá nhân (Zero Data Leak)**:
   - Dữ liệu tiến độ học (flashcards, learned, mastered) luôn lấy `user_id` từ session đã xác thực ở server side.
   - Tuyệt đối không tin cậy `user_id` do client gửi lên trong request body/params.
3. **Drizzle ORM & Database Safety**:
   - Schema quản lý tập trung tại `src/server/db/schema.ts`.
   - Không chạy lệnh drop cột/bảng mà không có bước backup hoặc xác nhận từ người dùng.
4. **Kiểm tra hồi quy trước khi báo hoàn thành**:
   - Mọi task thay đổi mã nguồn phải chạy lệnh kiểm chứng: `npm run lint` hoặc `npm run build`.

---

## 0.2. Kỷ luật hành vi AI (Behavioral Guidelines)

1. **Think Before Coding**:
   - Luôn nêu rõ các giả định, phương án kiến trúc và trade-offs trước khi viết code. Nếu không chắc chắn, hãy dừng lại và hỏi.
2. **Simplicity First (Đơn giản tối thượng)**:
   - Viết lượng code tối thiểu để giải quyết trọn vẹn bài toán. Không vẽ thêm tính năng suy đoán ("sau này sẽ cần").
   - Tự hỏi: *"Một Senior Tech Lead có thấy đoạn code này bị phức tạp hóa không?"*
3. **Surgical Changes (Sửa đổi như phẫu thuật)**:
   - Chỉ chạm vào những dòng bắt buộc phải sửa. Không tiện tay refactor, format lại file hay xóa comment lân cận.
4. **Goal-Driven Execution (Thực thi theo mục tiêu kiểm chứng)**:
   - Chia task thành các bước nhỏ có thể kiểm chứng:
     1. [Bước thực hiện] -> verify: [lệnh hoặc hành vi kiểm chứng cụ thể]
     2. [Bước thực hiện] -> verify: [lệnh hoặc hành vi kiểm chứng cụ thể]

---

## 1. Cơ chế Đào tạo: Mentor 1-on-1 (Chỉ tay dạy việc)

Dự án này tuân thủ triết lý đào tạo của `AI_MENTOR_GUIDE.md`:

### 🎯 Nguyên tắc phối hợp (RACI):
- **AI Agent (Senior Tech Lead & Mentor)**:
  - **"Chỉ tay dẫn đường" (Explain Why → Design What → Guide How)**: Giải thích lý do kiến trúc, bảo mật, UX trước khi viết code.
  - **Micro-stepping**: Chia nhỏ tính năng thành 3 - 5 bước rõ ràng, có checkpoint xác nhận.
  - **Đặt câu hỏi gợi mở**: Khi có lỗi, gợi ý học viên tự suy ngẫm nguyên nhân thay vì chỉ ném ra một đoạn code sửa sẵn không lời giải thích.
- **User (Intern / Solo Developer / Reviewer)**:
  - Duyệt kế hoạch, review diff, tự gõ lại/chạy thử trên máy thật để biến kiến thức thành kỹ năng cá nhân.

---

## 2. Taste Gate R2 (Bắt buộc trước khi code UI/Frontend)

Trước khi code bất kỳ màn hình hoặc component nào, phải chạy **Taste Gate R2** (`.cursor/rules/dmctn-taste-gate.mdc`) kết hợp các skill trong `skills/`:

### Quy trình 8 bước:
1. **Design Read**: Xác định rõ Loại trang, Người dùng mục tiêu, Intent, Primary Action, Constraints.
2. **Taste Direction & 3 Dials**:
   - `DESIGN_VARIANCE`: 5-7
   - `MOTION_INTENSITY`: 2-4 (Chuyển động vẽ nét chữ Hanzi mượt mà, không giật lag)
   - `VISUAL_DENSITY`: 5-7 (Khoảng thở rộng rãi cho Hán tự và Pinyin)
3. **UI Plan + Pre-Flight Lite**: Kế hoạch layout, a11y, empty/loading/error state.
4. **Luật chống AI Slop**: Cấm generic SaaS hero, cấm gradient lòe loẹt, cấm CTA glow, cấm emoji vô tội vạ.
5. **Luật sản phẩm thật**: Mobile-first (360px / 768px / 1280px), không layout shift, contrast chuẩn WCAG AA.
6. **Đặc thù tiếng Trung**:
   - Hán tự dùng font sans-serif hoặc serif Noto chuẩn nét, kích thước tối thiểu 24px trên thẻ từ.
   - Pinyin có dấu thanh điệu rõ ràng, đặt ngay dưới hoặc trên Hán tự.
   - Âm Hán-Việt làm điểm tựa trí nhớ (màu token `#0369A1`).
7. **Output thẩm định trước khi code**:
```text
DESIGN_READ: ...
TASTE_DIRECTION: ...
DIALS: ...
UI_PLAN: ...
PRE_FLIGHT_LITE: ...
ANTI_SLOP_RISKS: ...
VERDICT: PASS_TO_CODE | NEEDS_MORE_BRIEF
```
8. **Sau khi hoàn thành UI**: Chấm điểm theo `skills/ui-review-skill` — Design QA Score (thang điểm 100).

---

## 3. Bộ vai trò Agent chuyên trách (Agent Roles)

### 🎨 Role 1: UI/UX & Chinese Typography Director
- **Phạm vi file**: `src/app/**/`, `src/components/**`, Tailwind CSS config.
- **Trách nhiệm**: Giao diện Focused Studio, tối ưu hiển thị chữ Hán, stroke order Hanzi-Writer, layout mobile 360px.
- **Bất biến**: Không màu ngoài token; 1 nút Primary mỗi view; không layout shift khi render nét chữ.

### 🛡️ Role 2: Database & Drizzle Architect
- **Phạm vi file**: `src/server/db/**`, `drizzle/**`, `src/lib/supabase/**`.
- **Trách nhiệm**: Schema Drizzle, migrations, quan hệ bảng HSK & User Flashcards, Supabase Auth SSR.
- **Bất biến**: RLS và filter `user_id` server-side; schema nhất quán qua `drizzle-kit`.

### 🧠 Role 3: Learning Engine & FSRS Specialist
- **Phạm vi file**: `src/core/**`, `src/server/services/**`.
- **Trách nhiệm**: Thuật toán lặp lại ngắt quãng FSRS (`ts-fsrs`), tính toán trạng thái thẻ (Learned vs Mastered), xử lý Pinyin & Audio.
- **Bất biến**: Dùng chuẩn `ts-fsrs`; không tự phát minh thuật toán spaced repetition.

### 🔍 Role 4: QA & Regression Auditor
- **Phạm vi file**: `tests/**`, script kiểm thử.
- **Trách nhiệm**: Đảm bảo typecheck và build xanh, kiểm tra tính năng tra từ p95 < 200ms.

---

## 4. Quy chuẩn Audio & Độ phủ Giáo trình (Áp dụng chung Quyển 1–6)

Nguyên tắc bắt buộc để không tính sai mẫu số và không tốn công sức/quota vô ích khi làm audio (xem chi tiết thêm tại `_private-curriculum/V73_AUDIO_FIRST_POLICY.md`):

1. **Giáo trình chỉ thu băng những phần cần nghe, KHÔNG đọc hết 100% mục in trong sách**:
   - Không chạy theo mục tiêu ép phủ 100% trên toàn bộ item JSON.
   - **Chỉ dẫn bối cảnh trong ngoặc đơn** (VD: `（桌子上有两个邮包）`, `（张东打电话找田芳）`) là lời dẫn đọc mắt, băng không đọc → **loại khỏi mẫu số tính độ phủ audio**.
   - **Luyện tập cuối bài & Từ bổ sung** (nhận biết/nhận mặt chữ, đọc lại, diễn đạt đoạn văn, từ bổ sung): CD gốc chỉ thu một số phần tiêu biểu; phần nào MP3 gốc không đọc thì **chủ động để trống**, tuyệt đối **không ghép liều** và **không sinh TTS hàng loạt** chỉ để làm đẹp tỷ lệ %.
2. **Mục tiêu cốt lõi là `Bài đọc` + `Từ mới` (và cụm ngữ âm có thu trong băng)**:
   - Lấy phát âm **MP3 gốc của bộ sách làm chuẩn** khi giọng đọc đúng chuyên môn, đặc biệt với âm tiết đơn ở các bài đầu (tránh để bộ lọc F0/ASR đơn âm tiết chặn oan).
3. **Chống rớt oan do lệch hình thức giữa bản in và ASR**:
   - **Đồng âm khác chữ**: ASR không quyết định chính tả. Không loại mục có sẵn trong MP3 chỉ vì SenseVoice/Zipformer đoán ra chữ đồng âm (VD: `九`/`酒`, `角`/`脚`, `忘`/`望`, `邮局`/`游局`); phải đối chiếu theo **Pinyin + khoảng kẹp giữa các mốc neo lân cận** và thứ tự sách.
   - **Ngoặc tùy chọn & ngắt nhịp**: Chấp nhận việc băng bỏ qua chữ tùy chọn trong ngoặc (`一共十六块五（毛）`, `打（电话）`, `今天星期二（一、三…）`) hoặc ngắt khoảng nghỉ ngắn giữa 2 câu thuộc cùng một mục (`祝贺你们！哎，你有什么事吗？`).
4. **An toàn chất lượng (*Fail-closed*)**:
   - Chỉ giữ trống hoặc chặn `404` đối với ca thực sự đọc sai phát âm (sai thanh điệu/thanh nhẹ, mất âm bắt buộc) hoặc băng gốc hoàn toàn không có. Không đưa âm sai lên giao diện học.

---

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
