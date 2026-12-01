// Lucian UX/UI Prompt #092 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#092
// Lucian UX/UI Prompt #090 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#090

import type { CategoryFilter } from './contracts.js';
import { CATEGORY_LABELS, FALLBACK_MENU, findFallbackMenu } from './menu-data.js';

function stripVietnameseAccents(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim()
    .toLowerCase();
}

export interface EmptyStateParams {
  query: string;
  category: CategoryFilter;
  onDropCategory: () => void;
  onApplyQuery: (suggestedQuery: string) => void;
  onResetAll: () => void;
}

export function createLucianEmptyState({
  query,
  category,
  onDropCategory,
  onApplyQuery,
  onResetAll,
}: EmptyStateParams): HTMLElement {
  const card = document.createElement('section');
  card.className = 'ux u092-card';
  card.setAttribute('role', 'status');

  const art = document.createElement('div');
  art.className = 'u092-art';
  art.setAttribute('aria-hidden', 'true');
  art.innerHTML = `
    <svg viewBox="0 0 150 92">
      <path class="u092-shelf" d="M8 30h134M8 56h134M8 82h134"/>
      <g class="u092-lens">
        <circle cx="34" cy="38" r="20"/>
        <path class="gl" d="M24 30a12 12 0 0 1 8-5"/>
        <path d="M48 52l14 14"/>
      </g>
    </svg>
  `;

  const trimmed = query.trim();
  const title = document.createElement('h3');
  title.className = 'u092-nt';
  title.textContent = 'Không tìm thấy món phù hợp';

  const subtitle = document.createElement('p');
  subtitle.className = 'u092-ns';

  const suggestionsWrap = document.createElement('div');
  suggestionsWrap.className = 'u092-sgs';

  let suggestionIndex = 0;

  // 1. Tính số món sẽ xuất hiện nếu gỡ bộ lọc nhóm hiện tại (theo tinh thần #092).
  if (category && trimmed) {
    const withoutCategoryCount = findFallbackMenu(trimmed, '').length;
    if (withoutCategoryCount > 0) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'u092-sg';
      btn.style.setProperty('--i', String(suggestionIndex++));
      btn.innerHTML =
        '<s></s><span>Mở rộng sang tất cả nhóm · <b></b></span>' +
        '<svg viewBox="0 0 15 15" aria-hidden="true"><path d="M3 7.5h9M8.5 4l3.5 3.5L8.5 11"/></svg>';
      const strike = btn.querySelector('s');
      const bold = btn.querySelector('b');
      if (strike) strike.textContent = CATEGORY_LABELS[category];
      if (bold) bold.textContent = `${withoutCategoryCount} món`;
      btn.addEventListener('click', onDropCategory);
      suggestionsWrap.append(btn);
    }
  }

  // 2. Gợi ý sửa có dấu tiếng Việt nếu người dùng nhập không dấu (ví dụ "tra dao" -> "Trà đào").
  if (trimmed) {
    const asciiQuery = stripVietnameseAccents(trimmed);
    const accentMatch = FALLBACK_MENU.find((drink) =>
      stripVietnameseAccents(drink.name).includes(asciiQuery),
    );
    if (accentMatch && accentMatch.name.toLocaleLowerCase('vi') !== trimmed.toLocaleLowerCase('vi')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'u092-sg';
      btn.style.setProperty('--i', String(suggestionIndex++));
      btn.innerHTML =
        '<span>Gợi ý có dấu: <b></b></span>' +
        '<svg viewBox="0 0 15 15" aria-hidden="true"><path d="M3 7.5h9M8.5 4l3.5 3.5L8.5 11"/></svg>';
      const bold = btn.querySelector('b');
      if (bold) bold.textContent = accentMatch.name;
      btn.addEventListener('click', () => onApplyQuery(accentMatch.name));
      suggestionsWrap.append(btn);
    }
  }

  if (suggestionIndex > 0) {
    subtitle.textContent = 'Bỏ bớt bộ lọc hoặc chọn gợi ý dưới đây để xem món ngay.';
  } else {
    subtitle.textContent =
      'Thử nhập tiếng Việt có dấu (vd: Trà đào, Cà phê, đá xay) hoặc chọn nhanh món phổ biến.';
  }

  const popularWrap = document.createElement('div');
  popularWrap.className = 'u092-pop';
  for (const keyword of ['Trà đào', 'Cà phê', 'đá xay']) {
    const popBtn = document.createElement('button');
    popBtn.type = 'button';
    popBtn.className = 'u092-pop-btn';
    popBtn.textContent = keyword;
    popBtn.addEventListener('click', () => onApplyQuery(keyword));
    popularWrap.append(popBtn);
  }

  const actions = document.createElement('div');
  actions.className = 'u092-actions';
  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'btn btn-primary';
  resetBtn.textContent = 'Xóa bộ lọc';
  resetBtn.addEventListener('click', onResetAll);
  actions.append(resetBtn);

  card.append(art, title, subtitle);
  if (suggestionIndex > 0) {
    card.append(suggestionsWrap);
  }
  card.append(popularWrap, actions);
  return card;
}

