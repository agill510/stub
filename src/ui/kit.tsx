import { WEB_APP } from '../lib/env';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurView } from 'expo-blur';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import { Animated, Press as Pressable, Rise, SPRING, usePresence } from './motion';
import { interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, F, R, S } from './theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export const Icon = ({ name, size = 20, color = C.text }: { name: IconName; size?: number; color?: string }) => (
  <Ionicons name={name} size={size} color={color} />
);

type TProps = TextProps & { v?: 'h1' | 'h2' | 'h3' | 'num' | 'body' | 'label' | 'small'; color?: string };
export function T({ v = 'body', color, style, ...rest }: TProps) {
  return <Text {...rest} style={[t[v], color ? { color } : null, style]} />;
}

const t = StyleSheet.create({
  h1: { fontFamily: F.display, fontSize: 30, lineHeight: 38, color: C.text, letterSpacing: -0.3 },
  h2: { fontFamily: F.display, fontSize: 21, lineHeight: 28, color: C.text, letterSpacing: -0.1 },
  h3: { fontFamily: F.displayMed, fontSize: 16, lineHeight: 22, color: C.text },
  num: { fontFamily: F.display, fontSize: 28, lineHeight: 34, color: C.text, letterSpacing: -0.3 },
  body: { fontFamily: F.body, fontSize: 15, lineHeight: 22, color: C.text },
  label: { fontFamily: F.body, fontSize: 14, lineHeight: 20, color: C.muted },
  small: { fontFamily: F.body, fontSize: 12.5, lineHeight: 18, color: C.muted },
});

/** Frosted glass: a blur of whatever sits behind, tinted cool. Used for chips, icon buttons and the tab bar. */
export function Glass({ children, style, strong }: { children?: ReactNode; style?: StyleProp<ViewStyle>; strong?: boolean }) {
  return (
    <View style={[{ overflow: 'hidden' }, style]}>
      <BlurView intensity={strong ? 40 : 28} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: strong ? 'rgba(40,52,68,0.55)' : C.glass }]} />
      {children}
    </View>
  );
}

/** A frosted rounded-square icon button, for sitting on top of artwork. */
export function IconBtn({ icon, onPress, label, size = 46, color = C.text, round }: { icon: IconName; onPress: () => void; label: string; size?: number; color?: string; round?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={({ pressed }) => pressed && { opacity: 0.75, transform: [{ scale: 0.96 }] }}>
      <Glass strong style={{ width: size, height: size, borderRadius: round ? size / 2 : size * 0.32, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={Math.round(size * 0.46)} color={color} />
      </Glass>
    </Pressable>
  );
}

/** A small frosted label pill, e.g. "1h 41m" or a genre. */
export function Pill({ label, icon, iconColor, color = C.text }: { label: string; icon?: IconName; iconColor?: string; color?: string }) {
  return (
    <View style={k.pill}>
      {icon ? <Icon name={icon} size={14} color={iconColor ?? color} /> : null}
      <Text style={[k.pillText, { color }]}>{label}</Text>
    </View>
  );
}

/** Section heading with an optional quiet action on the right, like "For you   See all". */
export function SectionHead({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={[k.row, { justifyContent: 'space-between', marginTop: S(2) }]}>
      <T v="h2">{title}</T>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <T v="label">{action}</T>
        </Pressable>
      ) : action ? (
        <T v="label">{action}</T>
      ) : null}
    </View>
  );
}

export function Card({ children, style, onPress, i = 0 }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; i?: number }) {
  const body = (
    <Rise i={i} style={[k.card, style]}>
      {children}
    </Rise>
  );
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.75 }}>
      {body}
    </Pressable>
  );
}

type BtnProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost' | 'danger' | 'quiet';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  small?: boolean;
};
export function Btn({ label, onPress, kind = 'primary', icon, style, disabled, small }: BtnProps) {
  const fg = kind === 'primary' ? C.accentInk : kind === 'danger' ? C.danger : kind === 'quiet' ? C.muted : C.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        k.btn,
        small && k.btnSmall,
        kind === 'primary' && { backgroundColor: C.accent },
        kind === 'ghost' && { backgroundColor: C.glass },
        kind === 'danger' && { backgroundColor: C.dangerBg },
        kind === 'quiet' && { backgroundColor: 'transparent' },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.8 },
        style,
      ]}>
      {icon ? <Icon name={icon} size={small ? 16 : 19} color={fg} /> : null}
      <Text style={[k.btnText, small && { fontSize: 14 }, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[k.chip, on && { backgroundColor: C.accent }]}>
      <Text style={[k.chipText, on && { color: C.accentInk }]}>{label}</Text>
    </Pressable>
  );
}

export function Screen({ children, title, right, scroll = true }: { children: ReactNode; title?: string; right?: ReactNode; scroll?: boolean }) {
  const insets = useSafeAreaInsets();
  const head = title ? (
    <View style={[k.head, { zIndex: 30, elevation: 30 }]}>
      <T v="h1">{title}</T>
      {right}
    </View>
  ) : null;
  if (!scroll)
    return (
      <View style={{ flex: 1, paddingTop: insets.top + S(WEB_APP ? 5 : 3) }}>
        {head}
        {children}
      </View>
    );
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingTop: insets.top + S(WEB_APP ? 5 : 3), paddingBottom: insets.bottom + S(32), paddingHorizontal: S(5), gap: S(5) }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled">
      {head}
      {children}
    </ScrollView>
  );
}

/** Bottom sheet built on Modal so it works the same on iOS, Android and web. */
export function Sheet({ open, onClose, children, full }: { open: boolean; onClose: () => void; children: ReactNode; full?: boolean }) {
  const insets = useSafeAreaInsets();
  const [mounted, p] = usePresence(open);
  const scrim = useAnimatedStyle(() => ({ opacity: p.value }));
  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(p.value, [0, 1], [520, 0]) }] }));
  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[k.scrim, scrim]}>
        <Pressable style={{ flex: 1 }} scale={1} onPress={onClose} accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View style={[k.sheet, full && { top: insets.top + S(4) }, { paddingBottom: insets.bottom + S(5) }, panel]}>
        <View style={k.grab} />
        {children}
      </Animated.View>
    </Modal>
  );
}

/** In-app confirm, since alert() is unavailable in some hosts. */
export function Confirm({ open, title, body, yes, no = 'Cancel', onYes, onClose, danger, stack }: { open: boolean; title: string; body?: string; yes: string; no?: string; onYes: () => void; onClose: () => void; danger?: boolean; stack?: boolean }) {
  return (
    <ConfirmShell open={open} onClose={onClose}>
          <T v="h3">{title}</T>
          {body ? <T v="label" style={{ marginTop: S(2) }}>{body}</T> : null}
          <View style={{ flexDirection: stack ? 'column-reverse' : 'row', gap: S(2), marginTop: S(5) }}>
            <Btn label={no} kind="ghost" onPress={onClose} style={stack ? undefined : { flex: 1 }} />
            <Btn label={yes} kind={danger ? 'danger' : 'primary'} onPress={() => { onClose(); onYes(); }} style={stack ? undefined : { flex: 1 }} />
          </View>
    </ConfirmShell>
  );
}

/** Dim the screen and let the dialog spring up from slightly smaller; reverse on close. */
function ConfirmShell({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const [mounted, p] = usePresence(open, 180);
  const scrim = useAnimatedStyle(() => ({ opacity: p.value }));
  const box = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ scale: interpolate(p.value, [0, 1], [0.92, 1]) }, { translateY: interpolate(p.value, [0, 1], [12, 0]) }] }));
  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[k.center, scrim]}>
        <Animated.View style={[k.dialog, box]}>{children}</Animated.View>
      </Animated.View>
    </Modal>
  );
}

export function Stat({ value, label, accent }: { value: string; label: string; accent?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <T v="num" color={accent}>{value}</T>
      <T v="small">{label}</T>
    </View>
  );
}

