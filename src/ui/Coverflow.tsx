import { useEffect, useRef, useState } from 'react';
import Reanimated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Animated, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Press as Pressable, SPRING } from './motion';

import type { Movie } from '../lib/types';
import { Poster } from './Poster';
import { C, S } from './theme';

/**
 * A coverflow carousel of big rounded posters: the centre card is full size,
 * its neighbours shrink, tilt away and tuck in behind it. Swipe or tap a side card to move.
 */
export function Coverflow({ movies, onOpen, onIndex, initial = 0 }: { movies: Movie[]; onOpen: (m: Movie) => void; onIndex?: (i: number) => void; initial?: number }) {
  const { width: win } = useWindowDimensions();
  const W = Math.min(win, 520);
  const cardW = Math.round(Math.min(W * 0.56, 270));
  const cardH = Math.round(cardW * 1.5);
  const step = Math.round(cardW * 0.74);
  const side = (W - step) / 2;
  const [x] = useState(() => new Animated.Value(initial * step));
  const ref = useRef<ScrollViewLike>(null);
  const [active, setActive] = useState(initial);

  // Start on the chosen card once the row has its width (contentOffset alone isn't honoured on web).
  const placed = useRef(false);
  const place = () => {
    if (placed.current || !initial) return;
    placed.current = true;
    ref.current?.scrollTo({ x: initial * step, animated: false });
  };

  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { x } } }], {
    useNativeDriver: Platform.OS !== 'web',
    listener: (e: { nativeEvent: { contentOffset: { x: number } } }) => {
      const i = Math.max(0, Math.min(movies.length - 1, Math.round(e.nativeEvent.contentOffset.x / step)));
      if (i !== active) {
        setActive(i);
        onIndex?.(i);
      }
    },
  });

  return (
    <View style={{ marginHorizontal: -S(5), height: cardH + S(6) }}>
      <Animated.ScrollView
        ref={ref as never}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        contentOffset={{ x: initial * step, y: 0 }}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onContentSizeChange={place}
        contentContainerStyle={{ paddingHorizontal: side, paddingVertical: S(3), alignItems: 'center' }}>
        {movies.map((m, i) => {
          const d = Animated.divide(Animated.subtract(x, i * step), step);
          const scale = d.interpolate({ inputRange: [-2, -1, 0, 1, 2], outputRange: [0.7, 0.82, 1, 0.82, 0.7], extrapolate: 'clamp' });
          const rotateY = d.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-22deg', '0deg', '22deg'], extrapolate: 'clamp' });
          const opacity = d.interpolate({ inputRange: [-3, -1, 0, 1, 3], outputRange: [0, 0.75, 1, 0.75, 0], extrapolate: 'clamp' });
          // Pull neighbours toward the centre so they sit behind the main card.
          const tx = d.interpolate({ inputRange: [-2, -1, 0, 1, 2], outputRange: [-cardW * 0.62, -cardW * 0.28, 0, cardW * 0.28, cardW * 0.62], extrapolate: 'clamp' });
          const z = 100 - Math.abs(i - active) * 10;
          return (
            <View key={m.id} style={{ width: step, height: cardH, alignItems: 'center', zIndex: z, elevation: z }}>
              <Animated.View style={[st.card, { width: cardW, height: cardH, marginHorizontal: (step - cardW) / 2, opacity, transform: [{ perspective: 900 }, { translateX: tx }, { rotateY }, { scale }] }]}>
                <Pressable
                  onPress={() => (i === active ? onOpen(m) : ref.current?.scrollTo({ x: i * step, animated: true }))}
                  accessibilityRole="button"
                  accessibilityLabel={i === active ? `Open ${m.title}` : `Show ${m.title}`}>
                  <Poster movie={m} width={cardW} radius={30} />
                </Pressable>
              </Animated.View>
            </View>
          );
        })}
      </Animated.ScrollView>
    </View>
  );
}

type ScrollViewLike = { scrollTo: (o: { x: number; animated: boolean }) => void };

/** Small page dots under the carousel. */
export function Dots({ count, active }: { count: number; active: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6, alignSelf: 'center', alignItems: 'center' }}>
      {Array.from({ length: count }, (_, i) => (
        <Dot key={i} on={i === active} />
      ))}
    </View>
  );
}

function Dot({ on }: { on: boolean }) {
  const v = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    v.value = withSpring(on ? 1 : 0, SPRING);
  }, [on, v]);
  const style = useAnimatedStyle(() => ({ width: 5 + v.value * 13, backgroundColor: interpolateColor(v.value, [0, 1], [C.faint, C.accent]) }));
  return <Reanimated.View style={[st.dot, style]} />;
}

const st = StyleSheet.create({
  card: { borderRadius: 30, shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 28, shadowOffset: { width: 0, height: 16 } },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.faint },
  dotOn: { width: 18, backgroundColor: C.accent },
});
