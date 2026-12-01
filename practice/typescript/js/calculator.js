"use strict";
/**
 * TODO 01 — Addition
 * Nhận hai số a, b. Trả về tổng. Ví dụ add(10, 20) → 30.
 */
function add(a, b) {
    return a + b;
}
/**
 * TODO 02 — Subtraction
 * Nhận hai số a, b. Trả về hiệu a trừ b. Ví dụ subtract(20, 10) → 10.
 */
function subtract(a, b) {
    return a - b;
}
/**
 * TODO 03 — Multiplication
 * Nhận hai số a, b. Trả về tích. Ví dụ multiply(5, 4) → 20.
 */
function multiply(a, b) {
    return a * b;
}
/**
 * TODO 04 — Division
 * Nhận hai số a, b. Trả về thương. Ví dụ divide(20, 4) → 5.
 * Kiểm tra mẫu số trước. divide(10, 0) phải báo lỗi bằng Error.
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
 */
function validateInput(a, b) {
    const rawA = a.trim();
    const rawB = b.trim();
    if (rawA === "" || rawB === "") {
        throw new Error("Vui lòng nhập đủ cả hai số.");
    }
    const numA = Number(rawA);
    const numB = Number(rawB);
    if (!Number.isFinite(numA) || !Number.isFinite(numB)) {
        throw new Error("Dữ liệu không hợp lệ. Vui lòng nhập số hữu hạn.");
    }
    return [numA, numB];
}
/**
 * TODO 06 — Calculator Controller
 * Nhận hai chuỗi a, b và chuỗi toán tử "+", "-", "*" hoặc "/".
 * Trả về một số. Ví dụ calculate("0", "0", "+") → 0.
 */
function calculate(a, b, operator) {
    const [numA, numB] = validateInput(a, b);
    switch (operator) {
        case "+":
            return add(numA, numB);
        case "-":
            return subtract(numA, numB);
        case "*":
            return multiply(numA, numB);
        case "/":
            return divide(numA, numB);
        default: {
            const _exhaustive = operator;
            throw new Error(`Toán tử không hợp lệ: ${String(_exhaustive)}`);
        }
    }
}