export const k = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: R.lg, padding: S(5) },
  btn: { minHeight: 54, borderRadius: R.pill, paddingHorizontal: S(6), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S(2) },
  btnSmall: { minHeight: 42, paddingHorizontal: S(4) },
  btnText: { fontFamily: F.bodyBold, fontSize: 15, letterSpacing: 0.1 },
  chip: { paddingHorizontal: S(4), height: 38, borderRadius: R.pill, justifyContent: 'center', backgroundColor: C.glass },
  chipText: { fontFamily: F.bodyMed, fontSize: 14, color: C.text },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 34, paddingHorizontal: S(4), borderRadius: R.pill, backgroundColor: C.glass },
  pillText: { fontFamily: F.bodyMed, fontSize: 13, lineHeight: 18 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 0, marginBottom: S(1) },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(4,9,16,0.66)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '92%', backgroundColor: C.surface, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, paddingHorizontal: S(5), paddingTop: S(2) },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.glassStrong, marginBottom: S(3) },
  center: { flex: 1, backgroundColor: 'rgba(4,9,16,0.7)', alignItems: 'center', justifyContent: 'center', padding: S(6) },
  dialog: { width: '100%', maxWidth: 380, backgroundColor: C.surface, borderRadius: R.lg, padding: S(6) },
  row: { flexDirection: 'row', alignItems: 'center' },
  divider: { height: 1, backgroundColor: C.line },
});

/** Two or three equal options in a pill, e.g. Watched / Watchlist. */
export function Segment<V extends string>({ value, options, onChange, variant = 'pill' }: { value: V; options: { id: V; label: string }[]; onChange: (v: V) => void; variant?: 'pill' | 'text' }) {
  if (variant === 'text')
    return (
      <View style={seg.textWrap}>
        {options.map((o) => {
          const on = o.id === value;
          return (
            <Pressable key={o.id} onPress={() => onChange(o.id)} hitSlop={8} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <Text style={[seg.textItem, on && seg.textOn]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    );
  return <PillSegment value={value} options={options} onChange={onChange} />;
}

/** Pill segment with a highlight that slides to the chosen option. */
function PillSegment<V extends string>({ value, options, onChange }: { value: V; options: { id: V; label: string }[]; onChange: (v: V) => void }) {
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.id === value));
  const x = useSharedValue(idx);
  useEffect(() => {
    x.value = withSpring(idx, SPRING);
  }, [idx, x]);
  const itemW = w ? (w - 8) / options.length : 0;
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * itemW }] }));
  return (
    <View style={seg.wrap} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {itemW ? <Animated.View pointerEvents="none" style={[seg.thumb, { width: itemW }, slide]} /> : null}
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable key={o.id} onPress={() => onChange(o.id)} scale={0.97} style={seg.item} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <Text style={[seg.text, on && { color: C.accentInk }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const seg = StyleSheet.create({
  wrap: { flexDirection: 'row', alignSelf: 'stretch', backgroundColor: C.glass, borderRadius: R.pill, padding: 4 },
  item: { flex: 1, height: 38, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  thumb: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: R.pill, backgroundColor: C.accent },
  text: { fontFamily: F.bodyBold, fontSize: 14, color: C.muted },
  textWrap: { flexDirection: 'row', alignItems: 'baseline', gap: S(6) },
  textItem: { fontFamily: F.bodyMed, fontSize: 17, lineHeight: 24, color: C.faint },
  textOn: { fontFamily: F.displayBold, fontSize: 21, lineHeight: 28, color: C.text },
});

/** Centered empty state with one action. */
export function Empty({ icon, title, body, action, onAction }: { icon: IconName; title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: S(14), paddingHorizontal: S(6), gap: S(2) }}>
      <Icon name={icon} size={34} color={C.faint} />
      <T v="h2" style={{ textAlign: 'center', marginTop: S(2) }}>{title}</T>
      <T v="label" style={{ textAlign: 'center' }}>{body}</T>
      {action && onAction ? <Btn label={action} onPress={onAction} small style={{ marginTop: S(4) }} /> : null}
    </View>
  );
}
