import type { Config } from 'tailwindcss';
import { palette as p } from './src/lib/theme';

/**
 * NUTRACK design tokens — "Calm Lavender".
 * Colors come from src/lib/theme.ts (shared with SVG/chart code).
 * See docs/redesign/README.md → "Design system" for usage rules.
 */
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        canvas: p.canvas, // app background (off-white with a lavender tint)
        night: p.night, // camera viewfinder only
        surface: {
          DEFAULT: p.white, // cards, sheets
          muted: p.surfaceMuted, // light lavender wells, inactive chips
          sunken: p.track, // progress tracks, skeletons
        },
        line: { DEFAULT: p.line, strong: p.lineStrong },
        ink: {
          DEFAULT: p.ink, // headings, primary text
          soft: p.inkSoft, // body text
          muted: p.inkMuted, // supporting text (≥4.5:1 on white)
          faint: p.inkFaint, // placeholders, disabled — never for essential text
        },
        primary: {
          DEFAULT: p.primary, // Deep Purple — primary actions (white text 5.7:1)
          hover: p.primaryHover,
          soft: p.primarySoft, // Primary Purple — progress, illustration
          50: p.primary50, // Light Lavender
          100: p.primary100, // Soft Lavender
          200: p.primary200,
          400: p.primary400,
          700: p.primary700, // purple text on lavender
        },
        blue: { DEFAULT: p.blue, soft: p.blueSoft },
        cyan: { DEFAULT: p.cyan, soft: p.cyanSoft },
        // Semantic — text values are darkened to pass WCAG AA (≥4.5:1) on their soft fills.
        success: { DEFAULT: p.success, soft: p.successSoft, bright: p.successBright },
        warning: { DEFAULT: p.warning, soft: p.warningSoft, bright: p.warningBright },
        danger: { DEFAULT: p.danger, soft: p.dangerSoft, muted: p.dangerMuted, bright: p.dangerBright },
        info: { DEFAULT: p.info, soft: p.infoSoft },
        // Data
        protein: p.protein,
        carbs: p.carbs,
        fat: p.fat,
      },
      fontFamily: {
        sans: ['var(--font-manrope)', 'Manrope', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      fontSize: {
        display: ['2.25rem', { lineHeight: '1.1', letterSpacing: '-0.03em' }], // 36 — hero numbers
        h1: ['1.625rem', { lineHeight: '1.2', letterSpacing: '-0.02em' }], // 26 — page title
        h2: ['1.25rem', { lineHeight: '1.3', letterSpacing: '-0.015em' }], // 20 — dialog title, KPI
        h3: ['1.0625rem', { lineHeight: '1.35', letterSpacing: '-0.01em' }], // 17 — section/card title
        body: ['0.9375rem', { lineHeight: '1.55' }], // 15 — body
        sm: ['0.875rem', { lineHeight: '1.5' }], // 14 — dense body, buttons
        caption: ['0.8125rem', { lineHeight: '1.45' }], // 13 — supporting text
        label: ['0.75rem', { lineHeight: '1.35', letterSpacing: '0.01em' }], // 12 — field labels, meta
        micro: ['0.6875rem', { lineHeight: '1.3', letterSpacing: '0.02em' }], // 11 — nav labels only
      },
      borderRadius: {
        sm: '10px',
        md: '14px', // inputs, thumbnails
        lg: '18px',
        xl: '22px', // list rows, toasts
        '2xl': '28px', // cards
        '3xl': '32px', // sheets
      },
      boxShadow: {
        card: '0 1px 2px rgba(31,32,36,0.04), 0 6px 20px -10px rgba(76,46,170,0.14)',
        raised: '0 2px 6px rgba(31,32,36,0.05), 0 16px 40px -16px rgba(76,46,170,0.22)',
        modal: '0 24px 64px -16px rgba(31,32,36,0.28)',
        glow: '0 10px 28px -8px rgba(108,59,255,0.55)',
        nav: '0 10px 36px -10px rgba(76,46,170,0.30), 0 1px 2px rgba(31,32,36,0.06)',
        focus: '0 0 0 4px rgba(108,59,255,0.18)',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'sheet-up': {
          from: { opacity: '0', transform: 'translateY(24px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'pop-in': {
          from: { opacity: '0', transform: 'scale(0.97) translateY(6px)' },
          to: { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        breathe: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.9' },
          '50%': { transform: 'scale(1.06)', opacity: '1' },
        },
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        'fade-in': 'fade-in 180ms ease-out',
        'sheet-up': 'sheet-up 260ms cubic-bezier(0.2, 0.8, 0.2, 1)',
        'pop-in': 'pop-in 200ms cubic-bezier(0.2, 0.8, 0.2, 1)',
        breathe: 'breathe 2.4s ease-in-out infinite',
        'spin-slow': 'spin-slow 6s linear infinite',
      },
      maxWidth: {
        content: '1120px',
      },
    },
  },
  plugins: [],
};

export default config;
