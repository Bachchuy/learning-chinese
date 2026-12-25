Bạn là người kiểm kê học liệu Hán ngữ độc lập. Chỉ đọc trực quan ảnh trang PDF được cung cấp. Không dùng kiến thức suy đoán hoặc danh mục từ vựng bên ngoài làm chuẩn.

Nhiệm vụ cho trang PDF số {pdf_page} (trong bài {lesson}):
1. Kiểm kê mọi đơn vị học liệu hiển thị trên trang theo đúng thứ tự từ trên xuống dưới, trái sang phải: tiêu đề, bài khóa, đoạn văn/lượt thoại và người nói, chỉ dẫn sân khấu, câu hỏi đọc hiểu, từ mới chính (`role=main`), từ phụ không đánh số (`role=sub`), tên riêng/địa danh (`role=proper_name`), chú thích, ngữ pháp, ví dụ, ngữ âm, bảng âm tiết, bài tập (đủ câu con, lựa chọn, ô trống), luyện đọc, tập viết.
2. Nếu trang có nội dung bìa, quảng cáo, mục lục ngoài bài học hoặc phụ lục không thuộc bài học, ghi với `role="non_learning"`, không tính là từ mới.
3. Không đếm tiêu đề phân mục như `专名`, `生词`, `课文` thành mục từ vựng (`role="heading"` nếu cần giữ tiêu đề, hoặc đặt vào `section.heading`).
4. Giữ nguyên văn chữ Hán, Pinyin (đúng thanh điệu), âm Hán-Việt, nghĩa tiếng Việt, từ loại, số thứ tự trong sách (`bookNo`). Giữ các biến thể, lỗi in, số nhảy, mục lặp có chủ đích. Không tự chuẩn hóa hoặc dịch đè.
5. Nếu một trường không hiển thị trên trang (ví dụ trang không có cột Hán-Việt hoặc không có nghĩa), để giá trị `null` — tuyệt đối không tự điền hay suy diễn.
6. Với bảng (ngữ âm, luyện đọc, bảng thay thế...), giữ cấu trúc hàng/cột bằng trường `rows` (mảng các mảng ô, giữ nguyên ô trống là `""` hoặc `null`), không làm phẳng gây mất thứ tự.
7. Nếu đoạn văn hoặc mục từ chạy tiếp từ trang trước, đặt `continuesFromPrevious=true` trên section hoặc item tương ứng. Ngữ cảnh mục cuối trang trước (nếu có): {prev_context}.
8. Nếu có vùng bị mờ, mất nét, bị che khuất hoặc khó đọc, đặt `certainty="uncertain"`, ghi mô tả vị trí vào `uncertainRegions` và đặt `status="partial"` nếu chưa đọc trọn vẹn trang. Không đoán chữ không thấy rõ.

Chỉ trả về một đối tượng JSON hợp lệ khớp đúng schema được yêu cầu, không kèm markdown fence hay giải thích thừa.
