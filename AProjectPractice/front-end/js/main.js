import { CATEGORY_FILTERS, CATEGORY_LABELS, DRINK_DESCRIPTIONS, FALLBACK_MENU, formatVnd, } from './menu-data.js';
import { fetchMenu } from './menu-service.js';
import { dispatchAddToCart } from './cart-bridge.js';
import { mountCartDrawer } from './cart-module.js';
import { getFlavorTheme } from './drink-art.js';
import { mountThemeToggle } from './lucian-theme-toggle.js';
import { mountSlidingCategoryTabs } from './lucian-category-tabs.js';
import { createLucianToastDeck } from './lucian-toast.js';
import { createLucianEmptyState, createLucianErrorState } from './lucian-states.js';
const state = {
    query: '',
    category: '',
    items: [],
    catalog: [...FALLBACK_MENU],
    spotlightDrinkId: FALLBACK_MENU[0].id,
    spotlightQty: 1,
    status: 'loading',
    errorMessage: '',
    lastRequestUrl: '/api/menu',
    simulateError: new URLSearchParams(window.location.search).get('simulateError') === '1',
};
let activeController = null;
let searchDebounceId = null;
let hasLoadedOnce = false;
const addFeedbackTimers = new Map();
function requireEl(selector) {
    const element = document.querySelector(selector);
    if (!element) {
        throw new Error(`Không tìm thấy phần tử bắt buộc: ${selector}`);
    }
    return element;
}
const themeToggleSlot = requireEl('#theme-toggle-slot');
const openCartBtn = requireEl('#open-cart-btn');
const footerOpenCartBtn = requireEl('#footer-open-cart');
const cartBackdrop = requireEl('#cart-backdrop');
const cartDrawer = requireEl('#cart-drawer');
const searchForm = requireEl('#menu-search-form');
const searchInput = requireEl('#menu-search-input');
const clearSearchBtn = requireEl('#clear-search-btn');
const filterGroup = requireEl('#category-filter-group');
const resultsSummary = requireEl('#results-summary');
const menuRegion = requireEl('#menu-region');
const carouselPrevBtn = requireEl('#carousel-prev');
const carouselNextBtn = requireEl('#carousel-next');
const spotlightSection = requireEl('#chon-nhanh');
const footerWaveWrap = requireEl('.footer-wave-wrap');
const spotlightPhoto = requireEl('#spotlight-photo');
const spotlightBadge = requireEl('#spotlight-badge');
const spotlightCategory = requireEl('#spotlight-category');
const spotlightTitle = requireEl('#spotlight-title');
const spotlightDesc = requireEl('#spotlight-desc');
const spotlightFlavorName = requireEl('#spotlight-flavor-name');
const spotlightSwatches = requireEl('#spotlight-swatches');
const spotlightQtyPills = requireEl('#spotlight-qty-pills');
const spotlightAddBtn = requireEl('#spotlight-add-btn');
const spotlightTotalPrice = requireEl('#spotlight-total-price');
const cartCounterBadge = requireEl('#cart-counter-badge');
const toastDock = requireEl('#toast-dock');
mountThemeToggle(themeToggleSlot);
const toastDeck = createLucianToastDeck(toastDock);
const cartController = mountCartDrawer(openCartBtn, cartBackdrop, cartDrawer, {
    onChange: () => {
        updateCartIndicators();
        syncCardCounts();
    },
    onOrderSuccess: (receipt) => {
        toastDeck.push({
            message: `Đã đặt ${receipt.orderId} · ${formatVnd(receipt.total)}`,
        });
    },
});
const categoryTabs = mountSlidingCategoryTabs(filterGroup, CATEGORY_FILTERS, state.category, (nextCategory) => {
    state.category = nextCategory;
    void loadMenu();
}, 'menu-region');
function isDarkModeActive() {
    const explicit = document.documentElement.dataset.theme;
    if (explicit === 'dark')
        return true;
    if (explicit === 'light')
        return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
}
function getSpotlightDrink() {
    return (state.catalog.find((drink) => drink.id === state.spotlightDrinkId) ??
        state.catalog[0] ??
        FALLBACK_MENU[0]);
}
function applySpotlightBackground() {
    const drink = getSpotlightDrink();
    const theme = getFlavorTheme(drink.id, drink.category);
    const bgColor = isDarkModeActive() ? theme.spotlightBgDark : theme.spotlightBgLight;
    spotlightSection.style.setProperty('--spotlight-bg-active', bgColor);
    footerWaveWrap.style.setProperty('--spotlight-bg-active', bgColor);
}
function renderSpotlight() {
    const drink = getSpotlightDrink();
    const theme = getFlavorTheme(drink.id, drink.category);
    const totalText = formatVnd(drink.price * state.spotlightQty);
    const categoryText = CATEGORY_LABELS[drink.category];
    applySpotlightBackground();
    spotlightPhoto.src = theme.imageSrc;
    spotlightPhoto.alt = `Ảnh chụp thật ${drink.name}`;
    spotlightBadge.textContent = theme.badgeText;
    spotlightBadge.className = `sticker-badge tone-${theme.badgeTone} spotlight-sticker`;
    spotlightCategory.textContent = categoryText;
    spotlightTitle.textContent = drink.name;
    spotlightDesc.textContent = DRINK_DESCRIPTIONS[drink.id] ?? theme.tastingNote;
    spotlightFlavorName.textContent = drink.name;
    spotlightTotalPrice.textContent = totalText;
    spotlightAddBtn.setAttribute('aria-label', `Thêm ${state.spotlightQty} ly ${drink.name} (${totalText}) vào giỏ`);
    spotlightSwatches.querySelectorAll('.flavor-swatch').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.drinkId === drink.id));
    });
    spotlightQtyPills.querySelectorAll('.qty-pill').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(Number(btn.dataset.spotlightQty) === state.spotlightQty));
    });
}
function renderSpotlightSwatches() {
    spotlightSwatches.replaceChildren();
    for (const drink of state.catalog) {
        const theme = getFlavorTheme(drink.id, drink.category);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'flavor-swatch';
        btn.dataset.drinkId = drink.id;
        btn.title = `${drink.name} — ${formatVnd(drink.price)}`;
        btn.setAttribute('aria-label', `Chọn hương vị ${drink.name}`);
        btn.setAttribute('aria-pressed', String(drink.id === state.spotlightDrinkId));
        const thumb = document.createElement('img');
        thumb.src = theme.imageSrc;
        thumb.alt = '';
        thumb.width = 48;
        thumb.height = 48;
        thumb.loading = 'lazy';
        btn.append(thumb);
        btn.addEventListener('click', () => {
            if (state.spotlightDrinkId === drink.id)
                return;
            state.spotlightDrinkId = drink.id;
            renderSpotlight();
        });
        spotlightSwatches.append(btn);
    }
}
function updateClearButtonVisibility() {
    clearSearchBtn.hidden = searchInput.value.length === 0;
}
function getActiveCarouselTrack() {
    return menuRegion.querySelector('.menu-carousel-track');
}
function updateCarouselArrows() {
    const track = getActiveCarouselTrack();
    if (!track || state.status !== 'ready') {
        carouselPrevBtn.hidden = true;
        carouselNextBtn.hidden = true;
        return;
    }
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const canScroll = maxScroll > 8;
    track.classList.toggle('is-centered', !canScroll);
    carouselPrevBtn.hidden = !canScroll;
    carouselNextBtn.hidden = !canScroll;
    if (!canScroll)
        return;
    carouselPrevBtn.disabled = track.scrollLeft <= 6;
    carouselNextBtn.disabled = track.scrollLeft >= maxScroll - 6;
}
function scrollCarouselBy(direction) {
    const track = getActiveCarouselTrack();
    if (!track)
        return;
    const firstCard = track.querySelector('.drink-card');
    const step = firstCard ? firstCard.offsetWidth + 24 : 332;
    track.scrollBy({ left: direction * step, behavior: 'smooth' });
}
function bindTrackInteractions(track) {
    track.addEventListener('scroll', updateCarouselArrows, { passive: true });
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startScrollLeft = 0;
    track.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'mouse' || event.button !== 0)
            return;
        const target = event.target;
        if (target?.closest('button, a, input'))
            return;
        dragging = true;
        moved = false;
        startX = event.clientX;
        startScrollLeft = track.scrollLeft;
        track.classList.add('is-dragging');
    });
    track.addEventListener('pointermove', (event) => {
        if (!dragging)
            return;
        const delta = event.clientX - startX;
        if (Math.abs(delta) > 5)
            moved = true;
        track.scrollLeft = startScrollLeft - delta;
    });
    const endDrag = () => {
        if (!dragging)
            return;
        dragging = false;
        track.classList.remove('is-dragging');
        if (moved) {
            window.setTimeout(() => {
                moved = false;
            }, 0);
        }
    };
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointerleave', endDrag);
    track.addEventListener('pointercancel', endDrag);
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
            : `Lướt ngang để xem đủ ${count} hương vị pha tươi mỗi ngày.`;
}
function renderLoadingState() {
    menuRegion.setAttribute('aria-busy', 'true');
    carouselPrevBtn.hidden = true;
    carouselNextBtn.hidden = true;
    const track = document.createElement('div');
    track.className = 'menu-carousel-track';
    track.setAttribute('aria-label', 'Đang tải thực đơn');
    for (let i = 0; i < 4; i += 1) {
        const skeleton = document.createElement('div');
        skeleton.className = 'drink-card skeleton-card';
        skeleton.setAttribute('aria-hidden', 'true');
        skeleton.innerHTML = `
      <div class="skeleton-box skeleton-square"></div>
      <div class="skeleton-box skeleton-meta"></div>
      <div class="skeleton-box skeleton-title"></div>
      <div class="skeleton-box skeleton-btn"></div>
    `;
        track.append(skeleton);
    }
    menuRegion.replaceChildren(track);
}
function renderEmptyState() {
    menuRegion.setAttribute('aria-busy', 'false');
    carouselPrevBtn.hidden = true;
    carouselNextBtn.hidden = true;
    const wrap = document.createElement('div');
    wrap.className = 'container';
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
    wrap.append(emptyCard);
    menuRegion.replaceChildren(wrap);
}
function renderErrorState() {
    menuRegion.setAttribute('aria-busy', 'false');
    carouselPrevBtn.hidden = true;
    carouselNextBtn.hidden = true;
    const wrap = document.createElement('div');
    wrap.className = 'container';
    const errorCard = createLucianErrorState({
        requestUrl: state.lastRequestUrl,
        errorMessage: state.errorMessage,
        onRetry: () => {
            state.simulateError = false;
            void loadMenu();
        },
    });
    wrap.append(errorCard);
    menuRegion.replaceChildren(wrap);
}
function updateCartIndicators() {
    const total = cartController.getTotalQuantity();
    cartCounterBadge.textContent = String(total);
    openCartBtn.setAttribute('aria-label', `Mở giỏ hàng, hiện có ${total} ly`);
}
function syncCardCounts() {
    menuRegion.querySelectorAll('.btn-add-cart').forEach((btn) => {
        const id = btn.dataset.itemId ?? '';
        const count = cartController.getItemQuantity(id);
        const countEl = btn.querySelector('.add-btn-count');
        if (countEl) {
            countEl.textContent = String(count);
            countEl.hidden = count === 0;
        }
    });
}
function triggerAddToCart(drink, quantity = 1, cardButton) {
    for (let i = 0; i < quantity; i += 1) {
        dispatchAddToCart(drink.id);
    }
    const itemCount = cartController.getItemQuantity(drink.id);
    updateCartIndicators();
    syncCardCounts();
    if (cardButton) {
        const labelEl = cardButton.querySelector('.add-btn-label');
        if (labelEl) {
            labelEl.textContent = 'Đã thêm vào giỏ';
        }
        cardButton.classList.add('is-added');
        const prevTimer = addFeedbackTimers.get(drink.id);
        if (prevTimer !== undefined) {
            window.clearTimeout(prevTimer);
        }
        const nextTimer = window.setTimeout(() => {
            addFeedbackTimers.delete(drink.id);
            if (labelEl) {
                labelEl.textContent = 'Thêm vào giỏ';
            }
            cardButton.classList.remove('is-added');
        }, 900);
        addFeedbackTimers.set(drink.id, nextTimer);
    }
    toastDeck.push({
        message: `Đã thêm ${drink.name} (${itemCount} ly)`,
        undoneMessage: `Đã hoàn tác ${drink.name}`,
        onUndo: () => {
            for (let i = 0; i < quantity; i += 1) {
                cartController.decrementItem(drink.id);
            }
        },
    });
}
function renderDrinkCarousel() {
    menuRegion.setAttribute('aria-busy', 'false');
    const track = document.createElement('div');
    track.className = 'menu-carousel-track';
    track.setAttribute('aria-label', 'Danh sách đồ uống lướt ngang');
    for (const drink of state.items) {
        const flavor = getFlavorTheme(drink.id, drink.category);
        const card = document.createElement('article');
        card.className = 'drink-card';
        card.dataset.drinkId = drink.id;
        const media = document.createElement('div');
        media.className = 'drink-media';
        const sticker = document.createElement('span');
        sticker.className = `card-sticker tone-${flavor.badgeTone}`;
        sticker.textContent = flavor.badgeText;
        const photo = document.createElement('img');
        photo.className = 'drink-photo';
        photo.src = flavor.cutoutSrc;
        photo.alt = `Ly ${drink.name} không nền`;
        photo.width = 680;
        photo.height = 680;
        photo.loading = 'lazy';
        photo.draggable = false;
        media.append(sticker, photo);
        const body = document.createElement('div');
        body.className = 'drink-body';
        const metaLine = document.createElement('span');
        metaLine.className = 'drink-meta-line';
        metaLine.textContent = `${CATEGORY_LABELS[drink.category]} · ${formatVnd(drink.price)}`;
        const title = document.createElement('h3');
        title.className = 'drink-title';
        title.textContent = drink.name;
        const description = document.createElement('p');
        description.className = 'drink-desc';
        description.textContent = DRINK_DESCRIPTIONS[drink.id] ?? flavor.tastingNote;
        const addButton = document.createElement('button');
        addButton.type = 'button';
        addButton.className = 'btn-add-cart';
        addButton.dataset.itemId = drink.id;
        addButton.setAttribute('aria-label', `Thêm ${drink.name} vào giỏ`);
        const plusIcon = document.createElement('span');
        plusIcon.className = 'add-btn-icon';
        plusIcon.innerHTML = `
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M5 12h14"></path>
        <path d="M12 5v14"></path>
      </svg>
    `;
        const labelSpan = document.createElement('span');
        labelSpan.className = 'add-btn-label';
        labelSpan.textContent = 'Thêm vào giỏ';
        const existingCount = cartController.getItemQuantity(drink.id);
        const countBadge = document.createElement('span');
        countBadge.className = 'add-btn-count';
        countBadge.textContent = String(existingCount);
        countBadge.hidden = existingCount === 0;
        addButton.append(plusIcon, labelSpan, countBadge);
        addButton.addEventListener('click', () => triggerAddToCart(drink, 1, addButton));
        body.append(metaLine, title, description, addButton);
        card.append(media, body);
        track.append(card);
    }
    bindTrackInteractions(track);
    menuRegion.replaceChildren(track);
    window.requestAnimationFrame(updateCarouselArrows);
}
function render() {
    renderSummary();
    if (state.status === 'loading') {
        renderLoadingState();
    }
    else if (state.status === 'error') {
        menuRegion.classList.remove('is-refreshing');
        renderErrorState();
    }
    else if (state.status === 'empty') {
        menuRegion.classList.remove('is-refreshing');
        renderEmptyState();
    }
    else {
        menuRegion.classList.remove('is-refreshing');
        renderDrinkCarousel();
    }
}
async function loadMenu() {
    if (activeController) {
        activeController.abort();
    }
    const controller = new AbortController();
    activeController = controller;
    const shouldShowSkeleton = !hasLoadedOnce || state.status === 'error';
    state.errorMessage = '';
    if (shouldShowSkeleton) {
        state.status = 'loading';
        render();
    }
    else {
        menuRegion.setAttribute('aria-busy', 'true');
        menuRegion.classList.add('is-refreshing');
        resultsSummary.textContent = 'Đang cập nhật thực đơn…';
    }
    try {
        const result = await fetchMenu(state.query, state.category, {
            signal: controller.signal,
            allowFallback: true,
            simulateError: state.simulateError,
        });
        if (controller.signal.aborted)
            return;
        hasLoadedOnce = true;
        state.items = result.items;
        state.lastRequestUrl = result.requestUrl;
        cartController.registerDrinks(result.items);
        if (!state.query.trim() && !state.category && result.items.length > 0) {
            state.catalog = [...result.items];
            renderSpotlightSwatches();
            renderSpotlight();
        }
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
    carouselPrevBtn.addEventListener('click', () => scrollCarouselBy(-1));
    carouselNextBtn.addEventListener('click', () => scrollCarouselBy(1));
    window.addEventListener('resize', updateCarouselArrows, { passive: true });
    footerOpenCartBtn.addEventListener('click', () => {
        cartController.openDrawer();
    });
    document.querySelectorAll('[data-filter-jump]').forEach((el) => {
        el.addEventListener('click', (event) => {
            event.preventDefault();
            const targetCategory = (el.dataset.filterJump ?? '');
            state.category = targetCategory;
            state.query = '';
            searchInput.value = '';
            updateClearButtonVisibility();
            categoryTabs.setActive(targetCategory, true);
            void loadMenu();
            document.querySelector('#thuc-don')?.scrollIntoView({ behavior: 'smooth' });
        });
    });
    spotlightQtyPills.querySelectorAll('.qty-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
            const qty = Number(btn.dataset.spotlightQty) || 1;
            state.spotlightQty = qty;
            renderSpotlight();
        });
    });
    spotlightAddBtn.addEventListener('click', () => {
        const drink = getSpotlightDrink();
        const matchingCardBtn = menuRegion.querySelector(`.btn-add-cart[data-item-id="${drink.id}"]`) ??
            undefined;
        triggerAddToCart(drink, state.spotlightQty, matchingCardBtn);
    });
    const themeObserver = new MutationObserver(() => {
        applySpotlightBackground();
    });
    themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
    });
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
}
renderSpotlightSwatches();
renderSpotlight();
updateClearButtonVisibility();
updateCartIndicators();
bindEvents();
void loadMenu();
