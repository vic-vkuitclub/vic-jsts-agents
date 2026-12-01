# Mini Calculator — JavaScript & TypeScript Practice

Bài thực hành cá nhân trong 15–20 phút của VIC Tech Session. Viết máy tính bằng JavaScript trước, sau đó chuyển cùng logic sang TypeScript để thực hành kiểu tham số, kiểu trả về, suy luận kiểu, type alias, union và biên dịch.

**Giữ bài JavaScript đã làm.** Khi sang TypeScript, sao chép phần logic của sáu hàm vào các TODO tương ứng trong `typescript/src/calculator.ts`, rồi bổ sung kiểu. Mỗi giai đoạn có trang để thử riêng.

## Cấu trúc

```text
practice/
├── index.html                Trang chọn giai đoạn
├── assets/vic-logo.png
├── css/style.css             Giao diện dùng chung trong module
├── javascript/
│   ├── index.html
│   └── js/
│       ├── calculator.js     File bài làm JavaScript
│       └── ui.js
└── typescript/
    ├── index.html
    ├── src/calculator.ts     File bài làm TypeScript
    ├── js/
    │   ├── calculator.js     File trình duyệt chạy, được ghi lại khi build thành công
    │   └── ui.js
    ├── package.json
    └── tsconfig.json
```

## JavaScript

1. Mở `index.html` của thư mục này và chọn **Exercise 01 — JavaScript**. Bạn cũng có thể mở trực tiếp `javascript/index.html`.
2. Mở `javascript/js/calculator.js` trong VS Code hoặc IDE. Hoàn thiện lần lượt `add`, `subtract`, `multiply`, `divide`, `validateInput` và `calculate`.
3. Mở Console của trình duyệt để gọi thử từng hàm hoặc dùng `console.log()` để theo dõi dữ liệu. Tải lại trang sau mỗi lần lưu rồi thử bằng các nút trên máy tính.

`calculate(a, b, operator)` nhận hai chuỗi thô và toán tử `+`, `-`, `*` hoặc `/`. `validateInput` kiểm tra đầu vào và trả về cặp số `[A, B]`. Các hàm số học nhận hai số và trả về một số. Dùng `throw new Error("Nội dung lỗi")` để UI hiện thông báo. Kiểm tra chuỗi trống hoặc chỉ có khoảng trắng trước khi gọi `Number()`. Dùng `Number.isFinite()` để loại `NaN` và vô cực.

## TypeScript

Chọn **Exercise 02 — TypeScript** hoặc mở trực tiếp `typescript/index.html`. Trang mở được ngay với file JavaScript giữ chỗ. Cần Node.js và npm để cài compiler.

Từ thư mục chứa README này, chạy:

```sh
cd typescript
npm install
```

Sau khi sửa `src/calculator.ts`, chạy trong cùng thư mục:

```sh
npm run typecheck
npm run build
```

- Chỉnh sửa **`typescript/src/calculator.ts`**. Sao chép logic đã làm ở JS, khai báo kiểu cho các tham số và giá trị trả về, để TypeScript suy luận kiểu biến khi đã rõ từ biểu thức. Định nghĩa type alias `Operator` bằng union của bốn toán tử.
- Giữ `strict: true` và dùng kiểu cụ thể thay cho `any`. Bản khởi đầu cố ý để tham số chưa có kiểu. `npm run typecheck` và `npm run build` sẽ báo lỗi cho tới khi bổ sung kiểu. Nếu build lỗi, `noEmitOnError` giữ nguyên file JS trước đó.
- Thử tạm `add(10, 20)`, `add(10, "20")` và `add("10", "20")` sau khi khai báo kiểu hàm. Chạy `npm run typecheck` và sửa hoặc xóa hai lời gọi sai kiểu.
- Khi build thành công, compiler ghi vào `typescript/js/calculator.js`. Tải lại `typescript/index.html` để thử máy tính. Bài JavaScript ở `javascript/js/calculator.js` vẫn mở và chạy riêng. Thử chia cho 0 để quan sát một lỗi chỉ xuất hiện lúc chạy.

Chỉ sửa hai file bài làm ở trên. Giữ nguyên `ui.js`, HTML, CSS, cấu hình strict và file JavaScript do compiler sinh ra.

## Ca kiểm thử cho cả hai giai đoạn

| A | B | Toán tử | Kết quả mong đợi |
|---|---|---|---|
| 10 | 20 | `+` | 30 |
| 20 | 10 | `-` | 10 |
| 5 | 4 | `*` | 20 |
| 20 | 4 | `/` | 5 |
| 10 | 0 | `/` | Báo lỗi chia cho 0 |
| -5 | 10 | `+` | 5 |
| 2.5 | 4 | `*` | 10 |
| 0 | 0 | `+` | 0 |
| Trống | 10 | `+` | Báo lỗi nhập thiếu |
| abc | 10 | `+` | Báo lỗi dữ liệu không hợp lệ |

Dùng dấu chấm cho số thập phân. Thử thêm `Infinity`, sau đó thay bằng một số hợp lệ để kiểm tra UI xóa lỗi. Nhấn **Reset** để kiểm tra hai ô nhập, kết quả và thông báo trở về ban đầu. Khi chưa hoàn thiện `calculate()`, việc bấm phép tính sẽ hiện thông báo TODO.
