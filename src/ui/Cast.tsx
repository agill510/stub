import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Animated, exitFade, layout, Press as Pressable, Rise, Turn } from './motion';

import { movieCast, profileUrl, type CastMember } from '../lib/tmdb';
import { Icon, T } from './kit';
import { C, F, R, S } from './theme';

const GAP = S(3);

/** "Cast": the top three billed actors as 4:5 photo cards, with a toggle that drops down the rest. */
export function Cast({ movieId }: { movieId: number }) {
  const [cast, setCast] = useState<{ id: number; list: CastMember[] } | null>(null);
  const [open, setOpen] = useState(false);
  const { width: win } = useWindowDimensions();
  const w = Math.floor((Math.min(win, 520) - S(5) * 2 - GAP * 2) / 3);

  useEffect(() => {
    let live = true;
    movieCast(movieId)
      .then((list) => live && setCast({ id: movieId, list }))
      .catch(() => live && setCast({ id: movieId, list: [] }));
    return () => {
      live = false;
    };
  }, [movieId]);

  // A different film closes the list again (adjusted during render, not in an effect).
  const [shown, setShown] = useState(movieId);
  if (shown !== movieId) {
    setShown(movieId);
    setOpen(false);
  }

  const list = cast?.id === movieId ? cast.list : [];
  if (!list.length) return null;
  const top = list.slice(0, 3);
  const rest = list.slice(3);

  return (
    <View style={{ gap: S(3) }}>
      <View style={st.head}>
        <T v="h2">Cast</T>
        {rest.length ? (
          <Pressable onPress={() => setOpen((o) => !o)} hitSlop={10} style={st.toggle} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={open ? 'Show fewer actors' : `Show all ${list.length} actors`}>
            <T v="label">{open ? 'Less' : `All ${list.length}`}</T>
            <View style={st.chev}>
              <Turn open={open}>
                <Icon name="chevron-down" size={16} color={C.text} />
              </Turn>
            </View>
          </Pressable>
        ) : null}
      </View>
      <Animated.View layout={layout} style={st.grid}>
        {(open ? list : top).map((c, i) => (
          <Rise key={`${c.id}-${c.character ?? ''}`} i={i < 3 ? i : i - 3} exiting={exitFade(140)} layout={layout}>
            <Person c={c} w={w} />
          </Rise>
        ))}
      </Animated.View>
    </View>
  );
}

function Person({ c, w }: { c: CastMember; w: number }) {
  const uri = profileUrl(c.photo);
  const initials = c.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('');
  return (
    <View style={{ width: w, gap: S(2) }} accessibilityLabel={c.character ? `${c.name} as ${c.character}` : c.name}>
      <View style={[st.photo, { width: w, height: Math.round(w * 1.25) }]}>
        {uri ? (
          <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" transition={150} />
        ) : (
          <T style={st.initials}>{initials}</T>
        )}
      </View>
      <View>
        <T style={st.name} numberOfLines={1}>{c.name}</T>
        {c.character ? <T v="small" numberOfLines={1}>{c.character}</T> : null}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: S(2) },
  chev: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.glass, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: S(4) },
  photo: { borderRadius: R.md + 4, overflow: 'hidden', backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: F.displayBold, fontSize: 24, lineHeight: 30, color: C.muted },
  name: { fontFamily: F.bodyMed, fontSize: 13.5, lineHeight: 19, color: C.text },
});
