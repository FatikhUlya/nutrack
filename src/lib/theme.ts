/**
 * Raw color values for places Tailwind classes can't reach (SVG strokes, Recharts).
 * tailwind.config.ts reads this file too, so there is exactly one source of truth.
 */
export const palette = {
  canvas: '#F7F5FC',
  white: '#FFFFFF',
  ink: '#1F2024',
  inkSoft: '#474956',
  inkMuted: '#6B6D7C',
  inkFaint: '#A2A4B3',
  line: '#ECE8F5',
  lineStrong: '#DCD5EC',
  surfaceMuted: '#F5F1FF',
  track: '#EFEBF8',
  night: '#121019',

  primary: '#6C3BFF',
  primaryHover: '#5B2BEE',
  primarySoft: '#A085FF',
  primary400: '#8F6BFF',
  primary50: '#F5F1FF',
  primary100: '#E8DFFF',
  primary200: '#D5C7FF',
  primary700: '#4B23C4',

  blue: '#598DFD',
  blueSoft: '#EAF1FF',
  cyan: '#3DBBFF',
  cyanSoft: '#E6F6FF',

  success: '#0E7A4B',
  successSoft: '#E4F6EE',
  successBright: '#22B573',
  warning: '#9A5C00',
  warningSoft: '#FFF2DC',
  warningBright: '#F5A524',
  danger: '#C9353B',
  dangerSoft: '#FDECEC',
  dangerMuted: '#FADADB',
  dangerBright: '#F0545A',
  info: '#3366E0',
  infoSoft: '#EAF1FF',

  protein: '#F5A524',
  carbs: '#EC4899',
  fat: '#598DFD',
} as const;
