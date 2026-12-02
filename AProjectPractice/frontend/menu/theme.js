(function (root, document) {
  'use strict';

  var KEY = 'vic-mini-drinks-theme';
  var button;
  var current;

  function savedTheme() {
    try {
      var value = root.localStorage.getItem(KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch (error) {
      return null;
    }
  }

  function setTheme(theme, persist) {
    current = theme;
    document.documentElement.dataset.theme = theme;
    if (button) {
      var dark = theme === 'dark';
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối');
    }
    if (persist) {
      try { root.localStorage.setItem(KEY, theme); } catch (error) { /* Lưu trữ có thể bị tắt trong trình duyệt. */ }
    }
  }

  function bindToggle() {
    button = document.getElementById('theme-toggle');
    if (!button) return;
    setTheme(current, false);
    button.addEventListener('click', function () {
      setTheme(current === 'dark' ? 'light' : 'dark', true);
    });
  }

  var stored = savedTheme();
  var prefersDark = false;
  try { prefersDark = root.matchMedia('(prefers-color-scheme: dark)').matches; } catch (error) { /* Mặc định giao diện sáng. */ }
  setTheme(stored || (prefersDark ? 'dark' : 'light'), false);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindToggle);
  else bindToggle();
})(window, document);
