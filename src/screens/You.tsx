import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { APP_NAME } from '../lib/env';
import { hoursLabel } from '../lib/stats';
import { useStore } from '../lib/store';
import { HAS_TMDB } from '../lib/tmdb';
import { Btn, Card, Confirm, Screen, Stat, T } from '../ui/kit';
import { AccountCard } from '../ui/Account';
import { ExportCard } from '../ui/ExportCard';
import { Logo } from '../ui/Logo';
import { TmdbLogo } from '../ui/TmdbLogo';
import { PhotoPicker } from '../ui/PhotoPicker';
import { C, F, R, S } from '../ui/theme';
import { Legal } from '../ui/Legal';

export default function You() {
  const { state, set, reset, cloud } = useStore();
  const [confirm, setConfirm] = useState(false);
  const minutes = state.logs.reduce((a, l) => a + (state.movies[l.movieId]?.runtime ?? 0), 0);
  const films = new Set(state.logs.map((l) => l.movieId)).size;

  return (
    <Screen title="You">
      <PhotoPicker photo={state.photo} onChange={(photo) => set((s) => ({ ...s, photo }))} />

      <Card style={{ gap: S(3) }}>
        <T v="label">Your name</T>
        <TextInput
          value={state.name}
          onChangeText={(name) => set((s) => ({ ...s, name }))}
          placeholder="Add your name"
          placeholderTextColor={C.faint}
          style={st.input}
        />
      </Card>

      <Card style={{ flexDirection: 'row', gap: S(3) }}>
        <Stat value={String(films)} label="films seen" />
        <Stat value={hoursLabel(minutes)} label="all time" />
        <Stat value={String(state.watchlist.length)} label="to watch" />
      </Card>

      <Card style={{ gap: S(3) }}>
        <T v="h3">About</T>
        <T v="label">Everything you log is saved on this phone. Sign in to back it up and use it on other devices.</T>
        <View style={st.tmdb}>
          <T v="small" style={{ flex: 1 }}>
            {HAS_TMDB
              ? 'This product uses the TMDB API but is not endorsed or certified by TMDB.'
              : 'Running on sample films. Real search and posters come from TMDB once the key is added.'}
          </T>
        </View>
      </Card>

      <AccountCard cloud={cloud} appName={APP_NAME} />
      <Legal />

      <ExportCard />

      <Btn label="Erase everything" kind="danger" icon="trash-outline" onPress={() => setConfirm(true)} />

      <View style={{ alignItems: 'center', gap: S(2), marginTop: S(6) }}>
        <View style={{ opacity: 0.6, alignItems: 'center', gap: S(2) }}>
          <Logo size={40} bare />
          <T v="small">{APP_NAME} 1.0</T>
        </View>
        {HAS_TMDB ? (
          <View style={{ alignItems: 'center', gap: S(2), marginTop: S(4), opacity: 0.55 }}>
            <TmdbLogo width={84} />
            <T v="small" style={{ fontSize: 11, textAlign: 'center', color: C.faint }}>Film data and posters from TMDB</T>
          </View>
        ) : null}
      </View>

      <Confirm open={confirm} title="Erase everything?" body="Your diary, ratings and watchlist will be deleted from this phone." yes="Erase" danger onYes={reset} onClose={() => setConfirm(false)} />
    </Screen>
  );
}

const st = StyleSheet.create({
  input: { height: 52, borderRadius: R.pill, backgroundColor: C.glass, paddingHorizontal: S(5), color: C.text, fontFamily: F.body, fontSize: 15 },
  tmdb: { flexDirection: 'row', gap: S(3), alignItems: 'center', paddingTop: S(1) },
});
