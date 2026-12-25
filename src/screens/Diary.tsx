import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { exitFade, layout, Press as Pressable, Rise } from '../ui/motion';

import { useNav } from '../lib/nav';
import { diaryByMonth } from '../lib/stats';
import { useStore } from '../lib/store';
import { Empty, Icon, Screen, Segment, T } from '../ui/kit';
import { Poster } from '../ui/Poster';
import { Stars } from '../ui/Stars';
import { C, F, R, S } from '../ui/theme';
import { useGrid } from '../ui/useGrid';

type View_ = 'watched' | 'watchlist';

export default function Diary() {
  const { state } = useStore();
  const nav = useNav();
  const [view, setView] = useState<View_>('watched');
  const months = useMemo(() => diaryByMonth(state.logs), [state.logs]);
  const w3 = useGrid(3, S(3));
  const w2 = useGrid(2, S(3));

  return (
    <Screen
      title="List"
      right={
        <Pressable onPress={nav.addFilm} style={({ pressed }) => [st.add, pressed && { opacity: 0.8 }]} accessibilityRole="button" accessibilityLabel="Add a film">
          <Icon name="add" size={20} color={C.accentInk} />
          <T style={st.addText}>Add</T>
        </Pressable>
      }>
      <Segment
        value={view}
        onChange={setView}
        variant="text"
        options={[
          { id: 'watched', label: `Watched ${state.logs.length}` },
          { id: 'watchlist', label: `Watchlist ${state.watchlist.length}` },
        ]}
      />

      <Rise key={view} fade style={{ gap: S(5) }}>
      {view === 'watched' ? (
        months.length === 0 ? (
          <Empty icon="film-outline" title="Nothing logged yet" body="Search for a film you’ve seen and tap Log a watch." action="Find a film" onAction={() => nav.go('search')} />
        ) : (
          months.map((g, gi) => {
            // Only the first months are on screen when the list opens; they fade up, the rest just sit there.
            return (
            <Rise key={g.key} i={gi} still={gi >= 2} style={{ gap: S(3) }}>
              <View style={st.monthHead}>
                <T v="h2">{g.label}</T>
                <T v="label">{g.logs.length} {g.logs.length === 1 ? 'film' : 'films'}</T>
              </View>
              <View style={st.grid}>
                {g.logs.map((l) => {
                  const m = state.movies[l.movieId];
                  if (!m) return null;
                  const r = state.ratings[l.movieId];
                  return (
                    <Pressable key={l.id} onPress={() => nav.openMovie(m)} style={({ pressed }) => [{ width: w3, gap: S(2) }, pressed && { opacity: 0.7 }]} accessibilityLabel={`${m.title}, watched ${l.date ?? 'date unknown'}`}>
                      <Poster movie={m} width={w3} radius={18} />
                      <View style={st.meta}>
                        <Stars value={r ?? 0} size={12} empty={C.line} />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </Rise>
            );
          })
        )
      ) : state.watchlist.length === 0 ? (
        <Empty icon="bookmark-outline" title="Your watchlist is empty" body="Save films you want to see. They drop off here once you log them." action="Find a film" onAction={() => nav.go('search')} />
      ) : (
        <View style={st.grid}>
          {state.watchlist.map((wl, i) => {
            const m = state.movies[wl.id];
            if (!m) return null;
            return (
              <Rise key={wl.id} i={i} still={i >= 6} exiting={exitFade()} layout={layout}>
              <Pressable onPress={() => nav.openMovie(m)} style={({ pressed }) => [{ width: w2, gap: S(2) }, pressed && { opacity: 0.7 }]}>
                <Poster movie={m} width={w2} radius={26} />
                <View style={{ paddingHorizontal: 2 }}>
                  <T style={{ fontFamily: F.bodyMed, fontSize: 14, lineHeight: 20 }} numberOfLines={1}>{m.title}</T>
                  {m.year ? <T v="small">{m.year}</T> : null}
                </View>
              </Pressable>
              </Rise>
            );
          })}
        </View>
      )}
      </Rise>
    </Screen>
  );
}

const st = StyleSheet.create({
  monthHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: S(2) },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: S(3), rowGap: S(4) },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 14 },
  add: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 42, paddingLeft: S(3), paddingRight: S(4), borderRadius: R.pill, backgroundColor: C.accent },
  addText: { fontFamily: F.bodyBold, fontSize: 14, color: C.accentInk },
});
