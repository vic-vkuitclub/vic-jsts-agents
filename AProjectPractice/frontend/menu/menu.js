window.VIC_MENU = window.VIC_MENU || {};
window.VIC_MENU.items = [
  // Dữ liệu tạm (6 món). Khi base có GET /api/menu thì thay bằng dữ liệu API, giữ nguyên id.
  // image và tint chỉ dùng cho giao diện; API không cần trả hai trường này.
  { id: 'peach-tea', name: 'Trà đào', category: 'tra', price: 30000, image: 'img/peach-tea.svg', tint: '#F8DCCB' },
  { id: 'lychee-tea', name: 'Trà vải', category: 'tra', price: 32000, image: 'img/lychee-tea.svg', tint: '#F6D9DA' },
  { id: 'atiso-tea', name: 'Trà atiso', category: 'tra', price: 25000, image: 'img/atiso-tea.svg', tint: '#DCEACB' },
  { id: 'ca-phe-sua-da', name: 'Cà phê sữa đá', category: 'ca-phe', price: 28000, image: 'img/ca-phe-sua-da.svg', tint: '#EBDDCB' },
  { id: 'ca-phe-den-da', name: 'Cà phê đen đá', category: 'ca-phe', price: 25000, image: 'img/ca-phe-den-da.svg', tint: '#E0D3C6' },
  { id: 'sinh-to-bo', name: 'Sinh tố bơ', category: 'sinh-to', price: 40000, image: 'img/sinh-to-bo.svg', tint: '#DDEAC6' }
];

// @filter-start
(function (root) {
  'use strict';

  // ── Chuẩn hóa chuỗi ──
  // Bỏ dấu và đổi đ/Đ thành d để "tra dao" khớp "Trà đào".
  function normalize(text) {
    return String(text)
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase()
      .trim();
  }

  // ── Lọc menu ──
  // Kết hợp từ khóa và nhóm. category 'all' nghĩa là không lọc theo nhóm.
  // Trả mảng mới, không sửa mảng gốc.
  function filterMenu(items, query, category) {
    var q = normalize(query || '');
    var cat = category || 'all';
    return items.filter(function (item) {
      var matchCategory = cat === 'all' || item.category === cat;
      var matchQuery = q === '' || normalize(item.name).indexOf(q) !== -1;
      return matchCategory && matchQuery;
    });
  }

  root.VIC_MENU.filter = { normalize: normalize, filterMenu: filterMenu };
})(window);
// @filter-end

