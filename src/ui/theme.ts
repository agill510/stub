/**
 * Stub visual system: "Blue hour".
 * Slate navy like a theatre before the lights go down, frosted glass surfaces,
 * and one family of blues for actions and charts. Yellow is kept for stars only.
 * Poppins throughout: geometric, round, generous.
 */
export const C = {
  bg: '#111821',
  bgTop: '#1A2533',
  surface: '#19222E',
  surface2: '#232F3E',
  line: '#2A3747',
  glass: 'rgba(255,255,255,0.08)',
  glassStrong: 'rgba(255,255,255,0.14)',
  glassLine: 'rgba(255,255,255,0.10)',
  text: '#F3F6FA',
  muted: '#93A0B3',
  faint: '#5E6B7E',
  /** Main accent: clear sky blue. */
  accent: '#6DB3FF',
  /** Text and icons on the accent. */
  accentInk: '#06162A',
  /** Deeper blue for second-tier marks (chart fills, rings). */
  accentDeep: '#2F6FE4',
  /** Movie-star yellow, kept only for stars and the ratings chart. */
  star: '#FFCC33',
  danger: '#FF6B81',
  dangerBg: '#2A1A24',
};

export const F = {
  display: 'Poppins_600SemiBold',
  displayBold: 'Poppins_700Bold',
  displayMed: 'Poppins_600SemiBold',
  body: 'Poppins_400Regular',
  bodyMed: 'Poppins_500Medium',
  bodyBold: 'Poppins_600SemiBold',
};

export const R = { sm: 12, md: 18, lg: 26, xl: 32, pill: 999 };
export const S = (n: number) => n * 4;
