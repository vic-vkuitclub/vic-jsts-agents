# VIC Mini Drinks

Bài thực hành AI Agent cho hai team, mỗi team ba người. Mục tiêu chung là xây một web đặt đồ uống với luồng **xem menu → thêm vào giỏ → đặt đơn giả lập**.

## Bắt đầu

1. Mở riêng thư mục `APrrojectPractice/` trong trình soạn thảo hoặc Coding Agent.
2. Đọc [AGENTS.md](AGENTS.md), [quy trình đóng góp](CONTRIBUTING.md), [ngữ cảnh dự án](PROJECT-CONTEXT.md) và [hợp đồng API](docs/API-CONTRACT.md).
3. Sao chép [MY-TASK.example.md](MY-TASK.example.md) thành `MY-TASK.md` và tự điền yêu cầu cho vai trò của mình. Chạy `cp MY-TASK.example.md MY-TASK.md` từ gốc dự án nếu dùng Terminal.

Thư mục hiện có quy định, hợp đồng và skill cho hai team. Bằng sẽ thêm khung frontend TypeScript, backend và menu mẫu, rồi cập nhật lệnh cài, chạy và test ở đây.

## Chia việc

| Team | Frontend | Backend | QA / Tích hợp |
|---|---|---|---|
| 1 · Trang chủ và Menu | Trang chủ, thẻ món, tìm kiếm, lọc và gọi `addToCart(itemId)`. | `GET /api/menu`, trả dữ liệu và lọc từ menu mẫu. | Thử màn hình menu, ca không có kết quả và kiểm tra mã món truyền sang giỏ. |
| 2 · Giỏ hàng và Đặt đơn | Giỏ hàng, tăng giảm hoặc xóa món, tổng tiền và xác nhận đơn. | `POST /api/orders`, xác thực món và số lượng, tính lại tổng trên server. | Thử giỏ trống, số lượng sai, đặt đơn và tích hợp luồng từ menu đến mã đơn. |

Ca nghiệm thu chung là tìm trà đào, thêm hai ly, giảm còn một, đặt đơn và kiểm tra mã đơn cùng tổng tiền. Khi demo, mỗi team trình bày một feedback do thành viên phát hiện khi tự test, cách giao Agent sửa và kết quả test lại.

## Tách thành repo Git riêng

Thư mục này nằm ở gốc repo lớp để mọi người có thể xem và lấy đầy đủ tài liệu. Để tạo repo có lịch sử Git riêng, sao chép thư mục ra ngoài repo lớp rồi khởi tạo Git ở bản sao. Từ gốc repo lớp, chạy các lệnh sau nếu thư mục đích chưa tồn tại:

```sh
cp -R APrrojectPractice ../APrrojectPractice
git -C ../APrrojectPractice init -b main
cd ../APrrojectPractice
git status
```

Bằng có thể tạo commit đầu tiên và kết nối remote của bài tập khi sẵn sàng giao repo cho hai team.

## Skill UI đi kèm

Ba skill nằm trong `.agents/skills/` của dự án. Mở đúng thư mục dự án để công cụ có thể tìm các skill theo phạm vi repo. Nếu công cụ chưa hiện skill trong danh sách, yêu cầu Agent đọc trực tiếp các file hướng dẫn dưới đây.

- [frontend-design](.agents/skills/frontend-design/SKILL.md) để xác định bố cục, typography và hướng thiết kế.
- [ui-ux-pro-max](.agents/skills/ui-ux-pro-max/SKILL.md) để tra hướng dẫn UI/UX bằng Python 3 và bộ dữ liệu đi kèm.
- [lucian-uxui](.agents/skills/lucian-uxui/SKILL.md) để tìm và lấy component cụ thể. CLI dùng Node.js và cần kết nối mạng khi chưa có cache.
