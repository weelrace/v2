import ytdl from '@distube/ytdl-core';
import yts from 'yt-search';
import axios from 'axios';
import { YTInfo, FacebookMedia, InstagramMedia, XMedia, TiktokMedia, GoogleImage } from '@/interfaces/download.interface';

// Configuração de cookies para bypass do YouTube
const yt_agent = ytdl.createAgent([{
  name: 'cookie1', 
  value: 'GPS=1; YSC=CkypMSpfgiI; VISITOR_INFO1_LIVE=4nF8vxPW1gU; VISITOR_PRIVACY_METADATA=CgJCUhIEGgAgZA%3D%3D; PREF=f6=40000000&tz=America.Sao_Paulo;'+
  'SID=g.a000lggw9yBHfdDri-OHg79Bkk2t6L2X7cbwK7jv8BYZZa4Q1hDbH4SZC5IHPqi_QBmSiigPHAACgYKAYgSARASFQHGX2Mi3N21zLYOMAku61_CaeccrxoVAUF8yKo3X97N4REFyHP4du4RIo1b0076;'+
  '__Secure-1PSIDTS=sidts-CjIB3EgAEmNr03Tidygwml9aTrgDf0woi14K6jndMv5Ox5uI22tYDMNEYiaAoEF0KjGYgRAA; __Secure-3PSIDTS=sidts-CjIB3EgAEmNr03Tidygwml9aTrgDf0woi14K6jndMv5Ox5uI22tYDMNEYiaAoEF0KjGYgRAA;'+
  '__Secure-1PSID=g.a000lggw9yBHfdDri-OHg79Bkk2t6L2X7cbwK7jv8BYZZa4Q1hDbYpnHl6jq9y45aoBaqMd96QACgYKAR4SARASFQHGX2MiqFuOgRtuIS_FKmulaCrckxoVAUF8yKpX5r8ISh5S5eQ4eofBuyCg0076;'+
  '__Secure-3PSID=g.a000lggw9yBHfdDri-OHg79Bkk2t6L2X7cbwK7jv8BYZZa4Q1hDb_8Q3teG8nn23ceeF8jiOvwACgYKAY0SARASFQHGX2MiwBtnenbu4CRMpjQza-asfhoVAUF8yKoFXx_Zxl4MvxGnWSSsnv1z0076;'+ 
  'HSID=AWgIQn3iifuaU_eRW; SSID=AR8Jlj2XTnPAmL5kf; APISID=l6PTqM9Dy8G_2E6P/A-sAusHOyG1pQ3T75; SAPISID=OSmwE6VjdFmB1u5-/A2N-7DiRQUreUSpgT; __Secure-1PAPISID=OSmwE6VjdFmB1u5-/A2N-7DiRQUreUSpgT;'+
  '__Secure-3PAPISID=OSmwE6VjdFmB1u5-/A2N-7DiRQUreUSpgT; LOGIN_INFO=AFmmF2swRQIgShGx2tfQkQV4F8lyKnh4mwj54yTOPJqEdI44sDTtsrwCIQD870Le1gTMDFpz7rRHS6Fk0HzraG_SxHw_PdyLjUDXxg:QUQ3MjNmeVpqbVhSQlNCMnFFZXBKQkhCTHJxY1NXOVlYcG50SHNNOGxGZGZ3Z2ZobWwyOW95WGJ2LVplelNaZ0RfbGU3Tm1uYktDdHBnVm9fd3N3T0NncVpTN0ZaNlRoTTVETDJHSjV6QkxUWmdYWGx0eVFYeEFqa0gxUGdBYUJKbG5oQ2pBd3RBb0ROWXBwcFQwYkpBRktEQXlWbmZIbHJB;'+ 
  'SIDCC=AKEyXzXkXTftuhPOtObUSCLHxp1byOAtlesMkptSGp8hyE3d97Dvy2UHd4-2ePWBpzUbQhV6; __Secure-1PSIDCC=AKEyXzXlrhkCIONPS4jCvhmtFb8nAKr8fEFCCFEFqN8BKyrw8tKHFh3-r8EWjrqjAKH9Z9fq0A; __Secure-3PSIDCC=AKEyXzWLIbNbh8dxdyKhTafkyKIbEBwVKGR4lNRhhYX5u_v1k4vBnu4eAS9lgpP-JK2PgiSDJw'
}]);

/**
 * Busca informações de vídeo do YouTube
 */
