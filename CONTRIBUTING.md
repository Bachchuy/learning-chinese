# Phát triển nunepaho

## Môi trường làm việc

- Clone repository, dùng nhánh tính năng riêng và mở pull request. Không push trực tiếp vào nhánh phát hành, không tự chạy migration production.
- Cài Node.js 24, Docker và Supabase CLI theo tài liệu chính thức: https://supabase.com/docs/guides/local-development.
- Chạy `npm ci`, `supabase start` tại thư mục dự án. Dùng URL và khóa publishable/anon LOCAL do CLI in ra; không lấy từ môi trường production.
- Sao chép `.env.example` thành `.env.local`, điền thông tin local. Chạy `npm run db:migrate`, `npm run db:seed`, `npm run db:health`, sau đó `npm run dev`.
- Drizzle quản lý schema và migration. Chỉ chạy các lệnh trên khi đã xác nhận DATABASE_URL trỏ đến database của chính mình; không dùng database thật hay bản dump người dùng.
- Nếu thiếu tài nguyên âm thanh được cấp phép, kiểm thử bằng fixture tự tạo; không commit PDF/MP3 giáo trình gốc, transcript đầy đủ hoặc dữ liệu người học.

## Quy tắc pull request

Chạy `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` trước khi mở PR. Với bài học, kiểm tra layout 360/768/1280 px và luồng tương tác. Tách thay đổi schema, chức năng và dữ liệu; ghi rõ phần chưa kiểm duyệt. Không tự đánh dấu nội dung sinh tự động là đã nghiệm thu.

## Bảo mật

Không yêu cầu hay chia sẻ DATABASE_URL production, mật khẩu database, Supabase secret/service-role key, Vercel token hoặc Gemini API key. Chỉ khóa public của môi trường local/development được dùng trong frontend. Không thêm secret production vào CI của repo này. Không dùng thông tin xác thực production trong preview deployment. Quyền ghi GitHub không đồng nghĩa với quyền quản trị Supabase hoặc quyền phát hành. Chủ dự án quyết định merge và release.
