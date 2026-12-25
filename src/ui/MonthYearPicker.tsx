import { ScrollView, StyleSheet, View } from 'react-native';
import { Press as Pressable } from './motion';

import { MON } from '../lib/dates';
import { T } from './kit';
import { C, F, R, S } from './theme';

/**
 * Rough date: pick a month, a year, or both. Tap a selected one again to clear it.
 * Months after this one are off when this year is chosen.
 */
export function MonthYearPicker({ month, year, onChange, today = new Date() }: { month: number | null; year: number | null; onChange: (month: number | null, year: number | null) => void; today?: Date }) {
  const thisYear = today.getFullYear();
  const years = Array.from({ length: 60 }, (_, i) => thisYear - i);
  return (
    <View style={{ gap: S(4), alignSelf: 'stretch' }}>
      <View style={{ gap: S(2) }}>
        <T v="small">Month</T>
        <View style={st.grid}>
          {MON.map((name, i) => {
            const future = year === thisYear && i > today.getMonth();
            const on = month === i;
            return (
              <Pressable
                key={name}
                disabled={future}
                onPress={() => onChange(on ? null : i, year)}
                style={[st.cell, on && st.on, future && { opacity: 0.3 }]}
                accessibilityState={{ selected: on, disabled: future }}>
                <T style={[st.text, on && { color: C.accentInk }]}>{name}</T>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={{ gap: S(2) }}>
        <T v="small">Year</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S(2) }}>
          {years.map((y) => {
            const on = year === y;
            return (
              <Pressable
                key={y}
                onPress={() => onChange(!on && y === thisYear && month != null && month > today.getMonth() ? null : month, on ? null : y)}
                style={[st.year, on && st.on]}
                accessibilityState={{ selected: on }}>
                <T style={[st.text, on && { color: C.accentInk }]}>{y}</T>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: S(2) },
  cell: { width: '22.5%', flexGrow: 1, height: 42, borderRadius: R.pill, backgroundColor: C.glass, alignItems: 'center', justifyContent: 'center' },
  year: { height: 42, paddingHorizontal: S(4), borderRadius: R.pill, backgroundColor: C.glass, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: C.accent },
  text: { fontFamily: F.bodyMed, fontSize: 15, color: C.text },
});
