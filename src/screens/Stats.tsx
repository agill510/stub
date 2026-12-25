import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { MON } from '../lib/dates';
import { useNav } from '../lib/nav';
import { activeYears, hoursLabel, yearStats } from '../lib/stats';
import { useStore } from '../lib/store';
import { Btn, Card, Chip, Empty, Screen, T } from '../ui/kit';
import { Grow } from '../ui/motion';
import { Poster } from '../ui/Poster';
import { Stars } from '../ui/Stars';
import { C, F, R, S } from '../ui/theme';
import YearCard from './YearCard';

export default function Stats() {
  const { state } = useStore();
  const nav = useNav();
  const years = useMemo(() => activeYears(state.logs), [state.logs]);
  const [year, setYear] = useState(years[0]);
  const [card, setCard] = useState(false);
  const y = useMemo(() => yearStats(state.logs, state.movies, state.ratings, year), [state, year]);
  const maxMonth = Math.max(1, ...y.perMonth);
  const maxGenre = Math.max(1, ...y.topGenres.map((g) => g.count));
  const maxRating = Math.max(1, ...y.ratingCounts);

  return (
    <Screen title="Stats">
      {years.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S(2) }}>
          {years.map((yr) => (
            <Chip key={yr} label={String(yr)} on={yr === year} onPress={() => setYear(yr)} />
          ))}
        </ScrollView>
      ) : null}

      {y.films === 0 ? (
        <Empty icon="stats-chart-outline" title={`No films in ${year} yet`} body="Log a watch and your stats build up here." action="Find a film" onAction={() => nav.go('search')} />
      ) : (
        <>
          <View style={{ gap: S(1) }}>
            <CountUp style={st.hero} to={y.films} />
            <T v="label" style={{ fontSize: 16 }}>{y.films === 1 ? 'film' : 'films'} in {year}</T>
          </View>

          <View style={st.trio}>
            <Mini value={hoursLabel(y.minutes)} label="watched" />
            <Mini value={y.avgRating != null ? `${y.avgRating}★` : '–'} label="avg rating" star />
            <Mini value={String(y.rewatches)} label={y.rewatches === 1 ? 'rewatch' : 'rewatches'} />
          </View>

          <Card i={1} style={{ gap: S(4) }}>
            <T v="h3">By month</T>
            <View style={st.bars}>
              {y.perMonth.map((n, i) => (
                <View key={i} style={st.barCol}>
                  <T v="small" style={{ fontSize: 10, color: n ? C.muted : 'transparent' }}>{n}</T>
                  <Grow key={`${year}-${i}`} value={Math.max(3, (n / maxMonth) * 96)} delay={i * 30} style={[st.bar, { backgroundColor: n ? (n === maxMonth ? C.accent : C.accentDeep) : C.line }]} />
                  <T v="small" style={{ fontSize: 10 }}>{MON[i][0]}</T>
                </View>
              ))}
            </View>
          </Card>

          {y.topGenres.length ? (
            <Card i={2} style={{ gap: S(3) }}>
              <T v="h3">Top genres</T>
              {y.topGenres.map((g) => (
                <View key={g.name} style={{ gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <T style={{ fontFamily: F.bodyMed, fontSize: 15 }}>{g.name}</T>
                    <T v="small">{g.count}</T>
                  </View>
                  <View style={st.track}>
                    <Grow key={`${year}-${g.name}`} axis="width" value={(g.count / maxGenre) * 100} style={st.fill} />
                  </View>
                </View>
              ))}
            </Card>
          ) : null}

          {y.avgRating != null ? (
            <Card i={3} style={{ gap: S(4) }}>
              <T v="h3">Your ratings</T>
              <View style={[st.bars, { height: 70 }]}>
                {y.ratingCounts.map((n, i) => (
                  <View key={i} style={[st.barCol, { justifyContent: 'flex-end' }]}>
                    <Grow key={`${year}-${i}`} value={Math.max(3, (n / maxRating) * 60)} delay={i * 30} style={[st.bar, { backgroundColor: n ? C.star : C.line }]} />
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Stars value={0.5} size={11} />
                <Stars value={5} size={11} />
              </View>
            </Card>
          ) : null}

          {y.favourite ? (
            <Card i={4} onPress={() => y.favourite && nav.openMovie(y.favourite)} style={st.fav}>
              <Poster movie={y.favourite} width={72} radius={8} />
              <View style={{ flex: 1, gap: 4 }}>
                <T v="small">Your top film of {year}</T>
                <T v="h2" numberOfLines={2}>{y.favourite.title}</T>
                {state.ratings[y.favourite.id] ? <Stars value={state.ratings[y.favourite.id]} size={13} /> : null}
              </View>
            </Card>
          ) : null}

          {y.topDirectors.length ? (
            <Card i={5} style={{ gap: S(2) }}>
              <T v="h3">Most-watched directors</T>
              {y.topDirectors.map((d, i) => (
                <View key={d.name} style={st.dirRow}>
                  <View style={[st.rank, i === 0 && { backgroundColor: C.accent }]}><T style={{ fontFamily: F.bodyBold, fontSize: 13, lineHeight: 18, color: i === 0 ? C.accentInk : C.text }}>{i + 1}</T></View>
                  <T style={{ flex: 1, fontFamily: F.bodyMed }}>{d.name}</T>
                  <T v="small">{d.count} {d.count === 1 ? 'film' : 'films'}</T>
                </View>
              ))}
            </Card>
          ) : null}

          <Btn label={`Your ${year} in film`} icon="sparkles-outline" onPress={() => setCard(true)} />
        </>
      )}
      <YearCard open={card} onClose={() => setCard(false)} stats={y} />
    </Screen>
  );
}

/** Counts up to a number when it first shows or changes. */
function CountUp({ to, style }: { to: number; style: object }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = Date.now();
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / 700);
      setN(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <T style={style}>{n}</T>;
}

function Mini({ value, label, star }: { value: string; label: string; star?: boolean }) {
  return (
    <View style={st.mini}>
      <T style={{ fontFamily: F.displayBold, fontSize: 22, lineHeight: 30, color: star ? C.star : C.text }} numberOfLines={1}>{value}</T>
      <T v="small">{label}</T>
    </View>
  );
}

const st = StyleSheet.create({
  hero: { fontFamily: F.displayBold, fontSize: 96, lineHeight: 106, color: C.accent, letterSpacing: -3 },
  trio: { flexDirection: 'row', gap: S(2) },
  mini: { flex: 1, backgroundColor: C.surface, borderRadius: R.md + 4, paddingVertical: S(4), paddingHorizontal: S(4) },
  rank: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: C.glass },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 130 },
  barCol: { flex: 1, alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 6 },
  track: { height: 10, borderRadius: 5, backgroundColor: C.surface2, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5, backgroundColor: C.accent },
  fav: { flexDirection: 'row', alignItems: 'center', gap: S(4) },
  dirRow: { flexDirection: 'row', alignItems: 'center', gap: S(3), paddingVertical: S(1) },
});
