import type { CategoryFilter, Drink } from './contracts.js';
import {
  CATEGORY_FILTERS,
  CATEGORY_LABELS,
  DRINK_DESCRIPTIONS,
  FALLBACK_MENU,
  formatVnd,
} from './menu-data.js';
import { fetchMenu } from './menu-service.js';
import { dispatchAddToCart } from './cart-bridge.js';
import { mountCartDrawer } from './cart-module.js';
import { getFlavorTheme } from './drink-art.js';
import { mountThemeToggle } from './lucian-theme-toggle.js';
import { mountSlidingCategoryTabs } from './lucian-category-tabs.js';
import { createLucianToastDeck } from './lucian-toast.js';
import { createLucianEmptyState, createLucianErrorState } from './lucian-states.js';

interface MenuAppState {
  query: string;
  category: CategoryFilter;
  items: Drink[];
  catalog: Drink[];
  spotlightDrinkId: string;
  spotlightQty: number;
  status: 'loading' | 'ready' | 'empty' | 'error';
  errorMessage: string;
  lastRequestUrl: string;
  simulateError: boolean;
}

const state: MenuAppState = {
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

let activeController: AbortController | null = null;
let searchDebounceId: number | null = null;
let hasLoadedOnce = false;
const addFeedbackTimers = new Map<string, number>();

function requireEl<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Không tìm thấy phần tử bắt buộc: ${selector}`);
  }
  return element;
}

const themeToggleSlot = requireEl<HTMLDivElement>('#theme-toggle-slot');
const openCartBtn = requireEl<HTMLButtonElement>('#open-cart-btn');
const footerOpenCartBtn = requireEl<HTMLButtonElement>('#footer-open-cart');
const cartBackdrop = requireEl<HTMLDivElement>('#cart-backdrop');
const cartDrawer = requireEl<HTMLElement>('#cart-drawer');

const searchForm = requireEl<HTMLFormElement>('#menu-search-form');
const searchInput = requireEl<HTMLInputElement>('#menu-search-input');
const clearSearchBtn = requireEl<HTMLButtonElement>('#clear-search-btn');
const filterGroup = requireEl<HTMLDivElement>('#category-filter-group');
const resultsSummary = requireEl<HTMLParagraphElement>('#results-summary');
const menuRegion = requireEl<HTMLDivElement>('#menu-region');
const carouselPrevBtn = requireEl<HTMLButtonElement>('#carousel-prev');
const carouselNextBtn = requireEl<HTMLButtonElement>('#carousel-next');

const spotlightSection = requireEl<HTMLElement>('#chon-nhanh');
const footerWaveWrap = requireEl<HTMLDivElement>('.footer-wave-wrap');
const spotlightPhoto = requireEl<HTMLImageElement>('#spotlight-photo');
const spotlightBadge = requireEl<HTMLSpanElement>('#spotlight-badge');
const spotlightCategory = requireEl<HTMLSpanElement>('#spotlight-category');
const spotlightTitle = requireEl<HTMLHeadingElement>('#spotlight-title');
const spotlightDesc = requireEl<HTMLParagraphElement>('#spotlight-desc');
const spotlightFlavorName = requireEl<HTMLElement>('#spotlight-flavor-name');
const spotlightSwatches = requireEl<HTMLDivElement>('#spotlight-swatches');
const spotlightQtyPills = requireEl<HTMLDivElement>('#spotlight-qty-pills');
const spotlightAddBtn = requireEl<HTMLButtonElement>('#spotlight-add-btn');
const spotlightTotalPrice = requireEl<HTMLSpanElement>('#spotlight-total-price');

const cartCounterBadge = requireEl<HTMLSpanElement>('#cart-counter-badge');
const toastDock = requireEl<HTMLDivElement>('#toast-dock');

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

const categoryTabs = mountSlidingCategoryTabs(
  filterGroup,
  CATEGORY_FILTERS,
  state.category,
  (nextCategory) => {
    state.category = nextCategory;
    void loadMenu();
  },
  'menu-region',
);

function isDarkModeActive(): boolean {
  const explicit = document.documentElement.dataset.theme;
  if (explicit === 'dark') return true;
  if (explicit === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function getSpotlightDrink(): Drink {
  return (
    state.catalog.find((drink) => drink.id === state.spotlightDrinkId) ??
    state.catalog[0] ??
    FALLBACK_MENU[0]
  );
}

function applySpotlightBackground(): void {
  const drink = getSpotlightDrink();
  const theme = getFlavorTheme(drink.id, drink.category);
  const bgColor = isDarkModeActive() ? theme.spotlightBgDark : theme.spotlightBgLight;
  spotlightSection.style.setProperty('--spotlight-bg-active', bgColor);
  footerWaveWrap.style.setProperty('--spotlight-bg-active', bgColor);
}

function renderSpotlight(): void {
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
  spotlightAddBtn.setAttribute(
    'aria-label',
    `Thêm ${state.spotlightQty} ly ${drink.name} (${totalText}) vào giỏ`,
  );

  spotlightSwatches.querySelectorAll<HTMLButtonElement>('.flavor-swatch').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.drinkId === drink.id));
  });
  spotlightQtyPills.querySelectorAll<HTMLButtonElement>('.qty-pill').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.spotlightQty) === state.spotlightQty));
  });
}

function renderSpotlightSwatches(): void {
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
      if (state.spotlightDrinkId === drink.id) return;
      state.spotlightDrinkId = drink.id;
      renderSpotlight();
    });
    spotlightSwatches.append(btn);
  }
}

function updateClearButtonVisibility(): void {
  clearSearchBtn.hidden = searchInput.value.length === 0;
}

function getActiveCarouselTrack(): HTMLDivElement | null {
  return menuRegion.querySelector<HTMLDivElement>('.menu-carousel-track');
}

function updateCarouselArrows(): void {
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
  if (!canScroll) return;

  carouselPrevBtn.disabled = track.scrollLeft <= 6;
  carouselNextBtn.disabled = track.scrollLeft >= maxScroll - 6;
}

function scrollCarouselBy(direction: -1 | 1): void {
  const track = getActiveCarouselTrack();
  if (!track) return;
  const firstCard = track.querySelector<HTMLElement>('.drink-card');
  const step = firstCard ? firstCard.offsetWidth + 24 : 332;
  track.scrollBy({ left: direction * step, behavior: 'smooth' });
}

function bindTrackInteractions(track: HTMLDivElement): void {
  track.addEventListener('scroll', updateCarouselArrows, { passive: true });

  let dragging = false;
  let moved = false;
  let startX = 0;
  let startScrollLeft = 0;

  track.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input')) return;
    dragging = true;
    moved = false;
    startX = event.clientX;
    startScrollLeft = track.scrollLeft;
    track.classList.add('is-dragging');
  });

  track.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const delta = event.clientX - startX;
    if (Math.abs(delta) > 5) moved = true;
    track.scrollLeft = startScrollLeft - delta;
  });

  const endDrag = () => {
    if (!dragging) return;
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

function renderSummary(): void {
  if (state.status === 'loading') {
    resultsSummary.textContent = 'Đang tải danh sách đồ uống…';
    return;
  }
  if (state.status === 'error') {
    resultsSummary.textContent = 'Không thể tải danh sách món.';
    return;
  }

  const count = state.items.length;
  const parts: string[] = [];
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

function renderLoadingState(): void {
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

function renderEmptyState(): void {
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

function renderErrorState(): void {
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

function updateCartIndicators(): void {
  const total = cartController.getTotalQuantity();
  cartCounterBadge.textContent = String(total);
  openCartBtn.setAttribute('aria-label', `Mở giỏ hàng, hiện có ${total} ly`);
}

function syncCardCounts(): void {
  menuRegion.querySelectorAll<HTMLButtonElement>('.btn-add-cart').forEach((btn) => {
    const id = btn.dataset.itemId ?? '';
    const count = cartController.getItemQuantity(id);
    const countEl = btn.querySelector<HTMLSpanElement>('.add-btn-count');
    if (countEl) {
      countEl.textContent = String(count);
      countEl.hidden = count === 0;
    }
  });
}

function triggerAddToCart(drink: Drink, quantity = 1, cardButton?: HTMLButtonElement): void {
  for (let i = 0; i < quantity; i += 1) {
    dispatchAddToCart(drink.id);
  }
  const itemCount = cartController.getItemQuantity(drink.id);
  updateCartIndicators();
  syncCardCounts();

  if (cardButton) {
    const labelEl = cardButton.querySelector<HTMLSpanElement>('.add-btn-label');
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

function renderDrinkCarousel(): void {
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

function render(): void {
  renderSummary();

  if (state.status === 'loading') {
    renderLoadingState();
  } else if (state.status === 'error') {
    menuRegion.classList.remove('is-refreshing');
    renderErrorState();
  } else if (state.status === 'empty') {
    menuRegion.classList.remove('is-refreshing');
    renderEmptyState();
  } else {
    menuRegion.classList.remove('is-refreshing');
    renderDrinkCarousel();
  }
}

async function loadMenu(): Promise<void> {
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
  } else {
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

    if (controller.signal.aborted) return;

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
  } catch (error) {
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

function resetFilters(): void {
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

function bindEvents(): void {
  carouselPrevBtn.addEventListener('click', () => scrollCarouselBy(-1));
  carouselNextBtn.addEventListener('click', () => scrollCarouselBy(1));
  window.addEventListener('resize', updateCarouselArrows, { passive: true });

  footerOpenCartBtn.addEventListener('click', () => {
    cartController.openDrawer();
  });

  document.querySelectorAll<HTMLElement>('[data-filter-jump]').forEach((el) => {
    el.addEventListener('click', (event) => {
      event.preventDefault();
      const targetCategory = (el.dataset.filterJump ?? '') as CategoryFilter;
      state.category = targetCategory;
      state.query = '';
      searchInput.value = '';
      updateClearButtonVisibility();
      categoryTabs.setActive(targetCategory, true);
      void loadMenu();
      document.querySelector('#thuc-don')?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  spotlightQtyPills.querySelectorAll<HTMLButtonElement>('.qty-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      const qty = Number(btn.dataset.spotlightQty) || 1;
      state.spotlightQty = qty;
      renderSpotlight();
    });
  });

  spotlightAddBtn.addEventListener('click', () => {
    const drink = getSpotlightDrink();
    const matchingCardBtn =
      menuRegion.querySelector<HTMLButtonElement>(`.btn-add-cart[data-item-id="${drink.id}"]`) ??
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