// @ui-start
(function (root, document) {
  'use strict';

  // ── Hằng số ──
  var CATEGORIES = [
    { id: 'all', label: 'Tất cả' },
    { id: 'tra', label: 'Trà' },
    { id: 'ca-phe', label: 'Cà phê' },
    { id: 'sinh-to', label: 'Sinh tố' }
  ];
  var CATEGORY_LABEL = { tra: 'Trà', 'ca-phe': 'Cà phê', 'sinh-to': 'Sinh tố' };
  var ADDED_LABEL_MS = 1200;
  var TOAST_MS = 1600;

  // ── Trạng thái và phần tử ──
  var state = { query: '', category: 'all' };
  var els = {
    search: document.getElementById('search'),
    chips: document.getElementById('chips'),
    count: document.getElementById('result-count'),
    list: document.getElementById('menu-list'),
    empty: document.getElementById('empty'),
    emptyText: document.getElementById('empty-text'),
    reset: document.getElementById('reset-filters'),
    cartCount: document.getElementById('cart-count'),
    toast: document.getElementById('toast')
  };
  var toastTimer = null;
  var resetTimers = new WeakMap();

  // ── Định dạng ──
  function formatPrice(vnd) {
    return vnd.toLocaleString('vi-VN') + ' ₫';
  }

  // ── Nhóm (chip): dựng một lần, khi lọc chỉ đổi aria-pressed để không mất focus ──
  function buildChips() {
    CATEGORIES.forEach(function (c) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'chip';
      button.textContent = c.label;
      button.dataset.category = c.id;
      els.chips.appendChild(button);
    });
    updateChips();
  }

  function updateChips() {
    els.chips.querySelectorAll('.chip').forEach(function (chip) {
      chip.setAttribute('aria-pressed', String(chip.dataset.category === state.category));
    });
  }

  // ── Khối món ──
  function createTile(item) {
    var li = document.createElement('li');
    li.className = 'tile';
    li.style.setProperty('--tile', item.tint);

    // Ảnh có kích thước cố định để giữ chỗ, tránh nhảy bố cục khi tải (theo ui-ux-pro-max).
    var thumb = document.createElement('img');
    thumb.className = 'tile__img';
    thumb.src = item.image;
    thumb.alt = '';
    thumb.width = 152;
    thumb.height = 152;
    thumb.loading = 'lazy';

    var body = document.createElement('div');
    body.className = 'tile__body';

    var name = document.createElement('h3');
    name.className = 'tile__name';
    name.textContent = item.name;

    var price = document.createElement('span');
    price.className = 'tile__price';
    price.textContent = formatPrice(item.price);

    body.append(name, price);

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'add-btn';
    button.dataset.id = item.id;
    button.dataset.name = item.name;
    button.textContent = 'Thêm vào giỏ';
    button.setAttribute('aria-label', 'Thêm ' + item.name + ' vào giỏ');

    li.append(thumb, body, button);
    return li;
  }

  function emptyMessage() {
    var q = state.query.trim();
    var where = state.category === 'all' ? '' : ' trong nhóm “' + CATEGORY_LABEL[state.category] + '”';
    if (q) return 'Không có món nào khớp “' + q + '”' + where + '.';
    return 'Nhóm này chưa có món.';
  }

  function renderList() {
    var items = root.VIC_MENU.filter.filterMenu(root.VIC_MENU.items, state.query, state.category);
    els.list.innerHTML = '';
    items.forEach(function (item) {
      els.list.appendChild(createTile(item));
    });

    els.count.textContent = 'Hiển thị ' + items.length + ' món';
    els.empty.hidden = items.length > 0;
    if (items.length === 0) els.emptyText.textContent = emptyMessage();
  }

  // ── Thông báo ──
  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      els.toast.classList.remove('is-visible');
    }, TOAST_MS);
  }

  // ── Đặt lại bộ lọc (dùng ở trạng thái rỗng) ──
  function resetFilters() {
    state.query = '';
    state.category = 'all';
    els.search.value = '';
    updateChips();
    renderList();
    els.search.focus();
  }

  // ── Sự kiện ──
  function bindEvents() {
    els.search.addEventListener('input', function () {
      state.query = els.search.value;
      renderList();
    });

    els.chips.addEventListener('click', function (event) {
      var chip = event.target.closest('.chip');
      if (!chip) return;
      state.category = chip.dataset.category;
      updateChips();
      renderList();
    });

    els.reset.addEventListener('click', resetFilters);

    els.list.addEventListener('click', function (event) {
      var button = event.target.closest('.add-btn');
      if (!button) return;

      // VIC_CART chỉ có ở stub; giỏ thật của Team 2 có thể không có, khi đó bỏ qua kiểm tra giới hạn.
      var store = root.VIC_CART;
      var before = store ? store.count() : null;
      var after = root.addToCart(button.dataset.id);
      if (before !== null && after === before) {
        showToast('Mỗi món tối đa ' + store.MAX_QTY + ' ly.');
        return;
      }

      showToast('Đã thêm ' + button.dataset.name + ' vào giỏ.');
      button.textContent = 'Đã thêm';
      button.classList.add('is-added');
      clearTimeout(resetTimers.get(button));
      resetTimers.set(button, setTimeout(function () {
        button.textContent = 'Thêm vào giỏ';
        button.classList.remove('is-added');
      }, ADDED_LABEL_MS));
    });

    root.addEventListener('cart:changed', function (event) {
      els.cartCount.textContent = event.detail.count;
      els.cartCount.classList.remove('is-bump');
      void els.cartCount.offsetWidth;
      els.cartCount.classList.add('is-bump');
    });
  }

  // ── Khởi động ──
  buildChips();
  renderList();
  bindEvents();
})(window, document);
// @ui-end
