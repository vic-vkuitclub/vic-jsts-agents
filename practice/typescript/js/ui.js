"use strict";

const calculatorForm = document.querySelector("#calculator");
const firstInput = document.querySelector("#number-a");
const secondInput = document.querySelector("#number-b");
const result = document.querySelector("#result");
const error = document.querySelector("#error");

function clearFeedback() {
    result.textContent = "—";
    error.textContent = "";
}

calculatorForm.addEventListener("submit", (event) => {
    event.preventDefault();
    clearFeedback();

    const operator = event.submitter?.value ?? "+";
    try {
        const value = calculate(firstInput.value, secondInput.value, operator);
        result.textContent = String(value);
    } catch (problem) {
        error.textContent = problem instanceof Error
            ? problem.message
            : "Không thể tính kết quả. Hãy kiểm tra lại bài làm.";
    }
});

calculatorForm.addEventListener("input", clearFeedback);

calculatorForm.addEventListener("reset", () => {
    clearFeedback();
    firstInput.focus();
});
