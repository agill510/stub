import { describe, expect, it } from '@jest/globals';

import { addDays, dayKey, niceDay, roughKey } from '../lib/dates';
import { importCsv, moviesCsv } from '../lib/exportCsv';
import { DEMO_MOVIES, demoSearch, demoState } from '../lib/demo';
import { activeYears, diaryByMonth, hoursLabel, yearStats } from '../lib/stats';
import { fromDetail, fromList } from '../lib/tmdb';
import type { Log, Movie } from '../lib/types';

const movies: Record<string, Movie> = {
  1: { id: 1, title: 'A', runtime: 100, genres: ['Drama', 'Comedy'], director: 'X' },
  2: { id: 2, title: 'B', runtime: 120, genres: ['Drama'], director: 'Y' },
  3: { id: 3, title: 'C', runtime: 90, genres: ['Horror'], director: 'X' },
};
const log = (id: string, movieId: number, date: string | null, at = 0): Log => ({ id, movieId, date, at });

describe('year stats', () => {
  const logs = [log('a', 1, '2026-01-05'), log('b', 2, '2026-01-20'), log('c', 1, '2026-03-02'), log('d', 3, '2025-12-31')];
  const y = yearStats(logs, movies, { 1: 4, 2: 5 }, 2026);
  it('counts watches, distinct films and rewatches in that year only', () => {
    expect([y.films, y.unique, y.rewatches]).toEqual([3, 2, 1]);
  });
  it('adds runtime per watch, rewatches included', () => {
    expect(y.minutes).toBe(320);
  });
  it('splits watches by month', () => {
    expect(y.perMonth.slice(0, 3)).toEqual([2, 0, 1]);
  });
  it('counts genres once per film and averages ratings', () => {
    expect(y.topGenres).toEqual([{ name: 'Drama', count: 2 }, { name: 'Comedy', count: 1 }]);
    expect(y.avgRating).toBe(4.5);
    expect(y.ratingCounts[9]).toBe(1);
    expect(y.ratingCounts[7]).toBe(1);
  });
  it('picks the top-rated film as favourite', () => {
    expect(y.favourite?.id).toBe(2);
  });
  it('has no favourite when nothing is rated', () => {
    expect(yearStats(logs, movies, {}, 2026).favourite).toBeNull();
  });
});

describe('diary', () => {
  it('groups newest first by month', () => {
    const g = diaryByMonth([log('a', 1, '2026-01-05', 1), log('b', 2, '2026-03-01', 2), log('c', 3, '2026-03-09', 3)]);
    expect(g.map((x) => x.label)).toEqual(['March 2026', 'January 2026']);
    expect(g[0].logs.map((l) => l.id)).toEqual(['c', 'b']);
  });
  it('puts watches with no date last and leaves them out of year stats', () => {
    const logs = [log('a', 1, null, 5), log('b', 2, '2026-03-01', 2)];
    expect(diaryByMonth(logs).map((g) => g.label)).toEqual(['March 2026', 'Date unknown']);
    expect(yearStats(logs, movies, {}, 2026).films).toBe(1);
    expect(activeYears(logs, new Date(2026, 0, 1))).toEqual([2026]);
    expect(niceDay(null)).toBe('Date unknown');
  });
  it('handles month/year-only dates', () => {
    expect([roughKey(2, 2024), roughKey(null, 2024), roughKey(6, null), roughKey(null, null)]).toEqual(['2024-03', '2024', '--07', null]);
    expect([niceDay('2024-03'), niceDay('2024'), niceDay('--07')]).toEqual(['March 2024', 'Sometime in 2024', 'July, year unknown']);
    const logs = [log('a', 1, '2024-03-09', 1), log('b', 2, '2024-03', 2), log('c', 3, '2024', 3), log('d', 1, '2024-05-01', 4), log('e', 2, '--07', 5)];
    const g = diaryByMonth(logs);
    expect(g.map((x) => x.label)).toEqual(['May 2024', 'March 2024', '2024, month unknown', 'Date unknown']);
    expect(g[1].logs.map((l) => l.id)).toEqual(['a', 'b']);
    const y = yearStats(logs, movies, {}, 2024);
    expect([y.films, y.perMonth[2], y.perMonth[4]]).toEqual([4, 2, 1]);
    expect(activeYears(logs, new Date(2026, 0, 1))).toEqual([2026, 2024]);
  });
  it('lists active years newest first, always with this year', () => {
    expect(activeYears([log('a', 1, '2023-02-02')], new Date(2026, 0, 1))).toEqual([2026, 2023]);
  });
});

