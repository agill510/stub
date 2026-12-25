import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MOVIE_GENRES } from '../lib/genres';
import { useStore } from '../lib/store';
import type { Profile } from '../lib/types';
import { Btn, Chip, IconBtn, T } from '../ui/kit';
import { Logo } from '../ui/Logo';
import { Press as Pressable, Rise } from '../ui/motion';
import { PhotoCircle } from '../ui/PhotoPicker';
import { C, F, R, S } from '../ui/theme';

const toggle = <V,>(list: V[] | undefined, v: V) => (list?.includes(v) ? list.filter((x) => x !== v) : [...(list ?? []), v]);

/** Sign-up after the account: name + photo, then age + hometown, then favourite genres. Everything after the name can be skipped. */
export default function Onboarding() {
  const { set } = useStore();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [p, setP] = useState<Profile>({});
  const patch = (x: Partial<Profile>) => setP((o) => ({ ...o, ...x }));
  const first = name.trim().split(' ')[0];

  const steps: { kicker: string; title: string; sub: string; body: ReactNode; ok?: boolean }[] = [
    {
      kicker: 'Almost there',
      title: 'Let’s save you a seat.',
      sub: 'Add your name and a photo for your profile.',
      ok: name.trim().length > 0,
      body: (
        <View style={{ gap: S(6) }}>
          <View style={{ alignItems: 'center' }}>
            <PhotoCircle photo={photo} onChange={setPhoto} size={128} />
          </View>
          <View style={{ gap: S(3) }}>
            <T v="label">What should we call you?</T>
            <TextInput value={name} onChangeText={setName} placeholder="Your first name" placeholderTextColor={C.faint} style={st.input} returnKeyType="next" onSubmitEditing={() => name.trim() && setStep(1)} autoCapitalize="words" />
          </View>
        </View>
      ),
    },
    {
      kicker: first ? `Nice to meet you, ${first}` : 'About you',
      title: 'A little about you.',
      sub: 'Your age and hometown help us pick films for you.',
      body: (
        <View style={{ gap: S(7) }}>
          <View style={{ gap: S(3) }}>
            <T v="label">How old are you?</T>
            <AgePicker value={p.age} onChange={(age) => patch({ age })} />
          </View>
          <View style={{ gap: S(3) }}>
            <T v="label">Where’s your hometown?</T>
            <TextInput value={p.home ?? ''} onChangeText={(home) => patch({ home })} placeholder="e.g. Fremont, CA" placeholderTextColor={C.faint} style={st.input} autoCapitalize="words" returnKeyType="done" />
          </View>
        </View>
      ),
    },
    {
      kicker: 'Your taste',
      title: 'Which genres do you love?',
      sub: 'Pick as many as you like. We’ll use them to recommend films.',
      body: (
        <View style={st.wrapRow}>
          {MOVIE_GENRES.map((g) => (
            <Chip key={g.id} label={g.name} on={p.genres?.includes(g.id)} onPress={() => patch({ genres: toggle(p.genres, g.id) })} />
          ))}
        </View>
      ),
    },
  ];

  const last = step === steps.length - 1;
  const cur = steps[step];
  const finish = () => set((s) => ({ ...s, onboarded: true, name: name.trim(), photo, profile: { ...p, home: p.home?.trim() || undefined } }));
  const next = () => (last ? finish() : setStep(step + 1));

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1, paddingTop: insets.top + S(10), paddingBottom: insets.bottom + S(6) }}>
        <View style={[st.pad, st.top]}>
          <Logo size={84} />
          <View style={{ alignItems: 'flex-end', gap: S(2) }}>
            {step > 0 && !last ? (
              <Pressable onPress={next} hitSlop={10} accessibilityRole="button">
                <T v="label" style={{ fontFamily: F.bodyMed }}>Skip</T>
              </Pressable>
            ) : null}
            <Dots n={steps.length} at={step} />
          </View>
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={[st.pad, { paddingTop: S(6), paddingBottom: S(6), gap: S(7) }]} keyboardShouldPersistTaps="handled">
          <Rise key={step} style={{ gap: S(7) }}>
            <View style={{ gap: S(2) }}>
              <T v="label" color={C.accent} style={{ fontFamily: F.bodyMed }}>{cur.kicker}</T>
              <T v="h1" style={{ fontSize: 34, lineHeight: 42, letterSpacing: -0.6 }}>{cur.title}</T>
              <T v="label" style={{ fontSize: 15, lineHeight: 22 }}>{cur.sub}</T>
            </View>
            {cur.body}
          </Rise>
        </ScrollView>
        <View style={[st.pad, { flexDirection: 'row', gap: S(3) }]}>
          {step > 0 ? <Btn label="Back" kind="ghost" onPress={() => setStep(step - 1)} style={{ minWidth: 104 }} /> : null}
          <Btn label={last ? 'Start logging' : 'Continue'} onPress={next} disabled={cur.ok === false} style={{ flex: 1 }} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Dots({ n, at }: { n: number; at: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={{ width: i === at ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i <= at ? C.accent : C.glassStrong }} />
      ))}
    </View>
  );
}

function AgePicker({ value, onChange }: { value?: number | null; onChange: (n: number) => void }) {
  const n = value ?? 21;
  const bump = (d: number) => onChange(Math.max(13, Math.min(99, n + d)));
  return (
    <View style={{ gap: S(4) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconBtn icon="remove" label="Younger" size={52} round onPress={() => bump(-1)} />
        <T style={{ fontFamily: F.display, fontSize: 64, lineHeight: 72, color: value == null ? C.faint : C.text }}>{n}</T>
        <IconBtn icon="add" label="Older" size={52} round onPress={() => bump(1)} />
      </View>
      <View style={st.wrapRow}>
        {[18, 21, 25, 30, 40, 50].map((a) => (
          <Chip key={a} label={String(a)} on={value === a} onPress={() => onChange(a)} />
        ))}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  pad: { paddingHorizontal: S(6) },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: S(2) },
  input: { height: 56, borderRadius: R.pill, backgroundColor: C.glass, paddingHorizontal: S(5), color: C.text, fontFamily: F.body, fontSize: 15 },
});
