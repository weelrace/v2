/**
 * 🎬 INTERFACES DE ENTRETENIMENTO
 * 
 * Interfaces para comandos de anime, mangá, filmes, séries e reconhecimento de anime.
 */

export interface AnimeRelease {
  name: string;
  episode: string;
  url: string;
}

export interface MangaRelease {
  name: string;
  chapter: string;
  url: string;
}

export interface MovieTrending {
  title: string;
  overview: string;
  release_date?: string;
  vote_average?: number;
  poster_path?: string;
}

export interface SeriesTrending {
  name: string;
  overview: string;
  first_air_date?: string;
  vote_average?: number;
  poster_path?: string;
}

export interface AnimeRecognition {
  initial_time: string;
  final_time: string;
  episode: string | null;
  title: string;
  similarity: number;
  preview_url: string;
}

export interface TMDBResponse {
  results: Array<{
    title?: string;
    name?: string;
    overview: string;
    release_date?: string;
    first_air_date?: string;
    vote_average: number;
    poster_path?: string;
  }>;
}
