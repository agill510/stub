import { useState } from 'react';
import { View } from 'react-native';

import { pickTextFile, saveFile, stamp } from '../lib/backup';
import { importCsv, moviesCsv } from '../lib/exportCsv';
import { useStore } from '../lib/store';
import { HAS_TMDB, movieDetails } from '../lib/tmdb';
import { Btn, Card, T } from './kit';
import { C, S } from './theme';

/** Export every watched film and the watchlist as a CSV (Numbers, Excel, Google Sheets), or add films from one. */
export function ExportCard() {
  const { state, set, remember } = useStore();
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const count = state.logs.length + state.watchlist.length;

  const exp = async () => {
    setMsg(null);
    try {
      if (await saveFile(`stub-movies-${stamp()}.csv`, moviesCsv(state), 'text/csv', 'public.comma-separated-values-text', 'Your Stub movies')) {
        setMsg({ text: 'Exported. It opens in Numbers, Excel or Google Sheets.' });
      }
    } catch {
      setMsg({ text: 'Couldn’t export. Try again.', bad: true });
    }
  };

  const imp = async () => {
    setMsg(null);
    try {
      const text = await pickTextFile(['text/csv', 'text/comma-separated-values', 'public.comma-separated-values-text']);
      if (text == null) return;
      const r = importCsv(state, text);
      if (!r.added) {
        setMsg({ text: r.skipped ? 'No films found. Use a CSV exported from Stub.' : 'Those films are already here.', bad: !!r.skipped });
        return;
      }
      set((cur) => importCsv(cur, text).state);
      setMsg({ text: `Added ${r.added} ${r.added === 1 ? 'entry' : 'entries'}.` });
      // Fill in posters and details for films the CSV couldn't carry.
      if (HAS_TMDB) {
        const missing = Object.values(r.state.movies).filter((m) => m.poster === undefined);
        for (const m of missing) {
          const d = await movieDetails(m.id).catch(() => null);
          if (d) remember(d);
        }
      }
    } catch {
      setMsg({ text: 'Couldn’t read that file.', bad: true });
    }
  };

  return (
    <Card style={{ gap: S(3) }}>
      <T v="h3">Spreadsheet</T>
      <T v="label">Export a .csv of every film you’ve watched (dates, ratings) and your watchlist, or import one to add films.</T>
      <View style={{ flexDirection: 'row', gap: S(2) }}>
        <Btn label="Export .csv" icon="download-outline" small onPress={exp} disabled={count === 0} style={{ flex: 1 }} />
        <Btn label="Import .csv" icon="push-outline" kind="ghost" small onPress={imp} style={{ flex: 1 }} />
      </View>
      {msg ? <T v="small" color={msg.bad ? C.danger : C.accent}>{msg.text}</T> : null}
    </Card>
  );
}
