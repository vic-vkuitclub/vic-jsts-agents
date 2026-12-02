import { FALLBACK_MENU, formatVnd } from './menu-data.js';
import { submitOrder } from './order-service.js';
export function mountCartDrawer(triggerBtn, backdropEl, drawerEl, callbacks) {
    const catalog = new Map();
    for (const drink of FALLBACK_MENU) {
        catalog.set(drink.id, drink);
    }
    const quantities = new Map();
    const recentOrders = [];
    let latestReceipt = null;
    let errorMessage = '';
    let isSubmitting = false;
    let isOpen = false;
    const closeBtn = drawerEl.querySelector('#close-cart-btn');
    const bodyEl = drawerEl.querySelector('#cart-drawer-body');
    const footerEl = drawerEl.querySelector('#cart-drawer-footer');
    function getLines() {
        const lines = [];
        for (const [itemId, quantity] of quantities.entries()) {
            if (quantity <= 0)
                continue;
            const drink = catalog.get(itemId);
            if (drink) {
                lines.push({ drink, quantity });
            }
        }
        return lines;
    }
    function getTotalQuantity() {
        let total = 0;
        for (const qty of quantities.values()) {
            total += qty;
        }
        return total;
    }
    function getEstimatedTotal(lines) {
        return lines.reduce((sum, line) => sum + line.drink.price * line.quantity, 0);
    }
    function openDrawer() {
        if (isOpen)
            return;
        isOpen = true;
        backdropEl.hidden = false;
        drawerEl.hidden = false;
        triggerBtn.setAttribute('aria-expanded', 'true');
        document.body.classList.add('drawer-open');
        renderDrawer();
        window.requestAnimationFrame(() => {
            closeBtn?.focus();
        });
    }
    function closeDrawer() {
        if (!isOpen)
            return;
        isOpen = false;
        backdropEl.hidden = true;
        drawerEl.hidden = true;
        triggerBtn.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('drawer-open');
        triggerBtn.focus();
    }
    async function handleSubmitOrder() {
        if (isSubmitting)
            return;
        const lines = getLines();
        const orderItems = lines.map((line) => ({
            itemId: line.drink.id,
            quantity: line.quantity,
        }));
        isSubmitting = true;
        errorMessage = '';
        renderDrawer();
        try {
            const receipt = await submitOrder(orderItems);
            const record = {
                receipt,
                lines: lines.map((line) => ({ drink: line.drink, quantity: line.quantity })),
                createdAt: new Date().toLocaleTimeString('vi-VN', { hour12: false }),
            };
            latestReceipt = record;
            recentOrders.unshift(record);
            if (recentOrders.length > 5) {
                recentOrders.pop();
            }
            quantities.clear();
            callbacks.onChange();
            callbacks.onOrderSuccess(receipt);
        }
        catch (error) {
            errorMessage = error instanceof Error ? error.message : 'Đặt đơn thất bại. Hãy thử lại.';
        }
        finally {
            isSubmitting = false;
            renderDrawer();
        }
    }
    function renderRecentOrdersSection() {
        if (recentOrders.length === 0)
            return null;
        const details = document.createElement('details');
        details.className = 'recent-orders';
        if (!latestReceipt && quantities.size === 0) {
            details.open = true;
        }
        const summary = document.createElement('summary');
        summary.textContent = `Đơn đã đặt trong phiên (${recentOrders.length})`;
        const list = document.createElement('ul');
        list.className = 'recent-orders-list';
        for (const order of recentOrders) {
            const li = document.createElement('li');
            const itemsSummary = order.lines.map((l) => `${l.quantity}× ${l.drink.name}`).join(', ');
            li.innerHTML = `<div class="recent-order-top"><strong></strong><span></span></div><small></small>`;
            const codeEl = li.querySelector('strong');
            const totalEl = li.querySelector('span');
            const detailEl = li.querySelector('small');
            if (codeEl)
                codeEl.textContent = `${order.receipt.orderId} · ${order.createdAt}`;
            if (totalEl)
                totalEl.textContent = formatVnd(order.receipt.total);
            if (detailEl)
                detailEl.textContent = itemsSummary;
            list.append(li);
        }
        details.append(summary, list);
        return details;
    }
    function renderDrawer(focusKey) {
        if (!bodyEl || !footerEl)
            return;
        const activeEl = document.activeElement;
        const restoreKey = focusKey ?? (activeEl && drawerEl.contains(activeEl) ? activeEl.dataset.focusKey : undefined);
        const lines = getLines();
        bodyEl.replaceChildren();
        footerEl.replaceChildren();
        const restoreFocus = () => {
            if (!isOpen || !restoreKey)
                return;
            const target = drawerEl.querySelector(`[data-focus-key="${restoreKey}"]`);
            (target ?? closeBtn)?.focus({ preventScroll: true });
        };
        // 1. Hiện phiếu xác nhận đơn thành công khi vừa gọi POST /api/orders -> 201.
        if (latestReceipt && lines.length === 0) {
            const receiptCard = document.createElement('section');
            receiptCard.className = 'receipt-card';
            receiptCard.setAttribute('role', 'status');
            const badge = document.createElement('div');
            badge.className = 'receipt-icon';
            badge.setAttribute('aria-hidden', 'true');
            badge.innerHTML = `
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 6 9 17l-5-5"></path>
        </svg>
      `;
            const title = document.createElement('h3');
            title.textContent = 'Đặt đơn thành công';
            const metaGrid = document.createElement('dl');
            metaGrid.className = 'receipt-meta';
            metaGrid.innerHTML = `
        <div><dt>Mã đơn hàng</dt><dd class="receipt-order-id" id="receipt-order-id"></dd></div>
        <div><dt>Tổng thanh toán</dt><dd class="receipt-total" id="receipt-total"></dd></div>
      `;
            const orderIdEl = metaGrid.querySelector('#receipt-order-id');
            const totalEl = metaGrid.querySelector('#receipt-total');
            if (orderIdEl)
                orderIdEl.textContent = latestReceipt.receipt.orderId;
            if (totalEl)
                totalEl.textContent = formatVnd(latestReceipt.receipt.total);
            const itemsList = document.createElement('ul');
            itemsList.className = 'receipt-items';
            for (const line of latestReceipt.lines) {
                const li = document.createElement('li');
                const left = document.createElement('span');
                left.textContent = `${line.quantity} × ${line.drink.name}`;
                const right = document.createElement('strong');
                right.textContent = formatVnd(line.drink.price * line.quantity);
                li.append(left, right);
                itemsList.append(li);
            }
            const newOrderBtn = document.createElement('button');
            newOrderBtn.type = 'button';
            newOrderBtn.className = 'btn btn-primary receipt-new-btn';
            newOrderBtn.dataset.focusKey = 'new-order';
            newOrderBtn.textContent = 'Đặt đơn mới';
            newOrderBtn.addEventListener('click', () => {
                latestReceipt = null;
                closeDrawer();
            });
            receiptCard.append(badge, title, metaGrid, itemsList, newOrderBtn);
            bodyEl.append(receiptCard);
            const recentSection = renderRecentOrdersSection();
            if (recentSection)
                bodyEl.append(recentSection);
            footerEl.hidden = true;
            restoreFocus();
            return;
        }
        // 2. Thông báo lỗi từ POST /api/orders (nếu có).
        if (errorMessage) {
            const errorBox = document.createElement('div');
            errorBox.className = 'cart-error';
            errorBox.setAttribute('role', 'alert');
            errorBox.textContent = errorMessage;
            bodyEl.append(errorBox);
        }
        // 3. Giỏ hàng trống.
        if (lines.length === 0) {
            const emptyBox = document.createElement('div');
            emptyBox.className = 'cart-empty';
            emptyBox.innerHTML = `
        <div class="cart-empty-icon" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="8" cy="21" r="1"></circle>
            <circle cx="19" cy="21" r="1"></circle>
            <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"></path>
          </svg>
        </div>
        <h3>Giỏ hàng đang trống</h3>
        <p>Chọn đồ uống yêu thích trong thực đơn rồi bấm <strong>Thêm vào giỏ</strong>.</p>
      `;
            const browseBtn = document.createElement('button');
            browseBtn.type = 'button';
            browseBtn.className = 'btn btn-primary';
            browseBtn.textContent = 'Chọn đồ uống';
            browseBtn.addEventListener('click', () => {
                closeDrawer();
                document.querySelector('#thuc-don')?.scrollIntoView({ behavior: 'smooth' });
            });
            emptyBox.append(browseBtn);
            bodyEl.append(emptyBox);
            const recentSection = renderRecentOrdersSection();
            if (recentSection)
                bodyEl.append(recentSection);
            footerEl.hidden = true;
            restoreFocus();
            return;
        }
        // 4. Danh sách món trong giỏ hàng.
        const list = document.createElement('ul');
        list.className = 'cart-items-list';
        for (const line of lines) {
            const item = document.createElement('li');
            item.className = 'cart-item';
            item.dataset.itemId = line.drink.id;
            const info = document.createElement('div');
            info.className = 'cart-item-info';
            const name = document.createElement('strong');
            name.className = 'cart-item-name';
            name.textContent = line.drink.name;
            const unitPrice = document.createElement('span');
            unitPrice.className = 'cart-item-unit';
            unitPrice.textContent = `${formatVnd(line.drink.price)} / ly`;
            info.append(name, unitPrice);
            const lineTotal = document.createElement('span');
            lineTotal.className = 'cart-item-subtotal';
            lineTotal.textContent = formatVnd(line.drink.price * line.quantity);
            const topRow = document.createElement('div');
            topRow.className = 'cart-item-top';
            topRow.append(info, lineTotal);
            const controlsRow = document.createElement('div');
            controlsRow.className = 'cart-item-controls';
            const stepper = document.createElement('div');
            stepper.className = 'qty-stepper';
            stepper.setAttribute('role', 'group');
            stepper.setAttribute('aria-label', `Chỉnh số lượng ${line.drink.name}`);
            const minusBtn = document.createElement('button');
            minusBtn.type = 'button';
            minusBtn.className = 'qty-btn';
            minusBtn.dataset.focusKey = `minus-${line.drink.id}`;
            minusBtn.textContent = '−';
            minusBtn.disabled = isSubmitting;
            minusBtn.setAttribute('aria-label', `Giảm 1 ly ${line.drink.name}`);
            minusBtn.addEventListener('click', () => {
                decrementItem(line.drink.id);
            });
            const qtyValue = document.createElement('span');
            qtyValue.className = 'qty-value';
            qtyValue.textContent = String(line.quantity);
            const plusBtn = document.createElement('button');
            plusBtn.type = 'button';
            plusBtn.className = 'qty-btn';
            plusBtn.dataset.focusKey = `plus-${line.drink.id}`;
            plusBtn.textContent = '+';
            plusBtn.disabled = isSubmitting;
            plusBtn.setAttribute('aria-label', `Tăng 1 ly ${line.drink.name}`);
            plusBtn.addEventListener('click', () => {
                addItem(line.drink.id);
            });
            stepper.append(minusBtn, qtyValue, plusBtn);
            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.className = 'btn-remove-item';
            removeBtn.dataset.focusKey = `remove-${line.drink.id}`;
            removeBtn.textContent = 'Xóa';
            removeBtn.disabled = isSubmitting;
            removeBtn.setAttribute('aria-label', `Xóa ${line.drink.name} khỏi giỏ`);
            removeBtn.addEventListener('click', () => {
                removeItem(line.drink.id);
            });
            controlsRow.append(stepper, removeBtn);
            item.append(topRow, controlsRow);
            list.append(item);
        }
        bodyEl.append(list);
        const recentSection = renderRecentOrdersSection();
        if (recentSection)
            bodyEl.append(recentSection);
        // 5. Phần tổng tiền & nút Đặt đơn ở chân drawer.
        footerEl.hidden = false;
        const summaryRow = document.createElement('div');
        summaryRow.className = 'cart-summary-row';
        const summaryLabel = document.createElement('span');
        summaryLabel.textContent = `Tổng cộng (${getTotalQuantity()} ly)`;
        const summaryAmount = document.createElement('strong');
        summaryAmount.id = 'cart-total-amount';
        summaryAmount.textContent = formatVnd(getEstimatedTotal(lines));
        summaryRow.append(summaryLabel, summaryAmount);
        const note = document.createElement('p');
        note.className = 'cart-summary-note';
        note.textContent = 'Tổng tiền chính thức sẽ được xác nhận ngay khi bạn nhấn Đặt đơn.';
        const actions = document.createElement('div');
        actions.className = 'cart-footer-actions';
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'btn btn-ghost';
        clearBtn.textContent = 'Xóa giỏ';
        clearBtn.disabled = isSubmitting;
        clearBtn.addEventListener('click', () => {
            clear();
        });
        const submitBtn = document.createElement('button');
        submitBtn.type = 'button';
        submitBtn.id = 'place-order-btn';
        submitBtn.dataset.focusKey = 'place-order';
        submitBtn.className = 'btn btn-cta';
        submitBtn.disabled = isSubmitting;
        submitBtn.textContent = isSubmitting ? 'Đang gửi đơn…' : 'Đặt đơn';
        submitBtn.addEventListener('click', () => {
            void handleSubmitOrder();
        });
        actions.append(clearBtn, submitBtn);
        footerEl.append(summaryRow, note, actions);
        restoreFocus();
    }
    function addItem(itemId) {
        if (!catalog.has(itemId)) {
            return 0;
        }
        latestReceipt = null;
        errorMessage = '';
        const nextQty = (quantities.get(itemId) ?? 0) + 1;
        quantities.set(itemId, nextQty);
        if (isOpen)
            renderDrawer();
        callbacks.onChange();
        return nextQty;
    }
    function decrementItem(itemId) {
        const current = quantities.get(itemId) ?? 0;
        if (current <= 0)
            return false;
        errorMessage = '';
        if (current === 1) {
            quantities.delete(itemId);
        }
        else {
            quantities.set(itemId, current - 1);
        }
        if (isOpen)
            renderDrawer();
        callbacks.onChange();
        return true;
    }
    function removeItem(itemId) {
        if (!quantities.has(itemId))
            return;
        errorMessage = '';
        quantities.delete(itemId);
        if (isOpen)
            renderDrawer();
        callbacks.onChange();
    }
    function clear() {
        quantities.clear();
        errorMessage = '';
        if (isOpen)
            renderDrawer();
        callbacks.onChange();
    }
    // Đăng ký hàm toàn cục window.addToCart(itemId) đúng hợp đồng tích hợp docs/API-CONTRACT.md.
    window.addToCart = (itemId) => {
        addItem(itemId);
    };
    triggerBtn.addEventListener('click', () => {
        if (isOpen)
            closeDrawer();
        else
            openDrawer();
    });
    closeBtn?.addEventListener('click', closeDrawer);
    backdropEl.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && isOpen) {
            event.preventDefault();
            closeDrawer();
        }
    });
    renderDrawer();
    return {
        registerDrinks(drinks) {
            for (const drink of drinks) {
                catalog.set(drink.id, drink);
            }
            if (isOpen)
                renderDrawer();
        },
        addItem,
        decrementItem,
        removeItem,
        clear,
        openDrawer,
        closeDrawer,
        getItemQuantity(itemId) {
            return quantities.get(itemId) ?? 0;
        },
        getTotalQuantity,
    };
}
