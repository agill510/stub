import { MONTHS, sortKey } from './dates';
import type { Log, Movie } from './types';

/**
 * Watch logs newest first, grouped by month ("December 2026"). Watches with only a year go after that year's months
 * ("2024, month unknown"); month-only and undated watches go last under "Date unknown".
 */
export function diaryByMonth(logs: Log[]) {
  const dated = logs.filter((l): l is Log & { date: string } => !!l.date && !l.date.startsWith('--'));
  const sorted = [...dated].sort((a, b) => {
    const ka = sortKey(a.date);
    const kb = sortKey(b.date);
    return ka === kb ? b.at - a.at : ka < kb ? 1 : -1;
  });
  const groups: { key: string; label: string; logs: Log[] }[] = [];
  for (const l of sorted) {
    const key = l.date.slice(0, 7);
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) {
      const label = key.length === 4 ? `${key}, month unknown` : `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
      g = { key, label, logs: [] };
      groups.push(g);
    }
    g.logs.push(l);
  }
  const unknown = logs.filter((l) => !l.date || l.date.startsWith('--')).sort((a, b) => b.at - a.at);
  if (unknown.length) groups.push({ key: 'unknown', label: 'Date unknown', logs: unknown });
  return groups;
}

/** True for any date in that year, including year-only and month-and-year dates. */
export const inYearKey = (k: string | null, year: number) => !!k && (k === String(year) || k.startsWith(`${year}-`));

export type YearStats = {
  year: number;
  films: number;
  /** Distinct films (a rewatch counts once). */
  unique: number;
  minutes: number;
  avgRating: number | null;
  perMonth: number[];
  topGenres: { name: string; count: number }[];
  topDirectors: { name: string; count: number }[];
  ratingCounts: number[]; // index 0 = 0.5 stars ... 9 = 5 stars
  favourite: Movie | null;
  rewatches: number;
};

const top = (m: Map<string, number>, n: number) =>
  [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([name, count]) => ({ name, count }));

export function yearStats(logs: Log[], movies: Record<string, Movie>, ratings: Record<string, number>, year: number): YearStats {
  const inYear = logs.filter((l): l is Log & { date: string } => inYearKey(l.date, year));
  const perMonth = Array(12).fill(0);
  const genres = new Map<string, number>();
  const directors = new Map<string, number>();
  const seen = new Set<number>();
  let minutes = 0;
  let rewatches = 0;
  for (const l of inYear) {
    if (l.date.length >= 7) perMonth[Number(l.date.slice(5, 7)) - 1]++;
    const m = movies[l.movieId];
    minutes += m?.runtime ?? 0;
    if (seen.has(l.movieId)) rewatches++;
    else {
      seen.add(l.movieId);
      for (const g of m?.genres ?? []) genres.set(g, (genres.get(g) ?? 0) + 1);
      if (m?.director) directors.set(m.director, (directors.get(m.director) ?? 0) + 1);
    }
  }
  const ratingCounts = Array(10).fill(0);
  const rated = [...seen].map((id) => ratings[id]).filter((r): r is number => r != null);
  for (const r of rated) ratingCounts[Math.round(r * 2) - 1]++;
  const avgRating = rated.length ? Math.round((rated.reduce((a, b) => a + b, 0) / rated.length) * 10) / 10 : null;
  // Favourite: highest rated this year; ties go to the most recent watch.
  let favourite: Movie | null = null;
  let best = -1;
  for (const l of [...inYear].sort((a, b) => b.at - a.at)) {
    const r = ratings[l.movieId] ?? -1;
    if (r > best && movies[l.movieId]) {
      best = r;
      favourite = movies[l.movieId];
    }
  }
  return {
    year,
    films: inYear.length,
    unique: seen.size,
    minutes,
    avgRating,
    perMonth,
    topGenres: top(genres, 5),
    topDirectors: top(directors, 3),
    ratingCounts,
    favourite: best >= 0 ? favourite : null,
    rewatches,
  };
}

/** Years that have at least one log, newest first, always including the current year. */
export function activeYears(logs: Log[], now = new Date()) {
  const ys = new Set(logs.filter((l) => l.date && !l.date.startsWith('--')).map((l) => Number(l.date!.slice(0, 4))));
  ys.add(now.getFullYear());
  return [...ys].sort((a, b) => b - a);
}

export const hoursLabel = (min: number) => (min < 60 ? `${min}m` : `${Math.round(min / 6) / 10}h`.replace('.0h', 'h'));
