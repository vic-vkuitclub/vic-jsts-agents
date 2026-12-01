import { CATEGORY_FILTERS, CATEGORY_LABELS, DRINK_DESCRIPTIONS, formatVnd, } from './menu-data.js';
import { fetchMenu } from './menu-service.js';
import { dispatchAddToCart, getDispatchHistory, getItemDispatchedCount, getTotalDispatchedCount, resetCartBridgeState, undoLocalMockAdd, } from './cart-bridge.js';
import { createDrinkIllustration } from './drink-art.js';
import { mountThemeToggle } from './lucian-theme-toggle.js';
import { mountSlidingCategoryTabs } from './lucian-category-tabs.js';
import { createLucianToastDeck } from './lucian-toast.js';
import { createLucianEmptyState, createLucianErrorState } from './lucian-states.js';
const state = {
    query: '',
    category: '',
    items: [],
    status: 'loading',
    errorMessage: '',
    source: null,
    lastRequestUrl: '/api/menu',
    simulateError: new URLSearchParams(window.location.search).get('simulateError') === '1',
    allowFallback: true,
};
let activeController = null;
let searchDebounceId = null;
const addFeedbackTimers = new Map();
function requireEl(selector) {
    const element = document.querySelector(selector);
    if (!element) {
        throw new Error(`Không tìm thấy phần tử bắt buộc: ${selector}`);
    }
    return element;
}
const themeToggleSlot = requireEl('#theme-toggle-slot');
const searchForm = requireEl('#menu-search-form');
const searchInput = requireEl('#menu-search-input');
const clearSearchBtn = requireEl('#clear-search-btn');
const filterGroup = requireEl('#category-filter-group');
const resultsSummary = requireEl('#results-summary');
const menuRegion = requireEl('#menu-region');
const cartCounterBadge = requireEl('#cart-counter-badge');
const toastDock = requireEl('#toast-dock');
const qaSourceEl = requireEl('#qa-source');
const qaUrlEl = requireEl('#qa-request-url');
const qaSimulateErrorCheckbox = requireEl('#qa-simulate-error');
const qaStrictApiCheckbox = requireEl('#qa-strict-api');
const qaResetCartLogBtn = requireEl('#qa-reset-cart-log');
const qaCartLogList = requireEl('#qa-cart-log');
mountThemeToggle(themeToggleSlot);
const toastDeck = createLucianToastDeck(toastDock);
const categoryTabs = mountSlidingCategoryTabs(filterGroup, CATEGORY_FILTERS, state.category, (nextCategory) => {
    state.category = nextCategory;
    void loadMenu();
}, 'menu-region');
function updateClearButtonVisibility() {
    clearSearchBtn.hidden = searchInput.value.length === 0;
}
function renderSummary() {
    if (state.status === 'loading') {
        resultsSummary.textContent = 'Đang tải danh sách đồ uống…';
        return;
    }
    if (state.status === 'error') {
        resultsSummary.textContent = 'Không thể tải danh sách món.';
        return;
    }
    const count = state.items.length;
    const parts = [];
    if (state.category) {
        parts.push(`nhóm ${CATEGORY_LABELS[state.category]}`);
    }
    if (state.query.trim()) {
        parts.push(`từ khóa “${state.query.trim()}”`);
    }
    if (count === 0) {
        resultsSummary.textContent =
            parts.length > 0
                ? `Không có món nào khớp ${parts.join(' và ')}.`
                : 'Hiện chưa có món trong thực đơn.';
        return;
    }
    resultsSummary.textContent =
        parts.length > 0
            ? `Tìm thấy ${count} món với ${parts.join(' và ')}.`
            : `Đang hiển thị toàn bộ ${count} món trong thực đơn.`;
}
function renderLoadingState() {
    menuRegion.setAttribute('aria-busy', 'true');
    const grid = document.createElement('div');
    grid.className = 'menu-grid';
    grid.setAttribute('aria-label', 'Đang tải thực đơn');
    for (let i = 0; i < 6; i += 1) {
        const skeleton = document.createElement('div');
        skeleton.className = 'drink-card skeleton-card';
        skeleton.setAttribute('aria-hidden', 'true');
        skeleton.innerHTML = `
      <div class="skeleton-box skeleton-art"></div>
      <div class="skeleton-body">
        <div class="skeleton-box skeleton-tag"></div>
        <div class="skeleton-box skeleton-title"></div>
        <div class="skeleton-box skeleton-desc"></div>
        <div class="skeleton-footer">
          <div class="skeleton-box skeleton-price"></div>
          <div class="skeleton-box skeleton-btn"></div>
        </div>
      </div>
    `;
        grid.append(skeleton);
    }
    menuRegion.replaceChildren(grid);
}
function renderEmptyState() {
    menuRegion.setAttribute('aria-busy', 'false');
    const emptyCard = createLucianEmptyState({
        query: state.query,
        category: state.category,
        onDropCategory: () => {
            state.category = '';
            categoryTabs.setActive('', true);
            void loadMenu();
        },
        onApplyQuery: (suggestedQuery) => {
            state.query = suggestedQuery;
            state.category = '';
            searchInput.value = suggestedQuery;
            updateClearButtonVisibility();
            categoryTabs.setActive('', true);
            void loadMenu();
            searchInput.focus();
        },
        onResetAll: resetFilters,
    });
    menuRegion.replaceChildren(emptyCard);
}
function renderErrorState() {
    menuRegion.setAttribute('aria-busy', 'false');
    const errorCard = createLucianErrorState({
        requestUrl: state.lastRequestUrl,
        errorMessage: state.errorMessage,
        onRetry: () => {
            if (state.simulateError) {
                state.simulateError = false;
                qaSimulateErrorCheckbox.checked = false;
            }
            void loadMenu();
        },
    });
    menuRegion.replaceChildren(errorCard);
}
function updateCartIndicators() {
    const total = getTotalDispatchedCount();
    cartCounterBadge.textContent = String(total);
    cartCounterBadge.setAttribute('aria-label', `Đã gửi ${total} món vào giỏ hàng`);
    qaCartLogList.replaceChildren();
    const history = getDispatchHistory();
    if (history.length === 0) {
        const emptyItem = document.createElement('li');
        emptyItem.className = 'qa-log-empty';
        emptyItem.textContent = 'Chưa có lượt gọi addToCart(itemId).';
        qaCartLogList.append(emptyItem);
        return;
    }
    for (const entry of history) {
        const li = document.createElement('li');
        const modeLabel = entry.handledBy === 'team2-global' ? 'Team 2' : 'Mock cục bộ';
        li.textContent = `${entry.timestamp} — addToCart("${entry.itemId}") [${modeLabel}]`;
        qaCartLogList.append(li);
    }
}
function syncCardCounts() {
    menuRegion.querySelectorAll('.btn-add-cart').forEach((btn) => {
        const id = btn.dataset.itemId ?? '';
        const count = getItemDispatchedCount(id);
        const countEl = btn.querySelector('.add-btn-count');
        if (countEl) {
            countEl.textContent = String(count);
            countEl.hidden = count === 0;
        }
    });
}
function updateQaStatus() {
    qaUrlEl.textContent = state.lastRequestUrl;
    if (state.status === 'error') {
        qaSourceEl.textContent = 'Lỗi tải dữ liệu';
    }
    else if (state.source === 'api') {
        qaSourceEl.textContent = 'Backend API thật (GET /api/menu)';
    }
    else if (state.source === 'fallback') {
        qaSourceEl.textContent = 'Dữ liệu mẫu cục bộ (menu.ts — 6 món)';
    }
    else {
        qaSourceEl.textContent = 'Đang kiểm tra…';
    }
}
function handleAddToCartClick(drink, button) {
    const { entry, itemCount } = dispatchAddToCart(drink.id);
    updateCartIndicators();
    const labelEl = button.querySelector('.add-btn-label');
    const countEl = button.querySelector('.add-btn-count');
    if (labelEl) {
        labelEl.textContent = 'Đã thêm vào giỏ';
    }
    if (countEl) {
        countEl.textContent = String(itemCount);
        countEl.hidden = false;
    }
    button.classList.add('is-added');
    // Hủy timer cũ trước khi tạo mới (cancellable-state-transitions) để bấm nhanh liên tục không bị nhấp nháy.
    const prevTimer = addFeedbackTimers.get(drink.id);
    if (prevTimer !== undefined) {
        window.clearTimeout(prevTimer);
    }
    const nextTimer = window.setTimeout(() => {
        addFeedbackTimers.delete(drink.id);
        if (labelEl) {
            labelEl.textContent = 'Thêm vào giỏ';
        }
        button.classList.remove('is-added');
    }, 900);
    addFeedbackTimers.set(drink.id, nextTimer);
    toastDeck.push({
        message: `Đã thêm ${drink.name} (${itemCount} ly)`,
        undoneMessage: `Đã hoàn tác ${drink.name}`,
        onUndo: entry.handledBy === 'local-mock'
            ? () => {
                if (undoLocalMockAdd(drink.id)) {
                    updateCartIndicators();
                    syncCardCounts();
                }
            }
            : undefined,
    });
}
function renderDrinkCards() {
    menuRegion.setAttribute('aria-busy', 'false');
    const grid = document.createElement('div');
    grid.className = 'menu-grid';
    for (const drink of state.items) {
        const card = document.createElement('article');
        card.className = 'drink-card';
        card.dataset.drinkId = drink.id;
        const artWrap = document.createElement('div');
        artWrap.className = 'drink-art';
        artWrap.innerHTML = createDrinkIllustration(drink.id, drink.category);
        const body = document.createElement('div');
        body.className = 'drink-body';
        const metaRow = document.createElement('div');
        metaRow.className = 'drink-meta';
        const categoryBadge = document.createElement('span');
        categoryBadge.className = `category-tag tag-${drink.category}`;
        categoryBadge.textContent = CATEGORY_LABELS[drink.category];
        const priceEl = document.createElement('span');
        priceEl.className = 'drink-price';
        priceEl.textContent = formatVnd(drink.price);
        metaRow.append(categoryBadge, priceEl);
        const title = document.createElement('h3');
        title.className = 'drink-title';
        title.textContent = drink.name;
        const description = document.createElement('p');
        description.className = 'drink-desc';
        description.textContent =
            DRINK_DESCRIPTIONS[drink.id] ?? 'Pha chế tươi mới theo công thức chuẩn của quầy đồ uống VIC.';
        const addButton = document.createElement('button');
        addButton.type = 'button';
        addButton.className = 'btn-add-cart';
        addButton.dataset.itemId = drink.id;
        addButton.setAttribute('aria-label', `Thêm ${drink.name} vào giỏ`);
        const plusIcon = document.createElement('span');
        plusIcon.className = 'add-btn-icon';
        plusIcon.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M5 12h14"></path>
        <path d="M12 5v14"></path>
      </svg>
    `;
        const labelSpan = document.createElement('span');
        labelSpan.className = 'add-btn-label';
        labelSpan.textContent = 'Thêm vào giỏ';
        const existingCount = getItemDispatchedCount(drink.id);
        const countBadge = document.createElement('span');
        countBadge.className = 'add-btn-count';
        countBadge.textContent = String(existingCount);
        countBadge.hidden = existingCount === 0;
        addButton.append(plusIcon, labelSpan, countBadge);
        addButton.addEventListener('click', () => handleAddToCartClick(drink, addButton));
        body.append(metaRow, title, description, addButton);
        card.append(artWrap, body);
        grid.append(card);
    }
    menuRegion.replaceChildren(grid);
}
function render() {
    renderSummary();
    updateQaStatus();
    if (state.status === 'loading') {
        renderLoadingState();
    }
    else if (state.status === 'error') {
        renderErrorState();
    }
    else if (state.status === 'empty') {
        renderEmptyState();
    }
    else {
        renderDrinkCards();
    }
}
async function loadMenu() {
    if (activeController) {
        activeController.abort();
    }
    const controller = new AbortController();
    activeController = controller;
    state.status = 'loading';
    state.errorMessage = '';
    render();
    try {
        const result = await fetchMenu(state.query, state.category, {
            signal: controller.signal,
            allowFallback: state.allowFallback,
            simulateError: state.simulateError,
        });
        if (controller.signal.aborted)
            return;
        state.items = result.items;
        state.source = result.source;
        state.lastRequestUrl = result.requestUrl;
        state.status = result.items.length > 0 ? 'ready' : 'empty';
        render();
    }
    catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
            return;
        }
        state.items = [];
        state.status = 'error';
        state.errorMessage =
            error instanceof Error ? error.message : 'Không thể tải danh sách món từ máy chủ.';
        render();
    }
}
function resetFilters() {
    if (searchDebounceId !== null) {
        window.clearTimeout(searchDebounceId);
        searchDebounceId = null;
    }
    state.query = '';
    state.category = '';
    searchInput.value = '';
    updateClearButtonVisibility();
    categoryTabs.setActive('', true);
    void loadMenu();
    searchInput.focus();
}
function bindEvents() {
    searchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (searchDebounceId !== null) {
            window.clearTimeout(searchDebounceId);
            searchDebounceId = null;
        }
        state.query = searchInput.value;
        updateClearButtonVisibility();
        void loadMenu();
    });
    searchInput.addEventListener('input', () => {
        updateClearButtonVisibility();
        if (searchDebounceId !== null) {
            window.clearTimeout(searchDebounceId);
        }
        searchDebounceId = window.setTimeout(() => {
            searchDebounceId = null;
            state.query = searchInput.value;
            void loadMenu();
        }, 180);
    });
    clearSearchBtn.addEventListener('click', () => {
        if (searchDebounceId !== null) {
            window.clearTimeout(searchDebounceId);
            searchDebounceId = null;
        }
        searchInput.value = '';
        state.query = '';
        updateClearButtonVisibility();
        void loadMenu();
        searchInput.focus();
    });
    document.querySelectorAll('[data-quick-category]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const targetCategory = (btn.dataset.quickCategory ?? '');
            state.category = targetCategory;
            categoryTabs.setActive(targetCategory, true);
            void loadMenu();
            document.querySelector('#thuc-don')?.scrollIntoView({ behavior: 'smooth' });
        });
    });
    qaSimulateErrorCheckbox.checked = state.simulateError;
    qaSimulateErrorCheckbox.addEventListener('change', () => {
        state.simulateError = qaSimulateErrorCheckbox.checked;
        void loadMenu();
    });
    qaStrictApiCheckbox.addEventListener('change', () => {
        state.allowFallback = !qaStrictApiCheckbox.checked;
        void loadMenu();
    });
    qaResetCartLogBtn.addEventListener('click', () => {
        resetCartBridgeState();
        updateCartIndicators();
        syncCardCounts();
        toastDeck.push({ message: 'Đã xóa nhật ký kiểm thử addToCart' });
    });
}
updateClearButtonVisibility();
updateCartIndicators();
bindEvents();
void loadMenu();