export async function youtubeMedia(text: string): Promise<YTInfo | null> {
  try {
    console.log(`[youtubeMedia] Iniciando busca para: ${text}`);
    
    let videoUrl = '';
    let videoInfo: any = null;

    // Verificar se é uma URL do YouTube
    if (text.includes('youtube.com') || text.includes('youtu.be')) {
      console.log('[youtubeMedia] URL do YouTube detectada');
      videoUrl = text;
      
      try {
        // TIMEOUT DE 120 SEGUNDOS PARA BUSCA
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout na busca do vídeo')), 120000)
        );
        
        videoInfo = await Promise.race([
          ytdl.getInfo(videoUrl, { agent: yt_agent }),
          timeoutPromise
        ]);
        console.log('[youtubeMedia] Informações do vídeo obtidas com sucesso');
      } catch (infoError) {
        console.error('[youtubeMedia] Erro ao obter informações do vídeo:', infoError);
        const errorMessage = infoError instanceof Error ? infoError.message : String(infoError);
        throw new Error(`Erro ao obter informações do vídeo: ${errorMessage}`);
      }
    } else {
      console.log('[youtubeMedia] Buscando por texto...');
      // Buscar por texto
      try {
        const searchResults = await yts(text);
        if (searchResults.videos.length === 0) {
          console.log('[youtubeMedia] Nenhum vídeo encontrado na busca');
          return null;
        }
        
        const firstVideo = searchResults.videos[0];
        videoUrl = firstVideo.url;
        console.log(`[youtubeMedia] Vídeo encontrado: ${firstVideo.title}`);
        
        // TIMEOUT DE 120 SEGUNDOS PARA BUSCA
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout na busca do vídeo')), 120000)
        );
        
        videoInfo = await Promise.race([
          ytdl.getInfo(videoUrl, { agent: yt_agent }),
          timeoutPromise
        ]);
        console.log('[youtubeMedia] Informações do vídeo obtidas com sucesso');
      } catch (searchError) {
        console.error('[youtubeMedia] Erro na busca:', searchError);
        const errorMessage = searchError instanceof Error ? searchError.message : String(searchError);
        throw new Error(`Erro na busca: ${errorMessage}`);
      }
    }

    if (!videoInfo) {
      console.log('[youtubeMedia] Informações do vídeo não disponíveis');
      return null;
    }

    const duration = parseInt(videoInfo.videoDetails.lengthSeconds);
    const isLive = videoInfo.videoDetails.isLiveContent;

    console.log(`[youtubeMedia] Vídeo: ${videoInfo.videoDetails.title}`);
    console.log(`[youtubeMedia] Duração: ${duration}s, Live: ${isLive}`);

    // Detectar se precisa usar stream ou URL
    let mediaUrl: string | any = videoUrl;
    
    try {
      console.log('[youtubeMedia] Tentando obter stream...');
      
      // TIMEOUT DE 120 SEGUNDOS PARA CRIAÇÃO DO STREAM
      const streamTimeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout na criação do stream')), 120000)
      );
      
      const streamPromise = new Promise((resolve, reject) => {
        try {
          const stream = ytdl(videoUrl, {
            quality: 'highestaudio',
            filter: 'audioonly',
            agent: yt_agent
          });
          resolve(stream);
        } catch (error) {
          reject(error);
        }
      });
      
      // Tentar obter stream com timeout
      const stream = await Promise.race([streamPromise, streamTimeoutPromise]);
      
      // Se conseguir criar o stream, usar ele
      mediaUrl = stream;
      console.log('[youtubeMedia] Stream obtido com sucesso');
    } catch (streamError: unknown) {
      // Type guard para verificar se é Error
      if (streamError instanceof Error) {
        console.log('[youtubeMedia] Usando URL em vez de stream:', streamError.message);
      } else {
        console.log('[youtubeMedia] Erro desconhecido ao obter stream:', streamError);
      }
      // Se falhar, usar URL normal
      mediaUrl = videoUrl;
      console.log('[youtubeMedia] Usando URL como fallback');
    }

    const result = {
      id_video: videoInfo.videoDetails.videoId,
      title: videoInfo.videoDetails.title,
      description: videoInfo.videoDetails.description || '',
      duration: duration,
      channel: videoInfo.videoDetails.author.name,
      is_live: isLive,
      duration_formatted: formatDuration(duration),
      url: mediaUrl
    };

    console.log('[youtubeMedia] Retornando informações do vídeo');
    return result;
  } catch (error) {
    console.error('[youtubeMedia] Erro geral:', error);
    return null;
  }
}

