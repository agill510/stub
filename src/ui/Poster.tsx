import { Image } from 'expo-image';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { HAS_TMDB, posterUrl } from '../lib/tmdb';
import type { Movie } from '../lib/types';
import { C, F } from './theme';

/** A 2:3 film poster. Real TMDB artwork when there is a key; otherwise a drawn colour card with the title. */
export function Poster({ movie, width, style, radius = 16 }: { movie: Movie; width: number; style?: StyleProp<ViewStyle>; radius?: number }) {
  const h = Math.round(width * 1.5);
  const uri = HAS_TMDB ? posterUrl(movie.poster, width > 160 ? 'w500' : width > 90 ? 'w342' : 'w185') : null;
  const box = [{ width, height: h, borderRadius: radius }, s.box, style];
  if (uri) return <Image source={{ uri }} style={box as object} contentFit="cover" transition={150} accessibilityLabel={movie.title} recyclingKey={String(movie.id)} />;
  const big = width >= 140;
  return (
    <View style={[box, { backgroundColor: movie.tint ?? C.surface2, padding: Math.max(6, width * 0.08), justifyContent: 'flex-end' }]} accessibilityLabel={movie.title}>
      <Text numberOfLines={4} style={{ fontFamily: F.displayBold, color: '#F4F8FF', letterSpacing: -0.2, fontSize: Math.max(11, width * (big ? 0.1 : 0.105)), lineHeight: Math.max(13, width * (big ? 0.14 : 0.155)) }}>
        {movie.title}
      </Text>
      {width >= 70 && movie.year ? <Text style={{ fontFamily: F.bodyMed, color: 'rgba(244,248,255,0.62)', fontSize: Math.max(9, width * 0.07), marginTop: 3 }}>{movie.year}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  box: { overflow: 'hidden', backgroundColor: C.surface2 },
});
