import { createContext, useContext } from 'react';

import type { Movie } from './types';

export type Tab = 'diary' | 'search' | 'stats' | 'you';

export type Nav = {
  tab: Tab;
  go: (t: Tab) => void;
  /** Open the film sheet over whatever tab is showing. */
  openMovie: (m: Movie) => void;
  /** Jump to Search with the keyboard up, ready to type a film. */
  addFilm: () => void;
  /** True right after addFilm, so Search focuses its field. */
  focusSearch: boolean;
};

export const NavCtx = createContext<Nav | null>(null);
export const useNav = () => {
  const n = useContext(NavCtx);
  if (!n) throw new Error('useNav outside NavCtx');
  return n;
};
