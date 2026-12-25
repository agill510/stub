import { useWindowDimensions } from 'react-native';

import { S } from './theme';

/** Poster width for an n-column grid inside the screen's side padding. */
export function useGrid(cols: number, gap = S(2.5), pad = S(5)) {
  const { width } = useWindowDimensions();
  const w = Math.min(width, 520);
  return Math.floor((w - pad * 2 - gap * (cols - 1)) / cols);
}
