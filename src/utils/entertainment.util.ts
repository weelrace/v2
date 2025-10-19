import axios from 'axios';
import { JSDOM } from 'jsdom';
import UserAgent from 'user-agents';
import { 
  AnimeRelease, 
  MangaRelease, 
  MovieTrending, 
  SeriesTrending, 
  AnimeRecognition,
  TMDBResponse 
} from '@/interfaces/entertainment.interface';

/**
 * 🎬 UTILITÁRIO DE ENTRETENIMENTO
 * 
 * Funções para buscar dados de animes, mangás, filmes, séries e reconhecimento de anime.
 */

/**
 * Busca lançamentos de animes do AnimeDays.org
 */
export async function getAnimeReleases(): Promise<AnimeRelease[]> {
  try {
    const URL_BASE = 'https://animedays.org/';
    const { data: animesResponse } = await axios.get(URL_BASE, {
      headers: { "User-Agent": new UserAgent().toString() },
      timeout: 10000
    });
    
    const { window: { document } } = new JSDOM(animesResponse);
    const $animes = document.querySelectorAll('div.postbody > div:nth-child(2) > div.listupd.normal > div.excstf > article > div');
    const animes: AnimeRelease[] = [];

    for (let $anime of $animes) {
      const nameElement = $anime.querySelector('a > div.tt > h2');
      const episodeElement = $anime.querySelector('a > div.limit > div.bt > span.epx');
      const urlElement = $anime.querySelector('a');

      if (!nameElement || !episodeElement || !urlElement) {
        continue;
      }

      let name = nameElement.innerHTML;
      let episode = episodeElement.innerHTML;
      let url = urlElement.href;

      if (!name || !episode || !url) {
        continue;
      }

      // Limpar nome do anime (remover "Episódio" se estiver no nome)
      name = name.split("Episódio")[0].trim();
      
      animes.push({
        name,
        episode,
        url
      });
    }
    
    return animes;
  } catch (error) {
    console.error('[getAnimeReleases] Erro ao fazer scraping:', error);
    throw new Error('Erro ao buscar animes');
  }
}

/**
 * Busca lançamentos de mangás do MangaBR.net
 */
export async function getMangaReleases(): Promise<MangaRelease[]> {
  try {
    const URL_BASE = 'https://mangabr.net/';
    const { data: mangasResponse } = await axios.get(URL_BASE, {
      headers: { "User-Agent": new UserAgent().toString() },
      timeout: 10000
    });
    
    const { window: { document } } = new JSDOM(mangasResponse);
    const $mangas = document.querySelectorAll('div.col-6.col-sm-3.col-md-3.col-lg-2.p-1');
    const mangas: MangaRelease[] = [];

    for (let $manga of $mangas) {
      const nameElement = $manga.querySelector('h3.chapter-title > span.series-name');
      const chapterElement = $manga.querySelector('h3.chapter-title > span.chapter-name');
      const urlElement = $manga.querySelector('a.link-chapter');

      if (!nameElement || !chapterElement || !urlElement) {
        continue;
      }

      let name = nameElement.innerHTML.trim();
      let chapter = chapterElement.innerHTML.trim();
      let url = `https://mangabr.net${urlElement.getAttribute('href')}`;

      if (!name || !chapter) {
        continue;
      }

      mangas.push({
        name,
        chapter,
        url
      });
    }

    return mangas;
  } catch (error) {
    console.error('[getMangaReleases] Erro ao fazer scraping:', error);
    throw new Error('Erro ao buscar mangás');
  }
}

/**
 * Busca tendências de filmes do TMDB
 */
export async function getMovieTrendings(): Promise<MovieTrending[]> {
  try {
    const API_KEY = '6618ac868ff51ffa77d586ee89223f49';
    const BASE_URL = `https://api.themoviedb.org/3/trending/movie/day?api_key=${API_KEY}&language=pt-BR`;
    
    const { data: response } = await axios.get<TMDBResponse>(BASE_URL, {
      timeout: 10000
    });

    return response.results.map(item => ({
      title: item.title || 'Título não disponível',
      overview: item.overview || 'Sinopse não disponível',
      release_date: item.release_date,
      vote_average: item.vote_average,
      poster_path: item.poster_path
    }));
  } catch (error) {
    console.error('[getMovieTrendings] Erro ao buscar filmes:', error);
    throw new Error('Erro ao buscar filmes');
  }
}

/**
 * Busca tendências de séries do TMDB
 */
export async function getSeriesTrendings(): Promise<SeriesTrending[]> {
  try {
    const API_KEY = '6618ac868ff51ffa77d586ee89223f49';
    const BASE_URL = `https://api.themoviedb.org/3/trending/tv/day?api_key=${API_KEY}&language=pt-BR`;
    
    const { data: response } = await axios.get<TMDBResponse>(BASE_URL, {
      timeout: 10000
    });

    return response.results.map(item => ({
      name: item.name || 'Nome não disponível',
      overview: item.overview || 'Sinopse não disponível',
      first_air_date: item.first_air_date,
      vote_average: item.vote_average,
      poster_path: item.poster_path
    }));
  } catch (error) {
    console.error('[getSeriesTrendings] Erro ao buscar séries:', error);
    throw new Error('Erro ao buscar séries');
  }
}

/**
 * Reconhece anime por imagem usando Trace.moe API
 */
export async function recognizeAnime(imageBuffer: Buffer): Promise<AnimeRecognition | null> {
  try {
    const URL_BASE = 'https://api.trace.moe/search?anilistInfo';
    const requestConfig = {
      method: "POST" as const,
      body: imageBuffer as any,
      headers: { 
        "Content-type": "image/jpeg" 
      },
    };

    const response = await fetch(URL_BASE, requestConfig).catch((err) => {
      if (err.status == 429) {
        throw new Error('Muitas requisições no momento. Tente novamente mais tarde.');
      } else if (err.status == 400) {
        return null;
      } else {
        throw err;
      }
    });

    if (!response) {
      return null;
    }

    const { result: animes } = await response.json();
    
    if (!animes || animes.length === 0) {
      return null;
    }

    const msInitial = Math.round(animes[0].from * 1000);
    const msFinal = Math.round(animes[0].to * 1000);
    
    const animeInfo: AnimeRecognition = {
      initial_time: formatTime(msInitial),
      final_time: formatTime(msFinal),
      episode: animes[0].episode,
      title: animes[0].anilist.title.english || animes[0].anilist.title.romaji,
      similarity: parseInt((animes[0].similarity * 100).toFixed(2)),
      preview_url: animes[0].video
    };

    return animeInfo;
  } catch (error) {
    console.error('[recognizeAnime] Erro ao reconhecer anime:', error);
    throw new Error('Erro ao reconhecer anime');
  }
}

/**
 * Formata tempo em milissegundos para formato legível
 */
function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}
