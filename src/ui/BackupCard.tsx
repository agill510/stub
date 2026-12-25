import { useState } from 'react';
import { View } from 'react-native';

import { readBackup, saveBackup } from '../lib/backup';
import { Btn, Card, Confirm, T } from './kit';
import { C, S } from './theme';

const when = (iso?: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

/** Save a backup file / restore from one. `lastBackup` is an ISO time kept in the app's own state. */
export function BackupCard<T>({ app, data, lastBackup, onSaved, onRestore }: { app: string; data: T; lastBackup?: string | null; onSaved: (iso: string) => void; onRestore: (data: T) => void }) {
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [pending, setPending] = useState<{ data: T; savedAt: string } | null>(null);
  const last = when(lastBackup);

  const save = async () => {
    setMsg(null);
    try {
      if (await saveBackup(app, data)) {
        const now = new Date().toISOString();
        onSaved(now);
        setMsg({ text: 'Backup ready. Keep it in Files or iCloud Drive.' });
      }
    } catch {
      setMsg({ text: 'Couldn’t make the backup. Try again.', bad: true });
    }
  };

  const restore = async () => {
    setMsg(null);
    const r = await readBackup<T>(app);
    if (r.ok) setPending({ data: r.data, savedAt: r.savedAt });
    else if (r.reason === 'wrong-app') setMsg({ text: `That file isn’t a ${app} backup.`, bad: true });
    else if (r.reason === 'unreadable') setMsg({ text: 'Couldn’t read that file.', bad: true });
  };

  return (
    <Card style={{ gap: S(3) }}>
      <T v="h3">Backup</T>
      <T v="label">
        Everything lives on this phone. Save a backup file now and then, and restore it if the app is ever wiped or you switch phones.
      </T>
      <T v="small" color={last ? C.muted : C.accent}>{last ? `Last backup: ${last}` : 'No backup yet'}</T>
      <View style={{ flexDirection: 'row', gap: S(2) }}>
        <Btn label="Save backup" icon="cloud-upload-outline" small onPress={save} style={{ flex: 1 }} />
        <Btn label="Restore" icon="cloud-download-outline" kind="ghost" small onPress={restore} style={{ flex: 1 }} />
      </View>
      {msg ? <T v="small" color={msg.bad ? C.danger : C.accent}>{msg.text}</T> : null}
      <Confirm
        open={!!pending}
        title="Restore this backup?"
        body={`Everything on this phone will be replaced with the backup${when(pending?.savedAt) ? ` from ${when(pending?.savedAt)}` : ''}.`}
        yes="Restore"
        onYes={() => {
          if (pending) onRestore(pending.data);
          setMsg({ text: 'Restored.' });
        }}
        onClose={() => setPending(null)}
      />
    </Card>
  );
}
