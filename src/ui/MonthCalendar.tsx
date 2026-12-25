import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Press as Pressable, Rise } from './motion';

import { dayKey, MONTHS, pad } from '../lib/dates';
import { Icon, T } from './kit';
import { C, F, S } from './theme';

const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** A month grid for picking a day. Opens on the selected day's month; days after today can't be picked. */
export function MonthCalendar({ value, onChange, today = new Date() }: { value: string | null; onChange: (k: string) => void; today?: Date }) {
  const start = value ? new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, 1) : new Date(today.getFullYear(), today.getMonth(), 1);
  const [month, setMonth] = useState(start);
  const y = month.getFullYear();
  const m = month.getMonth();
  const first = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  const todayKey = dayKey(today);
  const atNow = y === today.getFullYear() && m === today.getMonth();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const shift = (n: number) => setMonth(new Date(y, m + n, 1));

  return (
    <View style={{ gap: S(3), alignSelf: 'stretch' }}>
      <View style={st.head}>
        <Pressable onPress={() => shift(-1)} style={st.nav} accessibilityLabel="Previous month" hitSlop={6}>
          <Icon name="chevron-back" size={20} />
        </Pressable>
        <T style={st.title}>{MONTHS[m]} {y}</T>
        <Pressable onPress={() => shift(1)} disabled={atNow} style={[st.nav, atNow && { opacity: 0.25 }]} accessibilityLabel="Next month" hitSlop={6}>
          <Icon name="chevron-forward" size={20} />
        </Pressable>
      </View>
      <View style={st.row}>
        {WEEK.map((d, i) => (
          <T key={i} v="small" style={st.wd}>{d}</T>
        ))}
      </View>
      <Rise key={`${y}-${m}`} fade style={st.grid}>
        {cells.map((d, i) => {
          if (!d) return <View key={i} style={st.cell} />;
          const k = `${y}-${pad(m + 1)}-${pad(d)}`;
          const future = k > todayKey;
          const on = k === value;
          const isToday = k === todayKey;
          return (
            <Pressable key={i} style={st.cell} disabled={future} onPress={() => onChange(k)} accessibilityLabel={k} accessibilityState={{ selected: on, disabled: future }}>
              <View style={[st.dot, on && { backgroundColor: C.accent }, !on && isToday && { borderWidth: 1, borderColor: C.accent }]}>
                <T style={[st.num, future && { color: C.faint, opacity: 0.5 }, on && { color: C.accentInk }]}>{d}</T>
              </View>
            </Pressable>
          );
        })}
      </Rise>
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nav: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.glass, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: F.bodyBold, fontSize: 16 },
  row: { flexDirection: 'row' },
  wd: { flex: 1, textAlign: 'center', color: C.faint },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: 42, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  num: { fontFamily: F.bodyMed, fontSize: 15, color: C.text },
});
