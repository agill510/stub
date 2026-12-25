/** A film as the app keeps it. Filled from TMDB search, then topped up with details (runtime, genres, director). */
export type Movie = {
  id: number;
  title: string;
  year?: number;
  /** TMDB poster path, e.g. "/abc.jpg". Null when TMDB has no poster. */
  poster?: string | null;
  /** TMDB wide backdrop path, used as the hero image on the film page. */
  backdrop?: string | null;
  runtime?: number;
  genres?: string[];
  director?: string;
  overview?: string;
  /** Sample films only: the colour of the drawn stand-in poster. */
  tint?: string;
};

/** One viewing. A film watched twice has two logs. */
export type Log = {
  id: string;
  movieId: number;
  /**
   * When it was watched, as precisely as the person remembers:
   * YYYY-MM-DD (day), YYYY-MM (month and year), YYYY (year only), --MM (month only), or null (no idea).
   */
  date: string | null;
  at: number;
};

export type State = {
  onboarded: boolean;
  name: string;
  /** Profile photo as a small JPEG data URI. */
  photo?: string | null;
  /** Sign-up answers. Age and hometown are optional; genres are TMDB genre ids for a future recommendations feed. */
  profile?: Profile;
  /** When the last backup file was saved (ISO). */
  lastBackup?: string | null;
  /** Every film the person has touched, keyed by TMDB id, so the app works offline. */
  movies: Record<string, Movie>;
  logs: Log[];
  /** Watchlist, newest first. */
  watchlist: { id: number; at: number }[];
  /** 0.5 to 5 in half steps. One rating per film. */
  ratings: Record<string, number>;
};

export type Profile = { age?: number | null; home?: string; genres?: number[] };
