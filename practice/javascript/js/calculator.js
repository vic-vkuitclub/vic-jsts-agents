"use strict";

/**
 * TODO 01 — Addition
 * Nhận hai số a, b. Trả về tổng. Ví dụ add(10, 20) → 30.
 * Gợi ý: toán tử cộng và return.
 */


function add(a, b) {
   return (a + b);
   
}

/**
 * TODO 02 — Subtraction
 * Nhận hai số a, b. Trả về hiệu a trừ b. Ví dụ subtract(20, 10) → 10.
 * Gợi ý: chú ý thứ tự hai toán hạng.
 */
function subtract(a, b) {
    return (a - b);
}

/**
 * TODO 03 — Multiplication
 * Nhận hai số a, b. Trả về tích. Ví dụ multiply(5, 4) → 20.
 * Gợi ý: thử thêm một số thập phân.
 */
function multiply(a, b) {
    return(a * b);
}

/**
 * TODO 04 — Division
 * Nhận hai số a, b. Trả về thương. Ví dụ divide(20, 4) → 5.
 * Gợi ý: kiểm tra mẫu số trước. divide(10, 0) phải báo lỗi bằng Error.
 */
function divide(a, b) {
    if (b === 0) {
        throw new Error("Không thể chia cho 0.");
    }
    return a / b;
}

/**
 * TODO 05 — Input Validation
 * Nhận hai chuỗi từ ô nhập và trả về cặp số theo thứ tự [A, B].
 * Ví dụ validateInput("2.5", "4") → [2.5, 4].
 * Gợi ý: trim(), Number(), Number.isFinite(). Ném Error nếu chuỗi trống
 * hoặc giá trị không hữu hạn. Thử validateInput("abc", "10").
 */
function validateInput(a, b) {
    // Kiểm tra ô trống trước vì Number("") trả về 0.
    if (a.trim() === "" || b.trim() === "") {
        throw new Error("Hãy nhập đủ hai số.");
    }

    const first = Number(a);
    const second = Number(b);
    if (!Number.isFinite(first) || !Number.isFinite(second)) {
        throw new Error("Hãy nhập hai số hợp lệ và hữu hạn.");
    }

    return [first, second];
}

/**
 * TODO 06 — Calculator Controller
 * Nhận hai chuỗi a, b và chuỗi toán tử "+", "-", "*" hoặc "/".
 * Trả về một số. Ví dụ calculate("0", "0", "+") → 0.
 * Gợi ý: lấy cặp số từ validateInput(), chọn hàm bằng switch hoặc if/else.
 * Ném Error cho toán tử lạ. Dùng console.log() để quan sát dữ liệu khi gỡ lỗi.
 */
function calculate(a, b, operator) {
    // UI gửi chuỗi thô. Các hàm số học chỉ nhận giá trị đã chuyển đổi.
    const [first, second] = validateInput(a, b);

    switch (operator) {
        case "+": return add(first, second);
        case "-": return subtract(first, second);
        case "*": return multiply(first, second);
        case "/": return divide(first, second);
        default: throw new Error("Toán tử không hợp lệ.");
    }
}
