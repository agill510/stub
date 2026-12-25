import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Modal, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Animated, layout, Pop, Press as Pressable, Rise, usePresence } from '../ui/motion';
import { FadeOut, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dayKey, MON, niceDay, roughKey, sortKey } from '../lib/dates';
import { useStore } from '../lib/store';
import { backdropUrl, HAS_TMDB, movieDetails, posterUrl } from '../lib/tmdb';
import type { Movie } from '../lib/types';
import { Btn, Icon, IconBtn, Pill, Segment, T } from '../ui/kit';
import { Cast } from '../ui/Cast';
import { MonthCalendar } from '../ui/MonthCalendar';
import { MonthYearPicker } from '../ui/MonthYearPicker';
import { Poster } from '../ui/Poster';
import { StarInput } from '../ui/Stars';
import { C, F, R, S } from '../ui/theme';

/** Short form for the Save button: "Today", "Mar 4", "Mar 2024", "2024", "Mar". */
const shortWhen = (k: string) => (k.length === 10 ? niceDay(k) : k.startsWith('--') ? MON[Number(k.slice(2)) - 1] : k.length === 4 ? k : `${MON[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`);

const runtimeLabel = (m?: number) => (m ? (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`) : null);

/** Everything about one film: details, your rating, log a watch, watchlist, and your past watches. */
export default function MovieSheet({ movie: incoming, onClose }: { movie: Movie | null; onClose: () => void }) {
  // Keep showing the last film while the page slides away.
  const [held, setHeld] = useState(incoming);
  if (incoming && incoming !== held) setHeld(incoming);
  const movie = incoming ?? held;
  const [mounted, p] = usePresence(!!incoming, 260);
  const { height: winH } = useWindowDimensions();
  const pageAnim = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(p.value, [0, 1], [winH, 0]) }] }));
  const scrimAnim = useAnimatedStyle(() => ({ opacity: p.value }));
  const { state, remember, logWatch, removeLog, toggleWatchlist, rate } = useStore();
  const [picking, setPicking] = useState(false);
  const [date, setDate] = useState(() => dayKey(new Date()));
  const [unknown, setUnknown] = useState(false);
  const [mode, setMode] = useState<'day' | 'rough'>('day');
  const [rough, setRough] = useState<{ m: number | null; y: number | null }>(() => ({ m: new Date().getMonth(), y: new Date().getFullYear() }));
  const [justLogged, setJustLogged] = useState(false);
  const insets = useSafeAreaInsets();
  const { width: win } = useWindowDimensions();
  const W = Math.min(win, 520);
  const heroH = Math.round(W * 0.72) + insets.top;

  const id = movie?.id;
  const m: Movie | null = movie ? { ...movie, ...state.movies[movie.id] } : null;
  const needsDetails = !!m && m.runtime == null;

  function resetWhen() {
    setDate(dayKey(new Date()));
    setUnknown(false);
    setMode('day');
    setRough({ m: new Date().getMonth(), y: new Date().getFullYear() });
  }

  // A different film resets the logging controls (adjusted during render, not in an effect).
  const [shownId, setShownId] = useState(id);
  if (shownId !== id) {
    setShownId(id);
    setPicking(false);
    resetWhen();
    setJustLogged(false);
  }

  // Search results don't carry runtime, genres or director, so fetch them once and keep them.
  useEffect(() => {
    if (!movie || !needsDetails) return;
    let live = true;
    movieDetails(movie.id)
      .then((d) => {
        if (live && d) remember(d);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [movie, needsDetails, remember]);

  if (!m) return null;

  const logs = state.logs.filter((l) => l.movieId === m.id).sort((a, b) => (sortKey(a.date) < sortKey(b.date) ? 1 : sortKey(a.date) > sortKey(b.date) ? -1 : b.at - a.at));
  const onList = state.watchlist.some((w) => w.id === m.id);
  const rating = state.ratings[m.id] ?? null;
  const runtime = runtimeLabel(m.runtime);
  const wide = HAS_TMDB ? backdropUrl(m.backdrop) : null;
  const tall = HAS_TMDB ? posterUrl(m.poster, 'w500') : null;

  const chosen = unknown ? null : mode === 'day' ? date : roughKey(rough.m, rough.y);
  const save = () => {
    logWatch(m, chosen);
    setPicking(false);
    resetWhen();
    setJustLogged(true);
  };

  return (
    <Modal visible={mounted} animationType="none" onRequestClose={onClose} transparent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(4,9,16,0.6)' }, scrimAnim]} />
      <Animated.View style={[st.page, pageAnim]}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + S(10) }} showsVerticalScrollIndicator={false}>
        {/* Hero: the film's wide still (or its poster, blurred, with the poster on top), rounded off at the bottom. */}
        <View style={[st.hero, { height: heroH }]}>
          {wide ? (
            <Image source={{ uri: wide }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          ) : (
            <>
              {tall ? <Image source={{ uri: tall }} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={40} /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: m.tint ?? C.surface2, opacity: 0.55 }]} />}
              <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'flex-end', paddingBottom: S(6) }]}>
                <Poster movie={m} width={Math.round((heroH - insets.top) * 0.5)} radius={20} />
              </View>
            </>
          )}
          <LinearGradient colors={['rgba(17,24,33,0.55)', 'rgba(17,24,33,0)']} style={[st.fade, { top: 0, height: insets.top + 90 }]} pointerEvents="none" />
          <LinearGradient colors={['rgba(17,24,33,0)', 'rgba(17,24,33,0.7)']} style={[st.fade, { bottom: 0, height: 120 }]} pointerEvents="none" />
        </View>

        <Rise key={m.id} i={1} layout={layout} style={st.body}>
          <View style={{ gap: S(2) }}>
            {m.year ? <T v="label" style={{ fontSize: 15 }}>{m.year}{m.director ? ` · ${m.director}` : ''}</T> : null}
            <T style={st.title}>{m.title}</T>
          </View>

          {runtime || m.genres?.length ? (
            <View style={st.tags}>
              {runtime ? <Pill label={runtime} icon="time-outline" iconColor={C.muted} /> : null}
              {m.genres?.slice(0, 3).map((g) => <Pill key={g} label={g} />)}
            </View>
          ) : null}

        <View style={st.box}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: S(2) }}>
            <T style={st.score}>{rating ? `${rating}` : '–'}<T style={st.scoreOf}>/5</T></T>
            <T v="label">{rating ? 'Your rating' : 'Tap to rate it'}</T>
          </View>
          <StarInput value={rating} onChange={(r) => rate(m, r)} />
        </View>

        {picking ? (
          <Rise exiting={FadeOut.duration(150)} layout={layout} style={[st.box, { gap: S(4) }]}>
            <T v="label">When did you watch it?</T>
            {!unknown ? (
              <Segment
                value={mode}
                onChange={setMode}
                options={[
                  { id: 'day', label: 'Exact day' },
                  { id: 'rough', label: 'Month / year' },
                ]}
              />
            ) : null}
            {unknown ? null : mode === 'day' ? (
              <MonthCalendar value={date} onChange={setDate} />
            ) : (
              <MonthYearPicker month={rough.m} year={rough.y} onChange={(mm, yy) => setRough({ m: mm, y: yy })} />
            )}
            <Pressable onPress={() => setUnknown((u) => !u)} style={[st.idk, unknown && st.idkOn]} accessibilityRole="checkbox" accessibilityState={{ checked: unknown }}>
              <Icon name={unknown ? 'checkmark-circle' : 'help-circle-outline'} size={20} color={unknown ? C.accentInk : C.muted} />
              <T style={{ fontFamily: F.bodyMed, color: unknown ? C.accentInk : C.text }}>I don’t know the date</T>
            </Pressable>
            <View style={{ flexDirection: 'row', gap: S(2), alignSelf: 'stretch' }}>
              <Btn label="Cancel" kind="ghost" onPress={() => setPicking(false)} style={{ flex: 1 }} />
              <Btn label={chosen ? `Save · ${shortWhen(chosen)}` : 'Save'} icon="checkmark" onPress={save} style={{ flex: 2.2 }} disabled={!unknown && !chosen} />
            </View>
          </Rise>
        ) : (
          <Rise fade layout={layout} style={{ gap: S(3) }}>
            <View style={st.actions}>
              <Pressable onPress={() => { resetWhen(); setPicking(true); }} accessibilityRole="button" style={({ pressed }) => [{ flex: 1 }, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}>
                <LinearGradient colors={['#8EC6FF', '#5A9CFF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.logBtn}>
                  <Icon name={logs.length ? 'add' : 'eye'} size={18} color={C.accentInk} />
                  <T style={st.logText}>{logs.length ? 'Log again' : 'Log a watch'}</T>
                </LinearGradient>
              </Pressable>
              <Pressable onPress={() => toggleWatchlist(m)} accessibilityRole="button" accessibilityLabel={onList ? 'Remove from watchlist' : 'Add to watchlist'} style={({ pressed }) => [st.listBtn, onList && st.listOn, pressed && { opacity: 0.8 }]}>
                <Pop on={onList}>
                  <Icon name={onList ? 'bookmark' : 'bookmark-outline'} size={19} color={onList ? C.accent : C.text} />
                </Pop>
                <T style={[st.listText, onList && { color: C.accent }]}>{onList ? 'Saved' : 'Watchlist'}</T>
              </Pressable>
            </View>
            {justLogged ? (
              <Rise>
                <T v="small" color={C.accent} style={{ textAlign: 'center' }}>Logged. It’s on your list.</T>
              </Rise>
            ) : null}
          </Rise>
        )}

        <Cast movieId={m.id} />

        {m.overview ? (
          <View style={{ gap: S(2) }}>
            <T v="h2">Synopsis</T>
            <T v="label" style={{ fontSize: 15, lineHeight: 24 }}>{m.overview}</T>
          </View>
        ) : null}

        {logs.length ? (
          <View style={{ gap: S(1) }}>
            <T v="h2" style={{ marginBottom: S(1) }}>Your watches</T>
            {logs.map((l) => (
              <Rise key={l.id} exiting={FadeOut.duration(160)} layout={layout} style={st.logRow}>
                <View style={st.logIcon}>
                  <Icon name="eye" size={15} color={C.accent} />
                </View>
                <T style={{ flex: 1, fontFamily: F.bodyMed }}>{niceDay(l.date)}</T>
                <Pressable onPress={() => removeLog(l.id)} hitSlop={10} accessibilityLabel={`Remove watch on ${niceDay(l.date)}`}>
                  <Icon name="trash-outline" size={18} color={C.faint} />
                </Pressable>
              </Rise>
            ))}
          </View>
        ) : null}
        </Rise>
      </ScrollView>
      <View style={[st.topBtns, { top: insets.top + S(3) }]} pointerEvents="box-none">
        <IconBtn icon="chevron-down" label="Close" onPress={onClose} />
      </View>
      </Animated.View>
    </Modal>
  );
}

const st = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  hero: { width: '100%', overflow: 'hidden', borderBottomLeftRadius: 40, borderBottomRightRadius: 40, backgroundColor: C.surface },
  fade: { position: 'absolute', left: 0, right: 0 },
  body: { paddingHorizontal: S(5), paddingTop: S(5), gap: S(6) },
  title: { fontFamily: F.displayBold, fontSize: 30, lineHeight: 38, color: C.text, letterSpacing: -0.6 },
  topBtns: { position: 'absolute', left: S(5), right: S(5), flexDirection: 'row', justifyContent: 'space-between' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: S(2), marginTop: -S(2) },
  score: { fontFamily: F.displayBold, fontSize: 26, lineHeight: 32, color: C.text },
  scoreOf: { fontFamily: F.bodyMed, fontSize: 16, color: C.muted },
  box: { backgroundColor: C.surface, borderRadius: R.lg, padding: S(5), gap: S(3), alignItems: 'flex-start' },
  actions: { flexDirection: 'row', gap: S(3), alignItems: 'center' },
  logBtn: { height: 52, borderRadius: R.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S(2), shadowColor: '#5A9CFF', shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
  logText: { fontFamily: F.bodyBold, fontSize: 15, lineHeight: 20, color: C.accentInk },
  listBtn: { height: 52, paddingHorizontal: S(5), borderRadius: R.pill, flexDirection: 'row', alignItems: 'center', gap: S(2), backgroundColor: C.glass },
  listOn: { backgroundColor: 'rgba(109,179,255,0.12)' },
  listText: { fontFamily: F.bodyMed, fontSize: 14, lineHeight: 20, color: C.text },
  idk: { flexDirection: 'row', alignItems: 'center', gap: S(2), alignSelf: 'stretch', height: 50, borderRadius: R.pill, paddingHorizontal: S(4), backgroundColor: C.glass },
  idkOn: { backgroundColor: C.accent },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: S(3), paddingVertical: S(3), borderBottomWidth: 1, borderBottomColor: C.line },
  logIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(109,179,255,0.14)', alignItems: 'center', justifyContent: 'center' },
});
