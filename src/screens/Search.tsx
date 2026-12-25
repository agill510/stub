import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { Pop, Press as Pressable, Rise } from '../ui/motion';

import { useNav } from '../lib/nav';
import { useStore } from '../lib/store';
import { HAS_TMDB, movieDetails, searchMovies, trendingMovies } from '../lib/tmdb';
import type { Movie } from '../lib/types';
import { Coverflow, Dots } from '../ui/Coverflow';
import { Icon, Pill, Screen, SectionHead, T } from '../ui/kit';
import { Poster } from '../ui/Poster';
import { C, F, R, S } from '../ui/theme';

export default function Search() {
  const { state, toggleWatchlist } = useStore();
  const nav = useNav();
  const [q, setQ] = useState('');
  const [res, setRes] = useState<{ q: string; items: Movie[]; error?: boolean } | null>(null);
  const [trending, setTrending] = useState<Movie[]>([]);
  const [heroPick, setHero] = useState(1);
  const [extra, setExtra] = useState<Record<number, Movie>>({});
  const { width: win } = useWindowDimensions();
  const rowW = Math.round(Math.min(win, 520) * 0.4);

  useEffect(() => {
    trendingMovies().then(setTrending).catch(() => {});
  }, []);

  // Search as you type, 300 ms after the last keystroke.
  const term = q.trim();
  useEffect(() => {
    if (!term) return;
    let live = true;
    const t = setTimeout(() => {
      searchMovies(term)
        .then((items) => live && setRes({ q: term, items }))
        .catch(() => live && setRes({ q: term, items: [], error: true }));
    }, 300);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [term]);
  // The carousel shows the top of the chart; the rest sit in a row underneath.
  const heroCount = Math.min(8, Math.ceil(trending.length / 2));
  const heroes = trending.slice(0, heroCount);
  const hero = Math.max(0, Math.min(heroPick, heroes.length - 1));
  const rest = trending.slice(heroCount);
  const current = heroes[hero] ? { ...heroes[hero], ...extra[heroes[hero].id], ...state.movies[heroes[hero].id] } : null;

  // Runtime and genres for the film in the middle of the carousel, fetched once it settles.
  const curId = current?.id;
  const curHas = current?.runtime != null;
  useEffect(() => {
    if (curId == null || curHas) return;
    let live = true;
    const t = setTimeout(() => {
      movieDetails(curId)
        .then((d) => live && d && setExtra((e) => ({ ...e, [curId]: d })))
        .catch(() => {});
    }, 350);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [curId, curHas]);

  const busy = !!term && res?.q !== term;
  const results = term && res ? res.items : null;
  const error = !!term && !!res?.error;

  const watchedIds = new Set(state.logs.map((l) => l.movieId));
  const listed = new Set(state.watchlist.map((w) => w.id));

  return (
    <Screen title="Search">
      <View style={st.bar}>
        <Icon name="search" size={19} color={C.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Films or directors"
          placeholderTextColor={C.faint}
          style={st.input}
          returnKeyType="search"
          autoCorrect={false}
          clearButtonMode="while-editing"
          autoFocus={nav.focusSearch}
        />
        {busy ? <ActivityIndicator color={C.muted} /> : q ? (
          <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityLabel="Clear search">
            <Icon name="close-circle" size={19} color={C.faint} />
          </Pressable>
        ) : null}
      </View>

      {error ? <T v="label">Couldn’t reach the film database. Check your connection and try again.</T> : null}

      {results ? (
        results.length === 0 && !busy && !error ? (
          <T v="label" style={{ textAlign: 'center', marginTop: S(8) }}>No films match “{term}”.</T>
        ) : (
          <View style={{ gap: S(1) }}>
            {results.map((m, i) => {
              const seen = watchedIds.has(m.id);
              const on = listed.has(m.id);
              return (
                <Rise key={`${res?.q}-${m.id}`} i={i}>
                <Pressable scale={0.98} onPress={() => nav.openMovie(m)} style={({ pressed }) => [st.row, pressed && { backgroundColor: C.surface }]}>
                  <Poster movie={m} width={56} radius={12} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <T style={st.title} numberOfLines={2}>{m.title}</T>
                    <T v="small">{[m.year, m.director].filter(Boolean).join(' · ') || ' '}</T>
                    {seen ? (
                      <View style={st.seen}>
                        <Icon name="eye" size={12} color={C.accent} />
                        <T v="small" color={C.accent} style={{ fontFamily: F.bodyMed }}>Watched</T>
                      </View>
                    ) : null}
                  </View>
                  <Pressable onPress={() => toggleWatchlist(m)} hitSlop={10} style={st.save} accessibilityLabel={on ? 'Remove from watchlist' : 'Add to watchlist'}>
                    <Pop on={on}>
                      <Icon name={on ? 'bookmark' : 'bookmark-outline'} size={21} color={on ? C.accent : C.muted} />
                    </Pop>
                  </Pressable>
                </Pressable>
                </Rise>
              );
            })}
          </View>
        )
      ) : (
        <Rise fade style={{ gap: S(4) }}>
          <SectionHead title="Trending this week" />
          {heroes.length ? <Coverflow movies={heroes} onOpen={nav.openMovie} onIndex={setHero} initial={hero} /> : null}
          {current ? (
            <Pressable onPress={() => nav.openMovie(current)} scale={0.98} style={{ alignItems: 'center', gap: S(2) }} accessibilityRole="button" accessibilityLabel={`Open ${current.title}`}>
              <Rise key={current.id} i={0} style={{ alignItems: 'center', gap: S(2), alignSelf: 'stretch' }}>
              {current.year ? <T v="label" style={{ fontSize: 15 }}>{current.year}</T> : null}
              <T style={st.heroTitle} numberOfLines={2}>{current.title}</T>
              </Rise>
              <View style={st.pills}>
                {current.genres?.[0] ? <Pill label={current.genres[0]} /> : null}
                {current.runtime ? <Pill label={current.runtime >= 60 ? `${Math.floor(current.runtime / 60)}h ${current.runtime % 60}m` : `${current.runtime}m`} /> : null}
                {state.ratings[current.id] ? <Pill icon="star" iconColor={C.star} label={String(state.ratings[current.id])} color={C.star} /> : null}
                {watchedIds.has(current.id) ? <Pill icon="eye" label="Watched" iconColor={C.accent} /> : listed.has(current.id) ? <Pill icon="bookmark" label="Saved" iconColor={C.accent} /> : null}
              </View>
              <View style={{ marginTop: S(3) }}>
                <Dots count={heroes.length} active={hero} />
              </View>
            </Pressable>
          ) : null}
          {rest.length ? (
            <>
              <SectionHead title="More this week" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -S(5) }} contentContainerStyle={{ paddingHorizontal: S(5), gap: S(3) }}>
                {rest.map((m, i) => (
                  <Rise key={m.id} i={i + 2}>
                  <Pressable onPress={() => nav.openMovie(m)} style={({ pressed }) => [{ width: rowW, gap: S(2) }, pressed && { opacity: 0.75 }]}>
                    <Poster movie={m} width={rowW} radius={24} />
                    <T style={st.rowTitle} numberOfLines={1}>{m.title}</T>
                  </Pressable>
                  </Rise>
                ))}
              </ScrollView>
            </>
          ) : null}
        </Rise>
      )}

      <T v="small" style={{ textAlign: 'center', marginTop: S(6), color: C.faint }}>
        {HAS_TMDB ? 'Film data and posters from TMDB.' : 'Sample films. Real search and posters arrive with the TMDB key.'}
      </T>
    </Screen>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: S(3), height: 54, borderRadius: R.pill, backgroundColor: C.glass, paddingHorizontal: S(5) },
  input: { flex: 1, color: C.text, fontFamily: F.body, fontSize: 15, height: '100%', outlineStyle: 'none' } as object,
  row: { flexDirection: 'row', alignItems: 'center', gap: S(4), paddingVertical: S(2), paddingHorizontal: S(2), borderRadius: R.md },
  title: { fontFamily: F.bodyBold, fontSize: 15, lineHeight: 21 },
  save: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: C.glass },
  seen: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  heroTitle: { fontFamily: F.displayBold, fontSize: 26, lineHeight: 34, color: C.text, textAlign: 'center', letterSpacing: -0.4, paddingHorizontal: S(4) },
  pills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: S(2), marginTop: S(1) },
  rowTitle: { fontFamily: F.bodyMed, fontSize: 14, lineHeight: 20, color: C.text },
});
