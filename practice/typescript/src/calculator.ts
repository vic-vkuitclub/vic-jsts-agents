// TODO — Khai báo type alias Operator bằng union của bốn chuỗi toán tử.
// Gợi ý: kết hợp các giá trị chuỗi bằng dấu |.
// Bổ sung kiểu trả về cho validateInput() để mô tả một cặp đúng hai số.
// Thay từng lệnh throw giữ chỗ bằng logic đã làm ở bài JavaScript.

/**
 * TODO 01 — Addition
 * Nhận hai số a, b. Trả về tổng. Ví dụ add(10, 20) → 30.
 * Gợi ý: toán tử cộng và return.
 */
// TODO — Bổ sung kiểu tham số và kiểu trả về cho add().
function add(a, b) {
    throw new Error("Chưa triển khai add().");
}

/**
 * TODO 02 — Subtraction
 * Nhận hai số a, b. Trả về hiệu a trừ b. Ví dụ subtract(20, 10) → 10.
 * Gợi ý: chú ý thứ tự hai toán hạng.
 */
// TODO — Bổ sung kiểu tham số và kiểu trả về cho subtract().
function subtract(a, b) {
    throw new Error("Chưa triển khai subtract().");
}

/**
 * TODO 03 — Multiplication
 * Nhận hai số a, b. Trả về tích. Ví dụ multiply(5, 4) → 20.
 * Gợi ý: thử thêm một số thập phân.
 */
// TODO — Bổ sung kiểu tham số và kiểu trả về cho multiply().
function multiply(a, b) {
    throw new Error("Chưa triển khai multiply().");
}

/**
 * TODO 04 — Division
 * Nhận hai số a, b. Trả về thương. Ví dụ divide(20, 4) → 5.
 * Gợi ý: kiểm tra mẫu số trước. divide(10, 0) phải báo lỗi bằng Error.
 */
// TODO — Bổ sung kiểu tham số và kiểu trả về cho divide().
function divide(a, b) {
    throw new Error("Chưa triển khai divide().");
}

/**
 * TODO 05 — Input Validation
 * Nhận hai chuỗi từ ô nhập và trả về cặp số theo thứ tự [A, B].
 * Ví dụ validateInput("2.5", "4") → [2.5, 4].
 * Gợi ý: trim(), Number(), Number.isFinite(). Ném Error nếu chuỗi trống
 * hoặc giá trị không hữu hạn. Thử validateInput("abc", "10").
 */
// TODO — Bổ sung kiểu tham số và kiểu trả về cho validateInput().
function validateInput(a, b) {
    throw new Error("Chưa triển khai validateInput().");
}

/**
 * TODO 06 — Calculator Controller
 * Nhận hai chuỗi a, b và chuỗi toán tử "+", "-", "*" hoặc "/".
 * Trả về một số. Ví dụ calculate("0", "0", "+") → 0.
 * Gợi ý: lấy cặp số từ validateInput(), chọn hàm bằng switch hoặc if/else.
 * Ném Error cho toán tử lạ. Dùng console.log() để quan sát dữ liệu khi gỡ lỗi.
 */
// TODO — Bổ sung kiểu tham số và kiểu trả về cho calculate().
function calculate(a, b, operator) {
    throw new Error("Chưa triển khai calculate(). Hãy mở file Calculator và hoàn thành các TODO.");
}
