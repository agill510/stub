import { Modal, Platform, StyleSheet, View } from 'react-native';
import { Animated, Press as Pressable } from '../ui/motion';
import { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { hoursLabel, inYearKey, type YearStats } from '../lib/stats';
import { useStore } from '../lib/store';
import { Icon, T } from '../ui/kit';
import { Logo } from '../ui/Logo';
import { Avatar } from '../ui/PhotoPicker';
import { Poster } from '../ui/Poster';
import { C, F, R, S } from '../ui/theme';

/** A shareable "year in film" card, sized to screenshot cleanly. */
export default function YearCard({ open, onClose, stats }: { open: boolean; onClose: () => void; stats: YearStats }) {
  const { state } = useStore();
  const insets = useSafeAreaInsets();
  const recent = [...state.logs]
    .filter((l) => inYearKey(l.date, stats.year))
    .sort((a, b) => b.at - a.at)
    .map((l) => state.movies[l.movieId])
    .filter((m, i, a) => m && a.findIndex((x) => x?.id === m.id) === i)
    .slice(0, 6);
  const who = state.name ? `${state.name}'s` : 'My';
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[st.scrim, { paddingTop: insets.top + S(4), paddingBottom: insets.bottom + S(4) }]}>
        <Animated.View entering={ZoomIn.springify().damping(20).stiffness(200)} style={st.card}>
          <View style={st.head}>
            <Logo size={34} />
            <T v="small" style={{ letterSpacing: 1.5 }}>{stats.year} IN FILM</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S(3) }}>
            {state.photo ? <Avatar photo={state.photo} size={48} /> : null}
            <T style={[st.who, { flex: 1 }]}>{who} year at the movies</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: S(3) }}>
            <T style={st.big}>{stats.films}</T>
            <T v="label" style={{ marginBottom: S(4), fontSize: 16 }}>films</T>
          </View>
          <View style={st.row}>
            <Fact k="Time" v={hoursLabel(stats.minutes)} />
            <Fact k="Top genre" v={stats.topGenres[0]?.name ?? '–'} />
            <Fact k="Avg" v={stats.avgRating != null ? `${stats.avgRating}★` : '–'} />
          </View>
          <View style={st.posters}>
            {recent.map((m) => (m ? <Poster key={m.id} movie={m} width={78} radius={12} /> : null))}
          </View>
          {stats.favourite ? (
            <T v="small">
              Favourite: <T v="small" color={C.text}>{stats.favourite.title}</T>
            </T>
          ) : null}
        </Animated.View>
        <T v="small" style={{ textAlign: 'center', marginTop: S(4) }}>{Platform.OS === 'web' ? 'Screenshot to share' : 'Take a screenshot to share it'}</T>
        <Pressable onPress={onClose} style={st.close} accessibilityRole="button">
          <Icon name="close" size={18} />
          <T style={{ fontFamily: F.bodyBold, fontSize: 15 }}>Close</T>
        </Pressable>
      </View>
    </Modal>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <T v="small">{k}</T>
      <T style={{ fontFamily: F.bodyBold, fontSize: 16 }} numberOfLines={1}>{v}</T>
    </View>
  );
}

const st = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(8,13,20,0.95)', justifyContent: 'center', paddingHorizontal: S(5) },
  card: { backgroundColor: C.surface, borderRadius: R.xl, padding: S(5), gap: S(4) },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  who: { fontFamily: F.displayBold, fontSize: 24, lineHeight: 32, color: C.text, letterSpacing: -0.4 },
  big: { fontFamily: F.displayBold, fontSize: 104, lineHeight: 112, color: C.accent, letterSpacing: -4 },
  row: { flexDirection: 'row', gap: S(3), paddingVertical: S(3), borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line },
  posters: { flexDirection: 'row', flexWrap: 'wrap', gap: S(2) },
  close: { alignSelf: 'center', flexDirection: 'row', gap: S(2), alignItems: 'center', marginTop: S(4), height: 44, paddingHorizontal: S(5), borderRadius: R.pill, backgroundColor: C.glass },
});
