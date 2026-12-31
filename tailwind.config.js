const defaultTheme = require('tailwindcss/defaultTheme')

/** @type {import('tailwindcss').Config} */
module.exports = {
  // hover: の見た目はマウスのある端末だけに出す。
  // スマホではタップした要素に hover が残り、枠が付いたままになるため
  future: { hoverOnlyWhenSupported: true },
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      // --font-noto-sans-jp は app/layout.tsx で定義。Storybook では端末の Noto Sans JP を使う
      fontFamily: {
        sans: ['var(--font-noto-sans-jp, "Noto Sans JP")', ...defaultTheme.fontFamily.sans],
      },
      // 画面切り替え中の表示 (NavigationProgressBar)
      keyframes: {
        'nav-progress': {
          '0%':   { transform: 'scaleX(0.08)' },
          '20%':  { transform: 'scaleX(0.45)' },
          '100%': { transform: 'scaleX(0.95)' },
        },
        'nav-spinner': { from: { opacity: '0' }, to: { opacity: '1' } },
      },
      animation: {
        'nav-progress': 'nav-progress 8s ease-out both',
        'nav-spinner':  'nav-spinner 150ms ease-out 400ms both',
      },
      colors: {
        // Cuppa English アプリ（cuppaenglish リポ）と同じ水色。/cuppa/app の LP で使う
        cuppa: {
          DEFAULT: '#55739a',
          hover:   '#3f5b7d',
          light:   '#dbe6f2',
          subtle:  '#eef3f9',
          dark:    '#3d5a7a',
          surface: '#f5f7fa',
        },
        primary: {
          DEFAULT: '#009689',  // teal-600 (Figma primary/default)
          hover:   '#005f5a',  // teal-800 (Figma primary/hover)
          light:   '#cbfbf1',  // teal-100 (Figma primary/subdued02)
          subtle:  '#f0fdfa',  // teal-50  (Figma primary/subtle)
          dark:    '#00786f',  // teal-700 (Figma color/teal/700, 解説テキスト)
          mid:     '#00d5be',  // teal-400 (Figma primary/subdued03)
        },
        muted:   '#90a1b9',    // subdued icons and text (IPA, pin, labels)
        surface: '#f8fafc',    // page background
        dim:     '#6f777f',    // dimmed secondary text (quiz tabs)
        divider: '#dbe0e5',    // soft divider border (quiz tabs)
        line:    '#e2e8f0',    // standard borders
        premium: '#fff085',    // premium crown badge bg (Figma yellow-200)
        quiz: {
          review: '#ff8904',   // quiz needs-review status (Figma color/orange/400)
          hard:   '#C70036',   // quiz weak/hard status (Figma semantic/error/default)
        },
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};