describe('helpers', () => {
  it('formats hours and days', () => {
    expect([hoursLabel(45), hoursLabel(120), hoursLabel(135)]).toEqual(['45m', '2h', '2.3h']);
    const now = new Date(2026, 11, 8);
    expect([niceDay(dayKey(now), now), niceDay(dayKey(addDays(now, -1)), now), niceDay('2026-03-04', now), niceDay('2025-03-04', now)]).toEqual(['Today', 'Yesterday', 'Mar 4', 'Mar 4, 2025']);
  });
  it('maps TMDB results and details', () => {
    expect(fromList({ id: 9, title: 'T', release_date: '1999-10-15', poster_path: '/p.jpg' })).toMatchObject({ id: 9, year: 1999, poster: '/p.jpg' });
    const d = fromDetail({ id: 9, title: 'T', release_date: '', poster_path: null, runtime: 139, genres: [{ id: 1, name: 'Drama' }], credits: { crew: [{ job: 'Writer', name: 'W' }, { job: 'Director', name: 'D' }] } });
    expect([d.year, d.runtime, d.genres, d.director]).toEqual([undefined, 139, ['Drama'], 'D']);
  });
  it('demo data is consistent', () => {
    expect(new Set(DEMO_MOVIES.map((m) => m.id)).size).toBe(DEMO_MOVIES.length);
    const s = demoState();
    for (const l of s.logs!) expect(s.movies![l.movieId]).toBeDefined();
    for (const w of s.watchlist!) expect(s.movies![w.id]).toBeDefined();
    expect(demoSearch('nolan').length).toBeGreaterThan(2);
  });
});

it('csv lists viewings newest first, then the watchlist, with quoting', () => {
  const csv = moviesCsv({
    onboarded: true, name: 'A', movies: { '1': { id: 1, title: 'Spider-Man: Brand New Day', year: 2026 }, '2': { id: 2, title: 'Say "Hi", Bob' } },
    logs: [{ id: 'a', movieId: 1, date: '2026-05', at: 1 }, { id: 'b', movieId: 2, date: '2026-11-30', at: 2 }],
    watchlist: [{ id: 2, at: 3 }], ratings: { '1': 4.5 },
  });
  const rows = csv.trim().split('\r\n');
  expect(rows[1]).toContain('"Say ""Hi"", Bob"');
  expect(rows[1]).toContain('Nov 30, 2026');
  expect(rows[2]).toContain('May 2026');
  expect(rows[2]).toContain('4.5');
  expect(rows[3].startsWith('Watchlist')).toBe(true);
});

it('csv import reads the export back, including rough dates', () => {
  const empty = { onboarded: true, name: 'A', movies: {}, logs: [], watchlist: [], ratings: {} };
  const csv = 'List,Title,Year,Date watched,Your rating,Director,Runtime (min),Genres,TMDB link\r\nWatched,Dhurandhar,2025,May 2026,,,,,https://www.themoviedb.org/movie/1291608\r\nWatched,Scarface,1983,"Sep 11, 2026",4.5,,,,https://www.themoviedb.org/movie/111\r\nWatched,X,,Date unknown,,,,,https://www.themoviedb.org/movie/5\r\nWatchlist,Y,,,,,,,https://www.themoviedb.org/movie/6\r\n';
  const r = importCsv(empty, csv);
  expect(r.added).toBe(4);
  expect(r.state.logs.map((l) => l.date)).toEqual(['2026-05', '2026-09-11', null]);
  expect(r.state.ratings['111']).toBe(4.5);
  expect(r.state.watchlist[0].id).toBe(6);
  expect(importCsv(r.state, csv).added).toBe(0);
});
