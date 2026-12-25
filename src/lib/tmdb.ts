import { DEMO_MOVIES, demoMovie, demoSearch } from './demo';
import type { Movie } from './types';

/**
 * TMDB (themoviedb.org) client: search, details, and poster URLs.
 * The key is the "API Read Access Token" (v4 bearer), set as EXPO_PUBLIC_TMDB_TOKEN.
 * Without one the app runs on the sample catalogue in demo.ts.
 */
const TOKEN = process.env.EXPO_PUBLIC_TMDB_TOKEN ?? '';
export const HAS_TMDB = TOKEN.length > 20;
const BASE = 'https://api.themoviedb.org/3';

export const posterUrl = (path: string | null | undefined, size: 'w185' | 'w342' | 'w500' = 'w342') =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;

export const backdropUrl = (path: string | null | undefined) => (path ? `https://image.tmdb.org/t/p/w780${path}` : null);

async function get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const qs = new URLSearchParams({ language: 'en-US', ...params }).toString();
  const res = await fetch(`${BASE}${path}?${qs}`, { headers: { Authorization: `Bearer ${TOKEN}`, accept: 'application/json' } });
  if (!res.ok) throw new Error(`TMDB ${res.status}`);
  return (await res.json()) as T;
}

type TmdbListItem = { id: number; title: string; release_date?: string; poster_path: string | null; backdrop_path?: string | null; overview?: string; genre_ids?: number[] };
type TmdbDetail = TmdbListItem & {
  runtime: number | null;
  genres: { id: number; name: string }[];
  credits?: { crew: { job: string; name: string }[] };
};

const yearOf = (d?: string) => (d && d.length >= 4 ? Number(d.slice(0, 4)) : undefined);

export const fromList = (r: TmdbListItem): Movie => ({
  id: r.id,
  title: r.title,
  year: yearOf(r.release_date),
  poster: r.poster_path,
  backdrop: r.backdrop_path ?? null,
  overview: r.overview,
});

export const fromDetail = (r: TmdbDetail): Movie => ({
  ...fromList(r),
  runtime: r.runtime ?? undefined,
  genres: r.genres.map((g) => g.name),
  director: r.credits?.crew.find((c) => c.job === 'Director')?.name,
});

export async function searchMovies(q: string): Promise<Movie[]> {
  if (!q.trim()) return [];
  if (!HAS_TMDB) return demoSearch(q);
  const data = await get<{ results: TmdbListItem[] }>('/search/movie', { query: q.trim(), include_adult: 'false' });
  return data.results.slice(0, 20).map(fromList);
}

/** What's popular this week, shown before the person types anything. */
export async function trendingMovies(): Promise<Movie[]> {
  if (!HAS_TMDB) return DEMO_MOVIES.slice(0, 12);
  const data = await get<{ results: TmdbListItem[] }>('/trending/movie/week');
  return data.results.slice(0, 18).map(fromList);
}

/** Runtime, genres and director, which search results don't include. */
export async function movieDetails(id: number): Promise<Movie | null> {
  if (!HAS_TMDB) return demoMovie(id) ?? null;
  const data = await get<TmdbDetail>(`/movie/${id}`, { append_to_response: 'credits' });
  return fromDetail(data);
}

export type CastMember = { id: number; name: string; character?: string; photo?: string | null };

const castCache = new Map<number, CastMember[]>();

/** Billed cast in order, for the film page. Not stored with the film, so it never bloats saved data. */
export async function movieCast(id: number): Promise<CastMember[]> {
  if (!HAS_TMDB) return [];
  const hit = castCache.get(id);
  if (hit) return hit;
  const data = await get<{ cast: { id: number; name: string; character?: string; profile_path: string | null; order: number }[] }>(`/movie/${id}/credits`);
  const cast = data.cast
    .sort((a, b) => a.order - b.order)
    .slice(0, 24)
    .map((c) => ({ id: c.id, name: c.name, character: c.character || undefined, photo: c.profile_path }));
  castCache.set(id, cast);
  return cast;
}

export const profileUrl = (path: string | null | undefined) => (path ? `https://image.tmdb.org/t/p/w342${path}` : null);
