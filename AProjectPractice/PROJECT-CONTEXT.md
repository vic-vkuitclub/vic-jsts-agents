# Ngữ cảnh dự án

## Sản phẩm

Web đặt đồ uống phục vụ bài thực hành dành cho hai team. Người dùng xem và lọc menu, thêm món vào giỏ, chỉnh số lượng rồi đặt đơn giả lập. Một đơn thành công có mã đơn và tổng tiền.

## Khung và dữ liệu

- Bằng phụ trách phần base. Hướng đã thống nhất là frontend TypeScript và một backend, với khu vực dành cho trang menu và giỏ hàng. Framework, cấu trúc source và lệnh chạy sẽ được điền khi base sẵn sàng.
- Backend có một mảng menu mẫu gồm 6 món, đặt trong `menu.ts`. Mỗi món có mã ổn định, tên, nhóm và giá VNĐ tính theo số nguyên.
- Frontend quản lý giỏ hàng. Backend tính tổng từ menu thật của bài tập và có thể lưu đơn trong bộ nhớ. Sau khi server khởi động lại, dữ liệu đơn đã lưu trong bộ nhớ có thể mất.
- Phạm vi bài là menu, giỏ và đặt đơn giả lập. Đăng nhập, thanh toán thật và cơ sở dữ liệu nằm ngoài phạm vi bài này.

## Điểm tích hợp

Phần Menu gọi `addToCart(itemId)` do phần Giỏ hàng cung cấp. Frontend và backend tuân theo [hợp đồng API](docs/API-CONTRACT.md). Cả hai team xác minh luồng tìm trà đào, thêm hai ly, giảm còn một và nhận đúng tổng tiền cùng mã đơn.
