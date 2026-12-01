# Hướng dẫn cho AI Agent

## Bắt đầu mỗi task

1. Đọc `README.md`, `CONTRIBUTING.md`, `PROJECT-CONTEXT.md` và `docs/API-CONTRACT.md`.
2. Đọc `MY-TASK.md` do thành viên tự viết. Kiểm tra source liên quan và xác nhận đúng team, branch, phạm vi được giao.
3. Đề xuất cách làm, các phase, prompt cho từng phase và cách kiểm thử. Ghi vào phần **Kế hoạch và phase** của task. Chờ Dev duyệt trước khi sửa code. Hỏi Dev nếu yêu cầu còn thiếu hoặc cần đổi hợp đồng chung.
4. Thực hiện phase đã được Dev giao. Cuối phase, báo thay đổi, file đã sửa, cách chạy test, kết quả thực tế và mục chưa kiểm tra. Chờ Dev kiểm thử và xác nhận.

## Feedback và bàn giao

- Với feedback nhỏ trong phạm vi đã duyệt, sửa và hướng dẫn test lại. Nếu Dev yêu cầu gom nhiều feedback, thêm một task sửa ngay sau task hiện tại trong `MY-TASK.md`. Hoàn thành và kiểm thử lại phần sửa trước khi chuyển sang chức năng khác.
- Khi Dev xác nhận task hoàn thành, tổng hợp báo cáo các phase vào `reports/<task-id>.md`. Ghi kết quả kiểm thử cuối, feedback đã xử lý và mục còn bỏ ngỏ.
- Soạn commit message và mô tả PR. Dev rà diff, commit, push và mở PR.

## Skill cho frontend

- Đọc [frontend-design](.agents/skills/frontend-design/SKILL.md) khi lên hướng thiết kế hoặc bố cục.
- Đọc [ui-ux-pro-max](.agents/skills/ui-ux-pro-max/SKILL.md) khi cần tra hướng thiết kế hoặc rà responsive, bàn phím, focus và trạng thái giao diện.
- Đọc [lucian-uxui](.agents/skills/lucian-uxui/SKILL.md) để chọn component phù hợp khi dùng thư viện Lucian. Dùng CLI đi kèm và giữ thông tin giấy phép trong component được đưa vào project.
- Đọc tài nguyên tương đối ngay trong thư mục skill. Nếu công cụ chưa nạp một skill, mở trực tiếp file `SKILL.md` của skill đó.