export interface ErrorStateParams {
  requestUrl: string;
  errorMessage: string;
  onRetry: () => void;
}

export function createLucianErrorState({
  requestUrl,
  errorMessage,
  onRetry,
}: ErrorStateParams): HTMLElement {
  const card = document.createElement('section');
  card.className = 'ux u090';
  card.dataset.s = 'wait';
  card.setAttribute('role', 'alert');

  const detailId = `u090-det-${Math.random().toString(36).slice(2, 7)}`;

  card.innerHTML = `
    <div class="u090-h">
      <i aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M17 8h1a4 4 0 0 1 0 8h-1"></path>
          <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"></path>
        </svg>
      </i>
      <b>Thực đơn VIC Mini Drinks</b>
      <span class="u090-pill" role="status" style="--c:var(--ux-danger)">Mất kết nối</span>
    </div>
    <div class="u090-err">
      <svg class="u090-plug" viewBox="0 0 220 70" aria-hidden="true">
        <g class="u090-L">
          <path class="u090-cord" d="M-14 54C24 54 40 35 72 35"/>
          <path class="u090-pr" d="M100 28h14M100 42h14"/>
          <rect class="u090-bd" x="68" y="19" width="34" height="32" rx="8"/>
        </g>
        <g class="u090-R">
          <rect class="u090-bd" x="124" y="17" width="38" height="36" rx="9"/>
          <path class="u090-hole" d="M124 28h6M124 42h6"/>
          <circle class="u090-led" cx="153" cy="25" r="3"/>
          <path class="u090-cord" d="M162 35C188 35 194 16 236 16"/>
        </g>
      </svg>
      <h3 class="u090-t">Không thể tải thực đơn</h3>
      <p class="u090-s"></p>
      <button class="u090-more" type="button" aria-expanded="false" aria-controls="${detailId}">
        Chi tiết kỹ thuật
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg>
      </button>
      <div class="u090-det" id="${detailId}"><div><code></code></div></div>
    </div>
    <button class="u090-go" type="button">
      <svg class="u090-ring" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="8"/>
        <circle cx="10" cy="10" r="8" pathLength="100"/>
      </svg>
      <span>Thử lại</span>
    </button>
  `;

  const subtitle = card.querySelector<HTMLParagraphElement>('.u090-s');
  if (subtitle) {
    subtitle.textContent =
      errorMessage || 'Máy chủ thực đơn chưa phản hồi. Kiểm tra kết nối rồi thử lại.';
  }

  const code = card.querySelector<HTMLElement>('.u090-det code');
  if (code) {
    code.textContent = `GET ${requestUrl}\n${errorMessage || 'Request failed'}`;
  }

  const moreBtn = card.querySelector<HTMLButtonElement>('.u090-more');
  moreBtn?.addEventListener('click', () => {
    const expanded = moreBtn.getAttribute('aria-expanded') === 'true';
    moreBtn.setAttribute('aria-expanded', String(!expanded));
  });

  const retryBtn = card.querySelector<HTMLButtonElement>('.u090-go');
  const pill = card.querySelector<HTMLSpanElement>('.u090-pill');
  const retryLabel = retryBtn?.querySelector<HTMLSpanElement>('span');

  retryBtn?.addEventListener('click', () => {
    if (card.dataset.s === 'try') return;
    card.dataset.s = 'try';
    retryBtn.setAttribute('aria-disabled', 'true');
    if (pill) {
      pill.textContent = 'Đang kết nối lại';
      pill.style.setProperty('--c', 'var(--ux-warn)');
    }
    if (retryLabel) {
      retryLabel.textContent = 'Đang thử lại…';
    }
    onRetry();
  });

  return card;
}
