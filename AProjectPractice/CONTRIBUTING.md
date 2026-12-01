# Quy định làm việc nhóm

## Trước khi sửa code

- Mỗi thành viên xác định phạm vi và viết yêu cầu vào `MY-TASK.md` từ mẫu có sẵn. Đây là file làm việc cục bộ. Chia sẻ kết quả qua báo cáo và PR.
- Cả hai team thống nhất hợp đồng trong `docs/API-CONTRACT.md` với Bằng trước khi triển khai. Cần sửa hợp đồng hoặc file dùng chung thì báo cho team còn lại trước.
- Khi kế hoạch được duyệt, tạo branch riêng cho task, ví dụ `feat/team1-menu-ui` hoặc `feat/team2-order-api`.

## Phối hợp và review

- Team 1 phụ trách trang chủ, menu, bộ lọc và API menu. Team 2 phụ trách giỏ hàng, đặt đơn và API đơn. Cả hai dùng cùng dữ liệu menu backend.
- Team 1 có thể thử giao diện với dữ liệu và hàm giỏ hàng tạm. Team 2 có thể thử giỏ hàng với 6 món mẫu khi trang menu đang được làm.
- Người làm task tự kiểm thử sau mỗi phase. Thành viên QA kiểm tra luồng của team và chạy lại ca tích hợp chung khi nối hai phần.
- Bỏ file tạm, rà `git diff` và chỉ stage file liên quan. Tạo PR vào nhánh do Bằng chỉ định. Người review cần thấy mô tả thay đổi, hướng dẫn test, kết quả và đường dẫn báo cáo cho task.
