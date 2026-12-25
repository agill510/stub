import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { uid } from './dates';
import { demoState } from './demo';
import { DEMO } from './env';
import { useCloudSync, type Cloud } from './sync';
import type { Movie, State } from './types';

const KEY = 'stub:v1';

const initial: State = { onboarded: false, name: '', movies: {}, logs: [], watchlist: [], ratings: {} };

type Ctx = {
  state: State;
  ready: boolean;
  set: (fn: (s: State) => State) => void;
  /** Remember a film (merging in any new details, like runtime from a detail fetch). */
  remember: (m: Movie) => void;
  logWatch: (m: Movie, date: string | null) => void;
  removeLog: (logId: string) => void;
  toggleWatchlist: (m: Movie) => void;
  rate: (m: Movie, r: number | null) => void;
  reset: () => void;
  /** Replace everything with a restored backup. */
  restore: (s: State) => void;
  /** Account and cloud sync (Supabase). */
  cloud: Cloud<State>;
};

const StoreCtx = createContext<Ctx | null>(null);

/** Nothing worth keeping yet (fresh install or just past signup): an account's data can replace it without asking. */
const isEmpty = (s: State) => s.logs.length === 0 && s.watchlist.length === 0 && Object.keys(s.ratings).length === 0;

const merge = (s: State, m: Movie): State => {
  const old = s.movies[m.id];
  const next: Movie = { ...old, ...m };
  // A thin search result must not wipe details already fetched.
  for (const k of ['runtime', 'genres', 'director', 'overview', 'tint'] as const) if (next[k] == null && old?.[k] != null) (next as Record<string, unknown>)[k] = old[k];
  return { ...s, movies: { ...s.movies, [m.id]: next } };
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      let loaded: State | null = null;
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) loaded = { ...initial, ...JSON.parse(raw) };
      } catch {}
      if (!loaded && DEMO) loaded = { ...initial, ...demoState() };
      if (loaded) setState(loaded);
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
    }, 300);
  }, [state, ready]);

  const set = useCallback((fn: (s: State) => State) => setState(fn), []);
  const remember = useCallback((m: Movie) => setState((s) => merge(s, m)), []);

  const logWatch = useCallback((m: Movie, date: string | null) => {
    setState((s) => {
      const s2 = merge(s, m);
      return {
        ...s2,
        logs: [...s2.logs, { id: uid(), movieId: m.id, date, at: Date.now() }],
        // Watching something takes it off the watchlist.
        watchlist: s2.watchlist.filter((w) => w.id !== m.id),
      };
    });
  }, []);

  const removeLog = useCallback((logId: string) => setState((s) => ({ ...s, logs: s.logs.filter((l) => l.id !== logId) })), []);

  const toggleWatchlist = useCallback((m: Movie) => {
    setState((s) => {
      const on = s.watchlist.some((w) => w.id === m.id);
      const s2 = merge(s, m);
      return { ...s2, watchlist: on ? s2.watchlist.filter((w) => w.id !== m.id) : [{ id: m.id, at: Date.now() }, ...s2.watchlist] };
    });
  }, []);

  const rate = useCallback((m: Movie, r: number | null) => {
    setState((s) => {
      const s2 = merge(s, m);
      const ratings = { ...s2.ratings };
      if (r == null) delete ratings[m.id];
      else ratings[m.id] = r;
      return { ...s2, ratings };
    });
  }, []);

  const restore = useCallback((s: State) => setState({ ...initial, ...s, onboarded: true }), []);

  const reset = useCallback(() => setState(DEMO ? { ...initial, ...demoState() } : initial), []);

  useEffect(() => {
    // Web preview: the page around the phone can ask the app to start over.
    if (!DEMO || typeof window === 'undefined') return;
    const onMsg = (e: MessageEvent) => {
      if (e.data === 'stub:reset') reset();
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [reset]);

  const replace = useCallback((s: State) => setState({ ...initial, ...s }), []);
  const cloud = useCloudSync({ app: 'stub', state, ready, replace, isEmpty, onSignOut: reset });

  return <StoreCtx.Provider value={{ state, ready, set, remember, logWatch, removeLog, toggleWatchlist, rate, reset, restore, cloud }}>{children}</StoreCtx.Provider>;
}

export const useStore = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
};
