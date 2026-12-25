import { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Animated, Press as Pressable, Rise, SPRING } from './ui/motion';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import { NavCtx, type Nav, type Tab } from './lib/nav';
import { useStore } from './lib/store';
import type { Movie } from './lib/types';
import Diary from './screens/Diary';
import MovieSheet from './screens/MovieSheet';
import Onboarding from './screens/Onboarding';
import { HAS_CLOUD, useGuest } from './lib/cloud';
import { AuthScreen } from './ui/AuthScreen';
import { Logo } from './ui/Logo';
import Search from './screens/Search';
import Stats from './screens/Stats';
import You from './screens/You';
import { Glass, Icon, T, type IconName } from './ui/kit';
import { C, R, S } from './ui/theme';

const TABS: { id: Tab; label: string; icon: IconName; on: IconName }[] = [
  { id: 'diary', label: 'List', icon: 'film-outline', on: 'film' },
  { id: 'search', label: 'Search', icon: 'search-outline', on: 'search' },
  { id: 'stats', label: 'Stats', icon: 'stats-chart-outline', on: 'stats-chart' },
  { id: 'you', label: 'You', icon: 'person-outline', on: 'person' },
];

const SCREENS = { diary: Diary, search: Search, stats: Stats, you: You };

/**
 * Some iOS versions give home-screen web apps a window that already stops above the home indicator
 * while still reporting a bottom safe-area inset. Then the inset would lift the tab bar twice.
 */
const SHORT_WINDOW =
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  ((window.navigator as { standalone?: boolean }).standalone === true || window.matchMedia?.('(display-mode: standalone)').matches) &&
  window.innerHeight < window.screen.height - 24;

export default function App() {
  const { state, ready, cloud } = useStore();
  // Phone apps only: "Skip for now" on the first screen keeps the app usable without an account.
  const [guest, setGuest] = useGuest();
  useEffect(() => {
    if (cloud.session && guest) setGuest(false);
  }, [cloud.session, guest, setGuest]);
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('diary');
  const [movie, setMovie] = useState<Movie | null>(null);
  const [focusSearch, setFocusSearch] = useState(false);

  // After erasing everything, land back on the diary.
  const [wasOnboarded, setWasOnboarded] = useState(state.onboarded);
  if (wasOnboarded !== state.onboarded) {
    setWasOnboarded(state.onboarded);
    if (!state.onboarded) setTab('diary');
  }

  const nav: Nav = useMemo(
    () => ({
      tab,
      go: (t: Tab) => {
        setFocusSearch(false);
        setTab(t);
      },
      openMovie: setMovie,
      addFilm: () => {
        setFocusSearch(true);
        setTab('search');
      },
      focusSearch }),
    [tab, focusSearch]
  );

  // Same picture as the page's own splash, so loading reads as one steady screen.
  const blank = (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Logo size={84} />
    </View>
  );
  if (!ready) return blank;
  if (HAS_CLOUD) {
    if (!cloud.checked || guest === null) return blank;
    if (!cloud.session && !guest)
      return (
        <AuthScreen

          onSkip={() => setGuest(true)}
          top={
            <>
              <Logo size={84} />
              <T v="h1" style={{ fontSize: 40, lineHeight: 48, letterSpacing: -0.8 }}>Every film you’ve seen, in one place.</T>
              <T v="label" style={{ fontSize: 16, lineHeight: 22 }}>Log what you watch, rate it, keep a watchlist, and see your year in film.</T>
            </>
          }
        />
      );
    if (!state.onboarded && cloud.session && !cloud.pulled) return blank;
  }
  if (!state.onboarded) return <Onboarding />;

  const Body = SCREENS[tab];

  return (
    <NavCtx.Provider value={nav}>
      <View style={st.root}>
        <LinearGradient colors={[C.bgTop, C.bg]} style={st.glow} pointerEvents="none" />
        <Rise key={tab} style={{ flex: 1 }}>
          <Body />
        </Rise>
        <View style={[st.dock, { bottom: SHORT_WINDOW ? S(3) : Math.max(insets.bottom - S(2), S(4)) }]} pointerEvents="box-none">
          <Glass strong style={st.tabbar}>
            <TabThumb index={TABS.findIndex((x) => x.id === tab)} count={TABS.length} />
            {TABS.map((tb) => {
              const on = tb.id === tab;
              return (
                <Pressable key={tb.id} style={st.tab} onPress={() => nav.go(tb.id)} accessibilityRole="tab" accessibilityLabel={tb.label} accessibilityState={{ selected: on }}>
                  <View style={st.tabIcon}>
                    <Icon name={on ? tb.on : tb.icon} size={22} color={on ? C.text : C.muted} />
                  </View>
                </Pressable>
              );
            })}
          </Glass>
        </View>
        <MovieSheet movie={movie} onClose={() => setMovie(null)} />
      </View>
    </NavCtx.Provider>
  );
}

/** The soft blue disc behind the active tab icon, gliding between tabs. */
function TabThumb({ index, count }: { index: number; count: number }) {
  const [w, setW] = useState(0);
  const x = useSharedValue(index);
  useEffect(() => {
    x.value = withSpring(index, SPRING);
  }, [index, x]);
  const slot = w / count;
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * slot + (slot - 48) / 2 }] }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setW(e.nativeEvent.layout.width - S(4))}>
      {w ? <Animated.View style={[st.tabIconOn, st.thumb, style]} /> : null}
    </View>
  );
}

const st = StyleSheet.create({
  thumb: { position: 'absolute', top: 10, left: S(2), width: 48, height: 48, borderRadius: 24 },
  root: { flex: 1, backgroundColor: C.bg },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 420 },
  dock: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: S(5) },
  tabbar: { flexDirection: 'row', width: '100%', maxWidth: 420, height: 68, borderRadius: R.pill, paddingHorizontal: S(2), alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', height: '100%' },
  tabIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  tabIconOn: { backgroundColor: 'rgba(109,179,255,0.22)' },
});
