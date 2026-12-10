# CÂY ĐIỀU HƯỚNG TÀI LIỆU DỰ ÁN (DOCS INDEX)

> **Dành cho Agent/Developer**: Luôn đọc file này trước khi tìm kiếm tài liệu. Không đọc tràn lan toàn bộ thư mục làm loãng ngữ cảnh.

---

## 🗺️ Bản đồ Tài liệu Dự án `learning-chinese`

```
d:\code\learning-chinese\learning-chinese\
├── AGENTS.md                   # Bộ quy chuẩn tác tử, Taste Gate R2 & Invariants cốt lõi
├── AI_MENTOR_GUIDE.md          # Triết lý đào tạo Mentor 1-on-1, Micro-stepping & Kỷ luật kỹ thuật
├── PROJECT_ARCHITECTURE.md     # Kiến trúc hệ thống chi tiết (Next.js 16, Drizzle ORM, Supabase, FSRS)
├── ROADMAP.md                  # Kế hoạch & tiến độ triển khai MVP 4 tuần
├── README.md                   # Tổng quan dự án, cài đặt & chạy môi trường dev
├── document/                   # Tài liệu thiết kế & nghiệp vụ chi tiết
│   ├── erd_diagram.svg         # Sơ đồ quan hệ thực thể cơ sở dữ liệu
│   ├── Giai_doan_1_...docx     # Chiến lược UX & Design System (Focused Studio)
│   ├── Giai_doan_2_...docx     # Thiết kế chi tiết màn hình UI
│   └── Giai_doan_3_...docx     # Hoàn thiện & Nghiệm thu UI/UX
└── skills/                     # Bộ kỹ năng chuẩn hóa (Taste Gate, Task Execution, UI Review)
    ├── taste-skill/            # Bộ chuẩn gu thiết kế & 3 Dials
    ├── component-taste/        # Tiêu chuẩn thiết kế component sạch, chống AI Slop
    ├── ui-review-skill/        # Chấm điểm Design QA Score (100đ)
    └── task-execution/         # Quy trình SOP 5 bước thực thi task
```

---

## Hồ sơ phục hồi và phát triển
- [RECOVERY_R0_R3.md](RECOVERY_R0_R3.md): phục hồi hạ tầng, bảo mật và FSRS.
- [R3_1_ACCEPTANCE.md](R3_1_ACCEPTANCE.md): bằng chứng nghiệm thu tích hợp và các release gate còn mở.
- [R3_2_AUTH_RELEASE.md](R3_2_AUTH_RELEASE.md): nghiệm thu Auth, kiểm thử phân quyền thực tế và cửa phát hành.
- [R4_CURRICULUM_DESIGN.md](R4_CURRICULUM_DESIGN.md): thiết kế chương trình học (cập nhật nguồn ở R4_SOURCE_INGESTION).
- [R4_SOURCE_INGESTION.md](R4_SOURCE_INGESTION.md): kiểm kê Drive, mục lục đã xác minh, catalog và bài mẫu nháp.
- [R4_UI_ACCEPTANCE.md](R4_UI_ACCEPTANCE.md): giao diện học thử, Taste Gate và kiểm thử trình duyệt.
- [R4_TEXTBOOK_READING.md](R4_TEXTBOOK_READING.md): bài khóa, phát MP3 giáo trình local và nghiệm thu.

## 📌 Nguyên tắc tra cứu
1. Cần hiểu vai trò & phong cách code: đọc `AGENTS.md` + `AI_MENTOR_GUIDE.md`.
2. Cần xem cấu trúc schema, table, RPC: đọc `PROJECT_ARCHITECTURE.md` và `src/server/db/schema.ts`.
3. Cần xem tiến độ hoặc task tiếp theo: đọc `ROADMAP.md`.
4. Khi làm UI: bắt buộc chạy Taste Gate R2 theo `skills/taste-skill` và bảng màu Focused Studio.
