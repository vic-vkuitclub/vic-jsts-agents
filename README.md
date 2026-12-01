# VIC Tech Session — JavaScript, TypeScript & AI Agent

Website trình chiếu 3 trang, không cần backend, không cần internet khi đã tải đầy đủ folder.

## Chạy
- Giải nén ZIP, mở `index.html` bằng Chrome/Edge. Nếu trình duyệt chặn Worker hoặc clipboard khi mở file trực tiếp, chạy qua localhost:
  ```bash
  python3 -m http.server 8000
  ```
  Windows có thể dùng `py -m http.server 8000`. Mở http://localhost:8000/.
- Điều hướng bằng nút Trước/Tiếp, phím mũi tên, PageUp/PageDown, Home/End; M mở mục lục, F toàn màn hình. Không bắt phím mũi tên khi đang nhập code.
- Mỗi phần chiếm 100dvh; nếu màn hình nhỏ, nội dung phần có thể cuộn riêng để không bị cắt.
- Các demo có editor sửa được, Chạy, Đặt lại, Copy. Ctrl/Command+Enter chạy code trong editor. Worker có giới hạn thời gian 2 giây. Không chạy code không tin cậy; đây là môi trường demo, không phải sandbox bảo mật cứng. prompt/alert/confirm và console.table được mô phỏng trong playground, không dùng DOM. Demo counter và Todo là tương tác DOM thật. TypeScript dùng compiler chính thức đóng gói offline và thư viện kiểu thu gọn đủ cho các demo, strict mode, dừng khi có type error. Không hỗ trợ import/module hay đầy đủ mọi API môi trường.

## Cấu trúc
- `index.html`: JavaScript
- `typescript.html`: TypeScript
- `agent.html`: Quy trình làm việc với AI Agent
- `css/style.css`: giao diện dùng chung
- `css/agent.css`: các thành phần riêng của bài AI Agent
- `src/app.ts`: logic TypeScript (mã nguồn)
- `js/app.js`: mã JavaScript đã biên dịch, sử dụng trực tiếp
- `vendor/`: TypeScript compiler và khai báo kiểu offline (giấy phép kèm theo)
- `assets/`: logo VIC
- `tsconfig.json`: cấu hình biên dịch

## Chỉnh sửa
Các phần nội dung nằm trực tiếp trong từng HTML. Có thể thay nội dung, thêm section theo cấu trúc hiện có. Khi sửa `src/app.ts`, chạy `tsc -p tsconfig.json` (cần TypeScript cài sẵn). Có thể dùng `npx -p typescript tsc -p tsconfig.json` nếu có mạng. Không cần biên dịch lại khi chỉ sửa HTML/CSS.

## Gợi ý trình bày 30 phút
Không cần trình bày hết các mục. Với JS, ưu tiên khái niệm, console, `let`/`const`, kiểu động, hàm, mảng và object. Với TS, ưu tiên khai báo kiểu, hàm, interface và dữ liệu Todo. Chọn một bài tập để thực hành. Các mục còn lại dùng làm demo bổ sung hoặc tài liệu tự học.

## Quy trình làm việc với AI Agent

Mở `agent.html` và nhấn **M** để xem 5 slide. Bài mở đầu bằng khái niệm AI Agent, sau đó đi qua cây thư mục mẫu, `MY-TASK.md`, cách Dev giao việc và duyệt kế hoạch, cách làm từng phase và xử lý feedback, rồi bàn giao qua Git và Pull Request.
