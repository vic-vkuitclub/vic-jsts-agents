# Hợp đồng API và giao diện giữa hai team

Hợp đồng khởi đầu để hai team làm song song. Nếu cần điều chỉnh tên trường, đường dẫn hoặc cách xử lý lỗi, thống nhất với Bằng và team còn lại trước khi code.

## GET /api/menu

Team 1 phụ trách. Hai query tùy chọn là `q` để tìm theo tên, bỏ qua hoa thường, và `category` để lọc theo nhóm. Kết hợp cả hai điều kiện khi gửi cùng lúc. Giá là số nguyên VNĐ.

```json
{
  "items": [
    { "id": "peach-tea", "name": "Trà đào", "category": "tra", "price": 30000 }
  ]
}
```

Trả `200` với `items: []` nếu lọc không thấy món. Ví dụ trên minh họa dữ liệu của một món trong menu 6 món của base.

## POST /api/orders

Team 2 phụ trách. Frontend gửi mã món và số lượng, mỗi mã món xuất hiện một lần trong đơn.

```json
{
  "items": [
    { "itemId": "peach-tea", "quantity": 2 }
  ]
}
```

Backend tra món từ cùng mảng dùng cho API menu và tính tổng. Trả `201` khi tạo đơn.

```json
{
  "orderId": "ORD-001",
  "total": 60000
}
```

Trả `400` với dạng `{ "error": "Mô tả lỗi" }` nếu giỏ trống, mã món chưa có trong menu, mã món lặp hoặc số lượng không phải số nguyên dương.

## Menu nối với giỏ hàng

Team 1 gắn nút **Thêm vào giỏ** với `addToCart(itemId)`. Team 2 triển khai hàm và tăng số lượng nếu món đã có trong giỏ. Bằng chốt cách truyền hàm qua khung trang khi dựng base.