/**
 * Baixa vídeo do Facebook
 */
export async function facebookMedia(url: string): Promise<FacebookMedia | null> {
  try {
    const fbDownloader = require('fb-downloader-scrapper');
    const result = await fbDownloader(url);
    
    return {
      title: result.title || 'Vídeo do Facebook',
      duration: result.duration || 0,
      thumbnail: result.thumbnail || '',
      url: result.url || '',
      quality: 'SD'
    };
  } catch (error) {
    console.error('[facebookMedia] Erro:', error);
    return null;
  }
}

/**
 * Baixa mídia do Instagram
 */
export async function instagramMedia(url: string): Promise<InstagramMedia | null> {
  try {
    const instagramDirect = require('instagram-url-direct');
    const result = await instagramDirect(url);
    
    return {
      type: result.type === 'video' ? 'video' : 'image',
      url: result.url,
      author: result.author || '',
      description: result.description || '',
      likes: result.likes || 0,
      multiple: result.multiple || undefined
    };
  } catch (error) {
    console.error('[instagramMedia] Erro:', error);
    return null;
  }
}

/**
 * Baixa mídia do X/Twitter
 */
export async function xMedia(url: string): Promise<XMedia | null> {
  try {
    // Converter URL para API vxtwitter
    const vxUrl = url.replace(/twitter\.com|x\.com/, 'api.vxtwitter.com');
    
    const response = await axios.get(vxUrl, {
      timeout: 120000, // 120 segundos (2 minutos)
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    const data = response.data;
    
    return {
      type: data.media_extended ? 'video' : 'image',
      url: data.media_extended?.[0]?.url || data.media?.[0]?.url || '',
      author: data.user_name || '',
      description: data.text || '',
      multiple: data.media_extended?.map((m: any) => m.url) || data.media?.map((m: any) => m.url)
    };
  } catch (error) {
    console.error('[xMedia] Erro:', error);
    return null;
  }
}

/**
 * Baixa mídia do TikTok
 */
export async function tiktokMedia(url: string): Promise<TiktokMedia | null> {
  try {
    const tiktokApi = require('@tobyg74/tiktok-api-dl');
    const result = await tiktokApi(url);
    
    return {
      type: result.type === 'video' ? 'video' : 'image',
      url: result.url,
      author: result.author || '',
      description: result.description || '',
      profile: result.profile || '',
      multiple: result.multiple || undefined
    };
  } catch (error) {
    console.error('[tiktokMedia] Erro:', error);
    return null;
  }
}

/**
 * Busca imagens no Google
 */
export async function googleImages(query: string): Promise<GoogleImage[]> {
  try {
    const googleThis = require('@victorsouzaleal/googlethis');
    const results = await googleThis.image(query, {
      safe: false,
      additional_params: {
        hl: 'pt'
      }
    });

    return results.slice(0, 5).map((img: any) => ({
      url: img.url,
      title: img.title || '',
      source: img.source || ''
    }));
  } catch (error) {
    console.error('[googleImages] Erro:', error);
    return [];
  }
}

/**
 * Formata duração em segundos para formato legível
 */
function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  } else {
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }
}

/**
 * Valida se uma URL é válida
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Extrai ID do vídeo do YouTube de uma URL
 */
export function extractYouTubeId(url: string): string | null {
  const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = url.match(regex);
  return match ? match[1] : null;
}

/**
 * Verifica se uma URL é do YouTube
 */
export function isYouTubeUrl(url: string): boolean {
  return url.includes('youtube.com') || url.includes('youtu.be');
}

/**
 * Verifica se uma URL é do Facebook
 */
export function isFacebookUrl(url: string): boolean {
  return url.includes('facebook.com') || url.includes('fb.com');
}

/**
 * Verifica se uma URL é do Instagram
 */
export function isInstagramUrl(url: string): boolean {
  return url.includes('instagram.com');
}

/**
 * Verifica se uma URL é do Twitter/X
 */
export function isTwitterUrl(url: string): boolean {
  return url.includes('twitter.com') || url.includes('x.com');
}

/**
 * Verifica se uma URL é do TikTok
 */
export function isTiktokUrl(url: string): boolean {
  return url.includes('tiktok.com');
}
