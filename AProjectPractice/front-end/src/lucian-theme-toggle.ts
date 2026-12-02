// Lucian UX/UI Prompt #447 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#447

const THEME_STORAGE_KEY = 'vic-mini-drinks-theme';

type ThemeMode = 'light' | 'dark';

function detectInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Bỏ qua khi storage bị hạn chế.
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(mode: ThemeMode, persist: boolean): void {
  document.documentElement.dataset.theme = mode;
  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Bỏ qua khi storage bị hạn chế.
    }
  }
}

export function mountThemeToggle(slot: HTMLElement): void {
  let current: ThemeMode = detectInitialTheme();
  applyTheme(current, false);

  slot.className = 'ux u447';
  slot.innerHTML = `
    <div class="u447-scale">
      <button type="button" class="u447-b" role="switch" aria-checked="${current === 'dark'}" aria-label="Chuyển chế độ sáng hoặc tối">
        <span class="u447-sky"></span>
        <span class="u447-ngt"></span>
        <svg class="u447-sr" viewBox="0 0 90 58" aria-hidden="true">
          <path d="M14 9Q14 14 19 14Q14 14 14 19Q14 14 9 14Q14 14 14 9Z"/>
          <path d="M42 6Q42 10 46 10Q42 10 42 14Q42 10 38 10Q42 10 42 6Z"/>
          <path d="M28 31Q28 35 32 35Q28 35 28 39Q28 35 24 35Q28 35 28 31Z"/>
          <path d="M60 23Q60 26 63 26Q60 26 60 29Q60 26 57 26Q60 26 60 23Z"/>
          <circle cx="7" cy="31" r="1.3"/>
          <circle cx="50" cy="42" r="1.1"/>
          <circle cx="68" cy="10" r="1.3"/>
          <circle cx="36" cy="51" r="1"/>
          <circle cx="76" cy="38" r="1"/>
        </svg>
        <span class="u447-halo"><i></i><i></i><i></i></span>
        <svg class="u447-cl" viewBox="0 0 136 68" aria-hidden="true">
          <g fill="#CFE7FF">
            <circle cx="34" cy="46" r="18"/>
            <circle cx="58" cy="36" r="20"/>
            <circle cx="86" cy="40" r="18"/>
            <circle cx="110" cy="28" r="21"/>
            <circle cx="132" cy="40" r="18"/>
          </g>
          <g fill="#FFFFFF">
            <circle cx="22" cy="60" r="16"/>
            <circle cx="46" cy="52" r="18"/>
            <circle cx="74" cy="56" r="18"/>
            <circle cx="98" cy="46" r="19"/>
            <circle cx="124" cy="54" r="19"/>
          </g>
        </svg>
        <span class="u447-th">
          <svg viewBox="0 0 62 62" aria-hidden="true">
            <circle cx="22" cy="24" r="6.5"/>
            <circle cx="40" cy="38" r="8"/>
            <circle cx="39" cy="18" r="3.6"/>
          </svg>
        </span>
      </button>
    </div>
  `;

  const button = slot.querySelector<HTMLButtonElement>('.u447-b');
  if (!button) return;

  button.addEventListener('click', () => {
    current = current === 'dark' ? 'light' : 'dark';
    button.setAttribute('aria-checked', String(current === 'dark'));
    applyTheme(current, true);
  });
}
