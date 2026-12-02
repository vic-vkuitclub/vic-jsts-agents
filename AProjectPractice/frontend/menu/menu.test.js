const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = __dirname;
const read = (name) => fs.readFileSync(path.join(dir, name), 'utf8');
const html = read('index.html');
const css = read('menu.css');
const js = read('menu.js');
const stub = read('cart-stub.js');
const drawerJs = read('cart-drawer.js');
const drawerCss = read('cart-drawer.css');
const themeJs = read('theme.js');

// ── Đọc khối trong menu.js ──
function block(name) {
  const re = new RegExp('// @' + name + '-start\\n([\\s\\S]*?)// @' + name + '-end');
  const match = js.match(re);
  if (!match) throw new Error('Thiếu đánh dấu @' + name + ' trong menu.js');
  return match[1];
}

// Dữ liệu nằm trước khối filter; chạy cùng khối filter trong sandbox không có DOM.
function loadMenu() {
  const sandbox = {};
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(js.slice(0, js.indexOf('// @filter-start')), sandbox);
  vm.runInContext(block('filter'), sandbox);
  return sandbox.VIC_MENU;
}

// Chạy cart-stub.js trong sandbox, ghi lại các sự kiện cart:changed.
function loadCart() {
  const events = [];
  const sandbox = {
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init.detail; } },
    dispatchEvent: (e) => events.push(e)
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(stub, sandbox);
  return { cart: sandbox.VIC_CART, addToCart: sandbox.addToCart, events };
}

const menu = loadMenu();
const items = [...menu.items];
const filterMenu = (...args) => [...menu.filter.filterMenu(...args)];
const normalize = (text) => menu.filter.normalize(text);
const cssRule = (src, sel) => src.match(new RegExp('\\n' + sel.replace(/\./g, '\\.') + ' \\{[^}]*\\}'));

// ── Cấu trúc file ──
test('mọi file đều có mặt trong thư mục menu/', () => {
  ['index.html', 'menu.css', 'menu.js', 'cart-stub.js', 'cart-drawer.js', 'cart-drawer.css'].forEach((f) => {
    assert.ok(fs.existsSync(path.join(dir, f)), 'thiếu ' + f);
  });
});

