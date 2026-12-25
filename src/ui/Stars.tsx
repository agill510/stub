import { View } from 'react-native';
import { Pop, Press as Pressable } from './motion';

import { Icon, type IconName } from './kit';
import { C } from './theme';

const iconFor = (v: number, i: number): IconName => (v >= i + 1 ? 'star' : v >= i + 0.5 ? 'star-half' : 'star-outline');

/** Read-only stars, e.g. under a poster. */
export function Stars({ value, size = 12, color = C.star, empty }: { value: number; size?: number; color?: string; empty?: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 1 }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const v = iconFor(value, i);
        if (v === 'star-outline') return empty ? <Icon key={i} name={v} size={size} color={empty} /> : null;
        return <Icon key={i} name={v} size={size} color={color} />;
      })}
    </View>
  );
}

/** Tap the left half of a star for a half, the right half for a whole. Tap the current rating again to clear it. */
export function StarInput({ value, onChange, size = 38 }: { value: number | null; onChange: (v: number | null) => void; size?: number }) {
  const v = value ?? 0;
  return (
    <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole="adjustable" accessibilityLabel={`Rating ${v} of 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} style={{ width: size, height: size }}>
          <Pop on={iconFor(v, i)}>
            <Icon name={iconFor(v, i)} size={size} color={v > i ? C.star : C.line} />
          </Pop>
          <View style={{ position: 'absolute', inset: 0, flexDirection: 'row' }}>
            {[0.5, 1].map((h) => {
              const nv = i + h;
              return <Pressable key={h} scale={1} style={{ flex: 1 }} onPress={() => onChange(nv === value ? null : nv)} accessibilityLabel={`${nv} stars`} hitSlop={4} />;
            })}
          </View>
        </View>
      ))}
    </View>
  );
}
