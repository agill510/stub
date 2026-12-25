import { MON, MONTHS, niceDay, sortKey, uid } from './dates';
import type { State } from './types';

const cell = (v: string | number | undefined | null) => {
  const t = v == null ? '' : String(v);
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

/** "Nov 30, 2026" for exact days; otherwise the app's own wording ("May 2026", "Date unknown"). */
const when = (k: string | null) => (k && k.length === 10 ? `${MON[Number(k.slice(5, 7)) - 1]} ${Number(k.slice(8))}, ${k.slice(0, 4)}` : niceDay(k));

/** Watched films (one row per viewing, newest first) then the watchlist, as a spreadsheet-friendly CSV. */
export function moviesCsv(s: State): string {
  const head = ['List', 'Title', 'Year', 'Date watched', 'Your rating', 'Director', 'Runtime (min)', 'Genres', 'TMDB link'];
  const row = (list: string, id: number, date: string) => {
    const m = s.movies[String(id)];
    return [list, m?.title ?? `Film ${id}`, m?.year, date, s.ratings[String(id)], m?.director, m?.runtime, m?.genres?.join(' / '), `https://www.themoviedb.org/movie/${id}`];
  };
  const watched = [...s.logs]
    .sort((a, b) => sortKey(b.date).localeCompare(sortKey(a.date)) || b.at - a.at)
    .map((l) => row('Watched', l.movieId, when(l.date)));
  const later = s.watchlist.map((w) => row('Watchlist', w.id, ''));
  return '﻿' + [head, ...watched, ...later].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

/** Split CSV text into rows of cells (handles quotes, doubled quotes, CRLF and a BOM). */
function parseRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let q = false;
  const t = text.replace(/^﻿/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"' && t[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      row.push(cur); cur = '';
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cur += c;
  }
  row.push(cur);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

const monthIdx = (name: string) => MONTHS.findIndex((m) => m.toLowerCase().startsWith(name.slice(0, 3).toLowerCase()));
const p2 = (n: number) => String(n).padStart(2, '0');

/** Turn the export's wording back into the app's date keys. Also takes YYYY-MM-DD as typed. */
export function parseWhen(raw: string): string | null {
  const s = raw.trim();
  if (!s || (/unknown$/i.test(s) && !/,\s*year unknown/i.test(s))) return null;
  if (/^\d{4}-\d{2}(-\d{2})?$/.test(s) || /^\d{4}$/.test(s)) return s;
  let m = s.match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
  if (m && monthIdx(m[1]) >= 0) return `${m[3]}-${p2(monthIdx(m[1]) + 1)}-${p2(Number(m[2]))}`;
  m = s.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (m && monthIdx(m[1]) >= 0) return `${m[2]}-${p2(monthIdx(m[1]) + 1)}`;
  m = s.match(/^Sometime in (\d{4})$/i);
  if (m) return m[1];
  m = s.match(/^([A-Za-z]+),\s*year unknown$/i);
  if (m && monthIdx(m[1]) >= 0) return `--${p2(monthIdx(m[1]) + 1)}`;
  return null;
}

/** Add the films in an exported CSV to the current state (nothing is removed). Rows without a TMDB link are skipped. */
export function importCsv(s: State, text: string): { state: State; added: number; skipped: number } {
  const rows = parseRows(text);
  const head = (rows.shift() ?? []).map((h) => h.trim().toLowerCase());
  const col = (name: string) => head.indexOf(name);
  const [cList, cTitle, cYear, cDate, cRate, cDir, cRun, cGen, cLink] = ['list', 'title', 'year', 'date watched', 'your rating', 'director', 'runtime (min)', 'genres', 'tmdb link'].map(col);
  const next: State = { ...s, movies: { ...s.movies }, logs: [...s.logs], watchlist: [...s.watchlist], ratings: { ...s.ratings } };
  let added = 0;
  let skipped = 0;
  let at = Date.now();
  for (const r of rows) {
    const id = Number((r[cLink] ?? '').match(/movie\/(\d+)/)?.[1]);
    if (!id) { skipped++; continue; }
    const key = String(id);
    const old = next.movies[key];
    next.movies[key] = {
      ...old,
      id,
      title: old?.title ?? r[cTitle] ?? `Film ${id}`,
      year: old?.year ?? (Number(r[cYear]) || undefined),
      director: old?.director ?? (r[cDir] || undefined),
      runtime: old?.runtime ?? (Number(r[cRun]) || undefined),
      genres: old?.genres ?? (r[cGen] ? r[cGen].split(' / ') : undefined),
    };
    const rating = Number(r[cRate]);
    if (rating >= 0.5 && rating <= 5) next.ratings[key] = Math.round(rating * 2) / 2;
    if ((r[cList] ?? '').trim().toLowerCase() === 'watchlist') {
      if (!next.watchlist.some((w) => w.id === id)) { next.watchlist.push({ id, at: at-- }); added++; }
    } else {
      const date = parseWhen(r[cDate] ?? '');
      if (!next.logs.some((l) => l.movieId === id && l.date === date)) { next.logs.push({ id: uid(), movieId: id, date, at: at-- }); added++; }
    }
  }
  return { state: next, added, skipped };
}