test('index.html chỉ tham chiếu file local có thật', () => {
  const refs = [...html.matchAll(/(?:src|href)="([^"#][^"]*)"/g)].map((m) => m[1]);
  refs.forEach((ref) => assert.ok(fs.existsSync(path.join(dir, ref)), 'tham chiếu thiếu: ' + ref));
});

test('nút giao diện sáng/tối có nhãn truy cập và icon mặt trời/mặt trăng local', () => {
  assert.ok(/id="theme-toggle"[^>]+aria-label="Chuyển sang giao diện tối"[^>]+aria-pressed="false"/.test(html));
  assert.ok(html.includes('theme-icon--sun') && html.includes('theme-icon--moon'));
  assert.ok(html.indexOf('src="theme.js"') < html.indexOf('rel="stylesheet"'), 'theme.js cần chọn theme trước khi tải CSS');
});

test('theme.js theo system preference, đổi theme, cập nhật aria và lưu lựa chọn', () => {
  const values = {};
  const handlers = {};
  const attrs = {};
  const button = {
    setAttribute: (key, value) => { attrs[key] = value; },
    addEventListener: (type, fn) => { handlers[type] = fn; }
  };
  const document = {
    readyState: 'complete',
    documentElement: { dataset: {} },
    getElementById: (id) => id === 'theme-toggle' ? button : null
  };
  const sandbox = {
    document,
    localStorage: {
      getItem: (key) => values[key] || null,
      setItem: (key, value) => { values[key] = value; }
    },
    matchMedia: () => ({ matches: true })
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(themeJs, sandbox);
  assert.equal(document.documentElement.dataset.theme, 'dark', 'mặc định theo giao diện tối của hệ thống');
  assert.equal(attrs['aria-pressed'], 'true');
  assert.equal(attrs['aria-label'], 'Chuyển sang giao diện sáng');
  handlers.click();
  assert.equal(document.documentElement.dataset.theme, 'light');
  assert.equal(attrs['aria-pressed'], 'false');
  assert.equal(attrs['aria-label'], 'Chuyển sang giao diện tối');
  assert.equal(values['vic-mini-drinks-theme'], 'light');
});

test('lựa chọn theme đã lưu được ưu tiên hơn system preference', () => {
  const attrs = {};
  const button = { setAttribute: (key, value) => { attrs[key] = value; }, addEventListener: () => {} };
  const sandbox = {
    document: { readyState: 'complete', documentElement: { dataset: {} }, getElementById: () => button },
    localStorage: { getItem: () => 'light', setItem: () => {} },
    matchMedia: () => ({ matches: true })
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(themeJs, sandbox);
  assert.equal(sandbox.document.documentElement.dataset.theme, 'light');
});

test('theme vẫn khởi động và đổi được khi localStorage hoặc matchMedia bị chặn', () => {
  let click;
  const button = {
    setAttribute: () => {},
    addEventListener: (type, fn) => { if (type === 'click') click = fn; }
  };
  const sandbox = {
    document: { readyState: 'complete', documentElement: { dataset: {} }, getElementById: () => button },
    localStorage: {
      getItem: () => { throw new Error('storage blocked'); },
      setItem: () => { throw new Error('storage blocked'); }
    },
    matchMedia: () => { throw new Error('matchMedia unavailable'); }
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  assert.doesNotThrow(() => vm.runInContext(themeJs, sandbox));
  assert.equal(sandbox.document.documentElement.dataset.theme, 'light');
  assert.doesNotThrow(() => click());
  assert.equal(sandbox.document.documentElement.dataset.theme, 'dark');
});

test('dark theme overrides menu and drawer surfaces, text and color-scheme', () => {
  const darkMenuTokens = css.match(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/s);
  assert.ok(darkMenuTokens && /--paper:/.test(darkMenuTokens[1]) && /--ink:/.test(darkMenuTokens[1]) && /color-scheme:\s*dark/.test(darkMenuTokens[1]));
  assert.match(drawerCss, /:root\[data-theme="dark"\]\s*\{[^}]*--ux-surface:[^}]*--ux-line:/s);
});

test('CSS chỉ dùng url() tới file local có thật, không CDN', () => {
  [css, drawerCss].forEach((src) => {
    assert.equal(/@import|https?:\/\//.test(src.replace(/https:\/\/lucianlabs\.dev[^\s*]*/g, '')), false, 'có tải từ ngoài');
    [...src.matchAll(/url\("([^"]+)"\)/g)].forEach((m) => {
      assert.ok(fs.existsSync(path.join(dir, m[1])), 'thiếu file ' + m[1]);
    });
  });
});

test('thứ tự script: cart-stub → menu → cart-drawer', () => {
  const at = (f) => html.indexOf('src="' + f + '"');
  assert.ok(at('cart-stub.js') > -1 && at('cart-stub.js') < at('menu.js'));
  assert.ok(at('menu.js') < at('cart-drawer.js'));
});

test('các id DOM mà script cần đều có trong index.html', () => {
  ['search', 'chips', 'result-count', 'menu-list', 'empty', 'empty-text', 'reset-filters',
    'cart-count', 'toast', 'cart-button', 'cart-drawer', 'cart-title', 'menu'].forEach((id) => {
    assert.ok(html.includes('id="' + id + '"'), 'thiếu id ' + id);
  });
});

test('file JS và CSS không có comment ở dòng 1-2 (quy tắc AGENTS.md)', () => {
  [['menu.js', js], ['cart-stub.js', stub], ['menu.css', css], ['cart-drawer.js', drawerJs], ['cart-drawer.css', drawerCss]]
    .forEach(([name, src]) => {
      const firstTwo = src.split('\n').slice(0, 2).join('\n');
      assert.equal(/^\s*(\/\/|\/\*)/m.test(firstTwo), false, name + ' có comment ở dòng đầu');
    });
});

// ── Giỏ hàng: nút mở dialog (lỗi cũ: link #cart không có đích) ──
test('nút Giỏ hàng là button mở dialog, không phải link chết', () => {
  assert.equal(/href="#cart"/.test(html), false, 'còn link #cart không có đích');
  assert.ok(/<button[^>]+id="cart-button"[^>]+aria-controls="cart-drawer"/.test(html));
  assert.ok(/role="dialog"[^>]+aria-modal="true"[^>]+aria-labelledby="cart-title"/.test(html));
});

// ── Lucian: giữ dòng license theo porting.md §5 ──
test('file port Lucian giữ dòng license #240 và #018', () => {
  ['#240', '#018'].forEach((id) => {
    const line = 'Lucian UX/UI Prompt ' + id + ' · MIT License (c) 2026 Seokwoooo';
    assert.ok(drawerJs.includes(line), 'cart-drawer.js thiếu license ' + id);
    assert.ok(drawerCss.includes(line), 'cart-drawer.css thiếu license ' + id);
  });
});

test('mọi token --ux-* mà phần port dùng đều đã được ánh xạ', () => {
  const used = new Set([...drawerCss.matchAll(/var\((--ux-[a-z0-9-]+)\)/g)].map((m) => m[1]));
  used.forEach((token) => assert.ok(new RegExp(token + ':').test(drawerCss), 'chưa ánh xạ ' + token));
});

// ── Font local kèm giấy phép ──
test('font local có đủ file và giấy phép OFL', () => {
  ['VinaSans-Regular.ttf', 'BeVietnamPro-Regular.ttf', 'BeVietnamPro-SemiBold.ttf', 'BeVietnamPro-Bold.ttf',
    'OFL-VinaSans.txt', 'OFL-BeVietnamPro.txt'].forEach((f) => {
    assert.ok(fs.existsSync(path.join(dir, 'fonts', f)), 'thiếu fonts/' + f);
  });
});

// ── Ảnh minh họa ──
test('mỗi món có ảnh SVG local, hợp lệ, không tải từ ngoài, và có màu khối', () => {
  const data = js.slice(0, js.indexOf('// @filter-start'));
  const images = [...data.matchAll(/image: '([^']+)'/g)].map((m) => m[1]);
  assert.equal(images.length, 6, 'thiếu trường image ở món nào đó');
  images.forEach((rel) => {
    const file = path.join(dir, rel);
    assert.ok(fs.existsSync(file), 'thiếu ảnh ' + rel);
    const svg = fs.readFileSync(file, 'utf8').trim();
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), rel + ' không phải SVG');
    assert.equal(/https?:\/\/(?!www\.w3\.org)/.test(svg), false, rel + ' tham chiếu URL ngoài');
  });
  items.forEach((it) => assert.ok(/^#[0-9A-Fa-f]{6}$/.test(it.tint), it.id + ' thiếu tint'));
});

test('ảnh có kích thước khai báo, alt rỗng và lazy', () => {
  assert.ok(/thumb\.width = \d+/.test(js) && /thumb\.height = \d+/.test(js), 'thiếu width/height ảnh món');
  assert.ok(/thumb\.loading = 'lazy'/.test(js), 'ảnh món thiếu loading=lazy');
  assert.ok(/thumb\.alt = ''/.test(js), 'ảnh món phải alt rỗng vì tên đã hiển thị');
  [...html.matchAll(/<img [^>]*>/g)].forEach((m) => {
    assert.ok(/width="\d+"/.test(m[0]) && /height="\d+"/.test(m[0]), 'ảnh thiếu kích thước: ' + m[0]);
    assert.ok(m[0].includes('alt=""'), 'ảnh trang trí phải alt rỗng: ' + m[0]);
  });
});

// ── Touch, focus, chuyển động (ui-ux-pro-max) ──
test('chip, nút thêm và nút xóa bộ lọc cao tối thiểu 44px', () => {
  ['.chip', '.add-btn', '.reset-btn'].forEach((sel) => {
    const rule = cssRule(css, sel);
    assert.ok(rule, 'thiếu rule ' + sel);
    assert.ok(/min-height:\s*var\(--touch\)/.test(rule[0]), sel + ' thiếu min-height 44px');
  });
});

test('nút trong giỏ (đóng, xóa, tăng giảm) tối thiểu 44px', () => {
  [['.u240-x', 44], ['.u240-rm', 44], ['.u018-b', 48]].forEach(([sel, px]) => {
    const rule = cssRule(drawerCss, sel);
    assert.ok(rule, 'thiếu rule ' + sel);
    assert.ok(new RegExp('width:\\s*' + px + 'px').test(rule[0]) && new RegExp('height:\\s*' + px + 'px').test(rule[0]),
      sel + ' nhỏ hơn ' + px + 'px');
  });
});

test('có focus-visible và tôn trọng prefers-reduced-motion', () => {
  assert.ok(css.includes(':focus-visible') && drawerCss.includes(':focus-visible'));
  assert.ok(css.includes('prefers-reduced-motion: reduce') && drawerCss.includes('prefers-reduced-motion: reduce'));
});

test('header dính không che mục tiêu khi nhảy neo (scroll-padding-top)', () => {
  assert.ok(/scroll-padding-top/.test(css));
});

// ── Bố cục theo màn hình rộng: một cột căn giữa ──
test('hero và menu dùng chung chiều rộng tối đa và căn giữa', () => {
  assert.ok(/--page:\s*\d+rem/.test(css), 'thiếu biến --page');
  ['.hero', '.menu'].forEach((sel) => {
    const rule = cssRule(css, sel);
    assert.ok(rule, 'thiếu rule ' + sel);
    assert.ok(/max-width:\s*var\(--page\)/.test(rule[0]), sel + ' thiếu max-width: var(--page)');
    assert.ok(/margin-inline:\s*auto/.test(rule[0]), sel + ' chưa căn giữa');
  });
  assert.ok(/padding-inline:\s*max\(var\(--gutter\),\s*calc\(\(100% - var\(--page\)\) \/ 2 \+ var\(--gutter\)\)\)/.test(css),
    'header không căn theo cột --page');
});

// ── Dữ liệu mẫu ──
test('menu mẫu có 6 món với id duy nhất', () => {
  assert.equal(items.length, 6);
  assert.equal(new Set(items.map((i) => i.id)).size, 6);
});

test('mọi nhóm trong chip đều có ít nhất một món', () => {
  ['tra', 'ca-phe', 'sinh-to'].forEach((cat) => {
    assert.ok(filterMenu(items, '', cat).length > 0, 'nhóm ' + cat + ' không có món');
  });
});

// ── Chuẩn hóa và lọc ──
test('normalize bỏ dấu, đổi đ thành d, trim và đổi chữ thường', () => {
  assert.equal(normalize('Trà đào'), 'tra dao');
  assert.equal(normalize('Đào'), 'dao');
  assert.equal(normalize('  TRÀ  '), 'tra');
});

test('từ khóa rỗng và nhóm all trả đủ 6 món theo thứ tự gốc', () => {
  assert.deepEqual(filterMenu(items, '', 'all').map((i) => i.id), items.map((i) => i.id));
});

test('tìm "tra" không dấu khớp đủ 3 món trà', () => {
  assert.deepEqual(filterMenu(items, 'tra', 'all').map((i) => i.id), ['peach-tea', 'lychee-tea', 'atiso-tea']);
});

test('từ khóa có khoảng trắng và chữ hoa vẫn khớp', () => {
  assert.deepEqual(filterMenu(items, '  TRÀ ĐÀO ', 'all').map((i) => i.id), ['peach-tea']);
});

test('tìm "bơ" khớp sinh tố bơ', () => {
  assert.deepEqual(filterMenu(items, 'bơ', 'all').map((i) => i.id), ['sinh-to-bo']);
});

test('từ khóa không khớp trả mảng rỗng', () => {
  assert.deepEqual(filterMenu(items, 'bia', 'all'), []);
});

test('lọc theo nhóm ca-phe trả 2 món cà phê', () => {
  assert.deepEqual(filterMenu(items, '', 'ca-phe').map((i) => i.id), ['ca-phe-sua-da', 'ca-phe-den-da']);
});

test('từ khóa và nhóm cùng lúc phải thỏa cả hai', () => {
  assert.deepEqual(filterMenu(items, 'phe', 'tra'), []);
  assert.deepEqual(filterMenu(items, 'phe', 'ca-phe').map((i) => i.id), ['ca-phe-sua-da', 'ca-phe-den-da']);
});

test('filterMenu không thay đổi mảng gốc', () => {
  const before = JSON.stringify(items);
  filterMenu(items, 'tra', 'tra');
  assert.equal(JSON.stringify(items), before);
});

// ── Store giỏ (cart-stub.js) ──
test('addToCart cộng dồn theo id và phát cart:changed kèm danh sách món', () => {
  const { addToCart, events } = loadCart();
  assert.equal(addToCart('peach-tea'), 1);
  assert.equal(addToCart('peach-tea'), 2);
  assert.equal(addToCart('sinh-to-bo'), 3);
  assert.equal(events.length, 3);
  assert.equal(events[0].type, 'cart:changed');
  assert.equal(events[2].detail.count, 3);
  assert.deepEqual(JSON.parse(JSON.stringify(events[2].detail.lines)),
    [{ itemId: 'peach-tea', quantity: 2 }, { itemId: 'sinh-to-bo', quantity: 1 }]);
});

test('thêm quá MAX_QTY thì giữ nguyên và không phát sự kiện', () => {
  const { cart, events } = loadCart();
  for (let i = 0; i < cart.MAX_QTY; i++) cart.add('peach-tea');
  const n = events.length;
  assert.equal(cart.add('peach-tea'), cart.MAX_QTY);
  assert.equal(events.length, n);
});

test('setQuantity chỉ nhận số nguyên trong 1..MAX_QTY cho món đã có', () => {
  const { cart } = loadCart();
  cart.add('peach-tea');
  assert.equal(cart.setQuantity('peach-tea', 3), true);
  assert.equal(cart.count(), 3);
  assert.equal(cart.setQuantity('peach-tea', 0), false);
  assert.equal(cart.setQuantity('peach-tea', cart.MAX_QTY + 1), false);
  assert.equal(cart.setQuantity('peach-tea', NaN), false);
  assert.equal(cart.setQuantity('lychee-tea', 2), false, 'món chưa có trong giỏ');
  assert.equal(cart.count(), 3);
});

test('remove xóa món, giữ thứ tự các món còn lại', () => {
  const { cart } = loadCart();
  cart.add('peach-tea');
  cart.add('lychee-tea');
  cart.add('sinh-to-bo');
  assert.equal(cart.remove('lychee-tea'), true);
  assert.deepEqual(JSON.parse(JSON.stringify(cart.lines())).map((l) => l.itemId), ['peach-tea', 'sinh-to-bo']);
  assert.equal(cart.remove('lychee-tea'), false);
});
