(function (root, document) {
  'use strict';
  // Lucian UX/UI Prompt #240 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#240
  // Lucian UX/UI Prompt #018 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#018
  // Port theo lucian-uxui/references/porting.md (plain HTML). License không ở dòng 1 vì AGENTS.md
  // cấm comment ở hai dòng đầu file. Các thay đổi so với bản gốc ghi trong reports/T1-01.md.

  var drawer = document.getElementById('cart-drawer');
  var opener = document.getElementById('cart-button');
  if (!drawer || !opener || !root.VIC_CART || !root.VIC_MENU) return;

  // ── Phần tử (#240) ──
  var q = function (s) { return drawer.querySelector(s); };
  var ov = q('.u240-ov'), dr = q('.u240-dr'), x = q('.u240-x'), ls = q('.u240-ls'),
    ct = q('.u240-ct'), tt = q('.u240-tt'), empty = q('.u240-empty'), browse = q('.u240-browse'),
    ck = q('.u240-ck'), note = q('.u240-note');
  var pageParts = [document.querySelector('.site-header'), document.querySelector('main')];

  var rm = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cart = root.VIC_CART;
  var MAX = cart.MAX_QTY, MIN = 1, DIGIT_H = 34;
  var rows = {};
  var cells = [];

  // ── Dữ liệu ──
  function menuItem(id) {
    return root.VIC_MENU.items.filter(function (it) { return it.id === id; })[0];
  }

  function vnd(n) {
    return n.toLocaleString('vi-VN') + ' ₫';
  }

  // ── Số lăn ở tạm tính (#240 digits) ──
  function digits(s) {
    while (cells.length < s.length) {
      var d = document.createElement('span');
      d.className = 'u240-dg';
      d.innerHTML = '<span></span>';
      tt.appendChild(d);
      cells.push({ el: d, ch: null });
    }
    while (cells.length > s.length) cells.pop().el.remove();
    s.split('').forEach(function (ch, i) {
      var c = cells[i];
      if (c.ch === ch) return;
      var inner = c.el.firstChild;
      if (/\d/.test(ch)) {
        if (c.ch === null || !/\d/.test(c.ch)) inner.innerHTML = '0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9';
        inner.style.transform = 'translateY(' + (-+ch * 1.2) + 'em)';
      } else {
        inner.textContent = ch;
        inner.style.transform = 'none';
      }
      c.ch = ch;
    });
    tt.setAttribute('aria-label', s);
  }

  // ── Bộ tăng giảm (#018) ──
  function buildStepper(row) {
    row.cols = row.el.querySelectorAll('.u018-col');
    Array.prototype.forEach.call(row.cols, function (c) {
      for (var d = 0; d < 10; d++) {
        var s = document.createElement('span');
        s.textContent = d;
        c.appendChild(s);
      }
      c.style.width = '17px';
    });
    row.step = row.el.querySelector('.u018-step');
    row.mi = row.el.querySelector('.u018-b.mi');
    row.pl = row.el.querySelector('.u018-b.pl');
    row.sr = row.el.querySelector('.u018-sr');

    row.mi.addEventListener('click', function () { bump(row, -1); });
    row.pl.addEventListener('click', function () { bump(row, 1); });
    row.step.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); bump(row, 1); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); bump(row, -1); }
    });
  }

  function renderStepper(row) {
    var tens = Math.floor(row.q / 10), ones = row.q % 10;
    row.cols[0].style.transform = 'translateY(' + (-tens * DIGIT_H) + 'px)';
    row.cols[0].classList.toggle('is-hide', tens === 0);
    row.cols[1].style.transform = 'translateY(' + (-ones * DIGIT_H) + 'px)';
    row.mi.setAttribute('aria-disabled', String(row.q <= MIN));
    row.pl.setAttribute('aria-disabled', String(row.q >= MAX));
    row.sr.textContent = row.q + ' ly';
  }

  function bump(row, d) {
    var n = row.q + d;
    if (n < MIN || n > MAX) {
      row.step.classList.remove('is-shake');
      void row.step.offsetWidth;
      row.step.classList.add('is-shake');
      return;
    }
    cart.setQuantity(row.id, n);
  }

  // ── Dòng món (#240 row) ──
  var ROW_HTML =
    '<div><div class="u240-in">' +
      '<img class="u240-th" alt="" width="56" height="56">' +
      '<div class="u240-tx"><b></b><small></small>' +
        '<div class="u018-step" role="group">' +
          '<button class="u018-b mi" type="button"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10h10"/></svg></button>' +
          '<span class="u018-num" aria-live="polite" aria-atomic="true"><span class="u018-sr"></span>' +
            '<span class="u018-col" aria-hidden="true"></span><span class="u018-col" aria-hidden="true"></span></span>' +
          '<button class="u018-b pl" type="button"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 5v10M5 10h10"/></svg></button>' +
        '</div>' +
      '</div>' +
      '<div class="u240-pr"><span class="u240-lp"></span>' +
        '<button type="button" class="u240-rm"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 3.5h7M4.8 3.5V2.3h2.4v1.2M3.5 3.5l.5 6.2h4l.5-6.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg></button>' +
      '</div>' +
    '</div></div>';

  function createRow(id) {
    var item = menuItem(id);
    var row = { id: id, item: item, q: 0, el: document.createElement('div') };
    row.el.className = 'u240-it';
    row.el.innerHTML = ROW_HTML;

    var img = row.el.querySelector('.u240-th');
    img.src = item.image;
    row.el.querySelector('.u240-tx b').textContent = item.name;
    row.el.querySelector('.u240-tx small').textContent = vnd(item.price) + ' / ly';
    row.el.querySelector('.u018-step').setAttribute('aria-label', 'Số lượng ' + item.name);
    row.el.querySelector('.u018-b.mi').setAttribute('aria-label', 'Bớt một ly ' + item.name);
    row.el.querySelector('.u018-b.pl').setAttribute('aria-label', 'Thêm một ly ' + item.name);
    row.lp = row.el.querySelector('.u240-lp');

    var rmBtn = row.el.querySelector('.u240-rm');
    rmBtn.setAttribute('aria-label', 'Xóa ' + item.name + ' khỏi giỏ');
    rmBtn.addEventListener('click', function () { cart.remove(id); });

    buildStepper(row);
    return row;
  }

  function dropRow(row) {
    // Giữ focus trong drawer khi nút đang focus biến mất.
    if (row.el.contains(document.activeElement)) x.focus({ preventScroll: true });
    row.el.classList.add('is-gone');
    setTimeout(function () { row.el.remove(); }, rm ? 0 : 600);
  }

  function flash(id) {
    var row = rows[id];
    if (!row) return;
    row.el.classList.remove('is-fl');
    void row.el.offsetWidth;
    row.el.classList.add('is-fl');
  }

  // ── Đồng bộ với store ──
  function sync() {
    var seen = {};
    var subtotal = 0;

    cart.lines().forEach(function (line) {
      var row = rows[line.itemId];
      if (!row) {
        row = createRow(line.itemId);
        rows[line.itemId] = row;
        ls.appendChild(row.el);
      }
      seen[line.itemId] = true;
      row.q = line.quantity;
      renderStepper(row);
      row.lp.textContent = vnd(row.item.price * row.q);
      subtotal += row.item.price * row.q;
    });

    Object.keys(rows).forEach(function (id) {
      if (seen[id]) return;
      dropRow(rows[id]);
      delete rows[id];
    });

    var n = cart.count();
    ct.textContent = n;
    digits(vnd(subtotal));
    empty.hidden = n > 0;

    var canOrder = typeof root.placeOrder === 'function';
    ck.disabled = n === 0 || !canOrder;
    note.textContent = canOrder ? '' : 'Chưa nối API đặt đơn (phần của Team 2).';
  }

  // ── Mở / đóng ──
  function setOpen(open) {
    drawer.classList.toggle('is-open', open);
    dr.setAttribute('aria-hidden', String(!open));
    dr.inert = !open;
    opener.setAttribute('aria-expanded', String(open));
    pageParts.forEach(function (el) { if (el) el.inert = open; });
    document.documentElement.classList.toggle('is-locked', open);

    if (open) {
      sync();
      flash(cart.lastAdded());
      setTimeout(function () { x.focus({ preventScroll: true }); }, rm ? 0 : 300);
    } else {
      opener.focus({ preventScroll: true });
    }
  }

  // ── Sự kiện ──
  opener.addEventListener('click', function () { setOpen(true); });
  x.addEventListener('click', function () { setOpen(false); });
  ov.addEventListener('click', function () { setOpen(false); });
  drawer.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawer.classList.contains('is-open')) setOpen(false);
  });
  browse.addEventListener('click', function () {
    setOpen(false);
    var search = document.getElementById('search');
    if (search) {
      document.getElementById('menu').scrollIntoView({ behavior: rm ? 'auto' : 'smooth' });
      search.focus({ preventScroll: true });
    }
  });
  ck.addEventListener('click', function () {
    if (typeof root.placeOrder === 'function') root.placeOrder(cart.lines());
  });
  root.addEventListener('cart:changed', sync);

  // ── Khởi động ──
  dr.inert = true;
  sync();
})(window, document);
