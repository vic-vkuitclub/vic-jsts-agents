import type { DrinkCategory } from './contracts.js';

interface DrinkVisualPalette {
  backdrop: string;
  liquidTop: string;
  liquidBottom: string;
  accent: string;
  foam: string;
}

const DRINK_PALETTES: Record<string, DrinkVisualPalette> = {
  'peach-tea': {
    backdrop: '#FFF2E6',
    liquidTop: '#F59E0B',
    liquidBottom: '#C2410C',
    accent: '#FED7AA',
    foam: '#FFF7ED',
  },
  'lychee-tea': {
    backdrop: '#FFF1F2',
    liquidTop: '#FB7185',
    liquidBottom: '#BE123C',
    accent: '#FFE4E6',
    foam: '#FFF5F5',
  },
  'iced-milk-coffee': {
    backdrop: '#F5EFEA',
    liquidTop: '#78350F',
    liquidBottom: '#D6B89C',
    accent: '#FDE68A',
    foam: '#FBF7F2',
  },
  'iced-black-coffee': {
    backdrop: '#EFECE9',
    liquidTop: '#451A03',
    liquidBottom: '#1C1917',
    accent: '#A8A29E',
    foam: '#78350F',
  },
  'matcha-frappe': {
    backdrop: '#E6F7F0',
    liquidTop: '#10B981',
    liquidBottom: '#047857',
    accent: '#A7F3D0',
    foam: '#FFFFFF',
  },
  'cocoa-frost': {
    backdrop: '#F4EDE8',
    liquidTop: '#7C2D12',
    liquidBottom: '#431407',
    accent: '#FDBA74',
    foam: '#FFF7ED',
  },
};

const CATEGORY_FALLBACK: Record<DrinkCategory, DrinkVisualPalette> = {
  tra: DRINK_PALETTES['peach-tea'],
  'ca-phe': DRINK_PALETTES['iced-milk-coffee'],
  'da-xay': DRINK_PALETTES['matcha-frappe'],
};

// Tạo đồ họa SVG ly đồ uống sắc nét, tải tức thì và không dùng emoji làm icon.
export function createDrinkIllustration(id: string, category: DrinkCategory): string {
  const palette = DRINK_PALETTES[id] ?? CATEGORY_FALLBACK[category];
  const gradId = `grad-${id.replace(/[^a-z0-9-]/gi, '')}`;
  const isFrappe = category === 'da-xay';
  const isTea = category === 'tra';

  const toppingMarkup = isFrappe
    ? `<path d="M56 54 C56 38, 70 30, 80 30 C92 30, 104 38, 104 54 Z" fill="${palette.foam}" stroke="#0B2E22" stroke-opacity="0.14" stroke-width="1.5"/>
       <circle cx="72" cy="43" r="3" fill="${palette.liquidBottom}" opacity="0.55"/>
       <circle cx="88" cy="40" r="2.5" fill="${palette.liquidBottom}" opacity="0.45"/>
       <circle cx="81" cy="48" r="2.2" fill="${palette.liquidBottom}" opacity="0.4"/>`
    : isTea
      ? `<circle cx="71" cy="70" r="9" fill="${palette.accent}" opacity="0.9"/>
         <circle cx="88" cy="83" r="8" fill="${palette.accent}" opacity="0.75"/>
         <path d="M84 52 C92 44, 102 45, 100 54 C94 56, 87 56, 84 52 Z" fill="#047857"/>`
      : `<rect x="65" y="64" width="12" height="12" rx="3" transform="rotate(-10 71 70)" fill="${palette.foam}" opacity="0.65"/>
         <rect x="82" y="75" width="12" height="12" rx="3" transform="rotate(14 88 81)" fill="${palette.foam}" opacity="0.55"/>`;

  return `
    <svg class="drink-svg" viewBox="0 0 160 124" width="160" height="124" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${palette.liquidTop}"/>
          <stop offset="100%" stop-color="${palette.liquidBottom}"/>
        </linearGradient>
      </defs>
      <rect width="160" height="124" rx="14" fill="${palette.backdrop}"/>
      <circle cx="132" cy="26" r="22" fill="${palette.accent}" opacity="0.45"/>
      <circle cx="28" cy="100" r="16" fill="${palette.accent}" opacity="0.35"/>
      <line x1="92" y1="16" x2="84" y2="54" stroke="#0B2E22" stroke-width="4" stroke-linecap="round"/>
      <path d="M55 54 L105 54 L98 106 C97.5 110, 94.5 112, 90.5 112 L69.5 112 C65.5 112, 62.5 110, 62 106 Z" fill="url(#${gradId})"/>
      ${toppingMarkup}
      <path d="M53 54 L107 54 L100 107 C99.3 111.5, 95.8 114, 91.2 114 L68.8 114 C64.2 114, 60.7 111.5, 60 107 Z" fill="none" stroke="#0B2E22" stroke-opacity="0.22" stroke-width="2"/>
      <rect x="50" y="50" width="60" height="6" rx="3" fill="#FFFFFF" stroke="#0B2E22" stroke-opacity="0.2" stroke-width="1.5"/>
    </svg>
  `;
}
