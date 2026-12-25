import { addDays, dayKey, uid } from './dates';
import type { Log, Movie, State } from './types';

/**
 * Sample catalogue for the preview and for builds without a TMDB key.
 * Ids are the films' TMDB ids, so anything logged here lines up with real data later.
 * Posters are drawn stand-ins (a colour block with the title), not studio artwork.
 */
type Row = [number, string, number, number, string, string, string];
const ROWS: Row[] = [
  [550, 'Fight Club', 1999, 139, 'Drama', 'David Fincher', '#7A2E2E'],
  [155, 'The Dark Knight', 2008, 152, 'Action,Crime,Drama', 'Christopher Nolan', '#1F2A38'],
  [27205, 'Inception', 2010, 148, 'Action,Science Fiction', 'Christopher Nolan', '#2F3E4E'],
  [157336, 'Interstellar', 2014, 169, 'Science Fiction,Drama', 'Christopher Nolan', '#3B3A36'],
  [680, 'Pulp Fiction', 1994, 154, 'Crime,Thriller', 'Quentin Tarantino', '#9C6B1E'],
  [496243, 'Parasite', 2019, 133, 'Thriller,Drama', 'Bong Joon Ho', '#3D4A3A'],
  [238, 'The Godfather', 1972, 175, 'Crime,Drama', 'Francis Ford Coppola', '#2B211C'],
  [129, 'Spirited Away', 2001, 125, 'Animation,Fantasy', 'Hayao Miyazaki', '#3E6E73'],
  [313369, 'La La Land', 2016, 128, 'Romance,Music,Drama', 'Damien Chazelle', '#4A3C7A'],
  [244786, 'Whiplash', 2014, 107, 'Drama,Music', 'Damien Chazelle', '#8A5A12'],
  [438631, 'Dune', 2021, 155, 'Science Fiction,Adventure', 'Denis Villeneuve', '#A06A3A'],
  [545611, 'Everything Everywhere All at Once', 2022, 140, 'Action,Comedy,Science Fiction', 'Daniels', '#6B3A6E'],
  [872585, 'Oppenheimer', 2023, 181, 'Drama,History', 'Christopher Nolan', '#5A2A1A'],
  [346698, 'Barbie', 2023, 114, 'Comedy,Adventure', 'Greta Gerwig', '#C2557E'],
  [419430, 'Get Out', 2017, 104, 'Horror,Thriller', 'Jordan Peele', '#33363A'],
  [391713, 'Lady Bird', 2017, 94, 'Comedy,Drama', 'Greta Gerwig', '#B5755B'],
  [376867, 'Moonlight', 2016, 111, 'Drama', 'Barry Jenkins', '#244B6B'],
  [152601, 'Her', 2013, 126, 'Romance,Science Fiction,Drama', 'Spike Jonze', '#B0453A'],
  [329865, 'Arrival', 2016, 116, 'Science Fiction,Drama', 'Denis Villeneuve', '#4E5A5E'],
  [76341, 'Mad Max: Fury Road', 2015, 121, 'Action,Adventure', 'George Miller', '#B4612A'],
  [37799, 'The Social Network', 2010, 121, 'Drama', 'David Fincher', '#2E3B55'],
  [324857, 'Spider-Man: Into the Spider-Verse', 2018, 117, 'Animation,Action', 'Bob Persichetti', '#8E2340'],
  [666277, 'Past Lives', 2023, 106, 'Romance,Drama', 'Celine Song', '#5E7A8C'],
  [361743, 'Top Gun: Maverick', 2022, 131, 'Action,Drama', 'Joseph Kosinski', '#5B6E7E'],
  [546554, 'Knives Out', 2019, 131, 'Mystery,Comedy,Crime', 'Rian Johnson', '#5A3B2A'],
  [278, 'The Shawshank Redemption', 1994, 142, 'Drama,Crime', 'Frank Darabont', '#4C4A3E'],
  [13, 'Forrest Gump', 1994, 142, 'Comedy,Drama,Romance', 'Robert Zemeckis', '#6E8A9C'],
  [603, 'The Matrix', 1999, 136, 'Action,Science Fiction', 'Lana Wachowski', '#1F4A2E'],
  [8363, 'Superbad', 2007, 113, 'Comedy', 'Greg Mottola', '#C27A1F'],
  [10625, 'Mean Girls', 2004, 97, 'Comedy', 'Mark Waters', '#C46C93'],
  [862, 'Toy Story', 1995, 81, 'Animation,Family,Comedy', 'John Lasseter', '#3A6EA8'],
  [14160, 'Up', 2009, 96, 'Animation,Family,Adventure', 'Pete Docter', '#5E8FB8'],
  [120467, 'The Grand Budapest Hotel', 2014, 100, 'Comedy,Drama', 'Wes Anderson', '#B5607A'],
  [64690, 'Drive', 2011, 100, 'Crime,Drama', 'Nicolas Winding Refn', '#A13A6A'],
  [339403, 'Baby Driver', 2017, 113, 'Action,Crime', 'Edgar Wright', '#A8332E'],
  [359724, 'Ford v Ferrari', 2019, 152, 'Drama,Action,History', 'James Mangold', '#8C2F25'],
];

export const DEMO_MOVIES: Movie[] = ROWS.map(([id, title, year, runtime, g, director, tint]) => ({
  id,
  title,
  year,
  runtime,
  genres: g.split(','),
  director,
  tint,
  poster: null,
  overview: `${title} (${year}), directed by ${director}. Sample entry: the real plot summary and poster come from TMDB once the API key is added.`,
}));

const byId = new Map(DEMO_MOVIES.map((m) => [m.id, m]));
export const demoMovie = (id: number) => byId.get(id);

export function demoSearch(q: string): Movie[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return DEMO_MOVIES.filter((m) => m.title.toLowerCase().includes(s) || m.director?.toLowerCase().includes(s)).slice(0, 20);
}

/** Preview data: about a year of believable watching, a few ratings, and a watchlist. */
export function demoState(now = new Date()): Partial<State> {
  const watched: [number, number, number][] = [
    // [movie id, days ago, rating]
    [872585, 2, 4.5], [346698, 5, 3.5], [666277, 9, 5], [27205, 14, 4.5], [8363, 18, 4], [438631, 25, 4],
    [545611, 31, 5], [155, 38, 5], [10625, 44, 3], [496243, 52, 5], [313369, 60, 4], [244786, 67, 4.5],
    [862, 75, 4], [76341, 83, 4.5], [152601, 96, 4], [129, 110, 5], [419430, 124, 4], [546554, 139, 3.5],
    [64690, 151, 4], [329865, 166, 4.5], [603, 180, 4], [14160, 199, 4.5], [37799, 214, 4], [361743, 240, 3.5],
    [27205, 262, 5], [339403, 288, 3.5], [120467, 310, 4],
  ];
  const logs: Log[] = watched.map(([movieId, back]) => {
    const d = addDays(now, -back);
    return { id: uid(), movieId, date: dayKey(d), at: d.getTime() };
  });
  const ratings: Record<string, number> = {};
  for (const [id, , r] of watched) ratings[id] = r;
  const keep = new Set([...watched.map((w) => w[0]), 680, 238, 157336, 550, 391713, 376867, 359724, 324857, 278]);
  const movies: Record<string, Movie> = {};
  for (const m of DEMO_MOVIES) if (keep.has(m.id)) movies[m.id] = m;
  const watchlist = [680, 238, 157336, 550, 391713, 376867, 359724, 324857, 278].map((id, i) => ({ id, at: now.getTime() - i * 86400000 }));
  return { movies, logs, ratings, watchlist };
}
