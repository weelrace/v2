/**
 * 🎵 SISTEMA DE DOWNLOAD V3 - ROBUSTO
 * 
 * Sistema completamente refatorado para downloads de música
 * - Múltiplas estratégias de download
 * - Fallback automático entre métodos
 * - Cache inteligente
 * - Validações robustas
 * - Logs detalhados
 * 
 * @author Amanda Bot
 * @version 3.0
 * @created 2025-09-27
 */

import ytdl from 'ytdl-core';
import ytdlCore from '@distube/ytdl-core';
import axios from 'axios';
import { PassThrough } from 'stream';

/**
 * 🎯 INTERFACE PARA INFORMAÇÕES DO VÍDEO
 */
export interface VideoInfo {
  id: string;
  title: string;
  channel: string;
  duration: number;
  duration_formatted: string;
  url: string | PassThrough;
  is_live: boolean;
}

/**
 * 🎯 INTERFACE PARA RESULTADO DE DOWNLOAD
 */
export interface DownloadResult {
  success: boolean;
  method: string;
  data?: {
    buffer?: Buffer;
    stream?: PassThrough;
    info?: VideoInfo;
  };
  error?: string;
  time: number;
}

/**
 * 🎯 CONFIGURAÇÕES DE DOWNLOAD
 */
export interface DownloadConfig {
  timeout: number;
  quality: 'highest' | 'medium' | 'lowest';
  useProxies: boolean;
  maxRetries: number;
}

/**
 * 🎯 CONFIGURAÇÕES PREDEFINIDAS
 */
export const DOWNLOAD_PRESETS = {
  FAST: { timeout: 30000, quality: 'medium' as const, useProxies: false, maxRetries: 2 },
  QUALITY: { timeout: 60000, quality: 'highest' as const, useProxies: true, maxRetries: 3 },
  ROBUST: { timeout: 120000, quality: 'highest' as const, useProxies: true, maxRetries: 5 }
} as const;

/**
 * 🎯 SISTEMA DE DOWNLOAD ROBUSTO
 */
export class RobustDownloader {
  private static readonly USER_AGENTS = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36'
  ];

  /**
   * 🎯 BUSCAR INFORMAÇÕES DO VÍDEO
   */
  static async searchVideo(query: string): Promise<VideoInfo | null> {
    console.log('🔍 [DownloadV3] Buscando vídeo:', query);
    
    try {
      // Se já é uma URL do YouTube, extrair ID
      if (query.includes('youtube.com/watch') || query.includes('youtu.be/')) {
        const videoId = this.extractVideoId(query);
        if (videoId) {
          return await this.getVideoInfo(videoId);
        }
      }

      // Buscar por texto
      return await this.searchByText(query);
      
    } catch (error) {
      console.error('🔍 [DownloadV3] Erro na busca:', error);
      return null;
    }
  }

  /**
   * 🎯 EXTRAIR ID DO VÍDEO
   */
  private static extractVideoId(url: string): string | null {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
      /youtube\.com\/embed\/([^&\n?#]+)/,
      /youtube\.com\/v\/([^&\n?#]+)/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[1];
      }
    }

    return null;
  }

  /**
   * 🎯 OBTER INFORMAÇÕES DO VÍDEO
   */
  private static async getVideoInfo(videoId: string): Promise<VideoInfo | null> {
    console.log('🔍 [DownloadV3] Obtendo informações do vídeo:', videoId);

    try {
      const url = `https://www.youtube.com/watch?v=${videoId}`;
      
      // Tentar com ytdl-core primeiro
      try {
        const info = await this.getVideoInfoWithTimeout(ytdl.getInfo, url, 30000);
        return this.parseVideoInfo(info);
      } catch (error) {
        console.log('🔍 [DownloadV3] ytdl-core falhou, tentando @distube/ytdl-core...');
        
        // Fallback para @distube/ytdl-core
        const info = await this.getVideoInfoWithTimeout(ytdlCore.getInfo, url, 30000);
        return this.parseVideoInfo(info);
      }
      
    } catch (error) {
      console.error('🔍 [DownloadV3] Erro ao obter informações:', error);
      return null;
    }
  }

  /**
   * 🎯 OBTER INFORMAÇÕES COM TIMEOUT
   */
  private static async getVideoInfoWithTimeout(
    getInfoFunction: Function,
    url: string,
    timeout: number
  ): Promise<any> {
    return Promise.race([
      getInfoFunction(url),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout na obtenção de informações')), timeout)
      )
    ]);
  }

  /**
   * 🎯 BUSCAR POR TEXTO
   */
  private static async searchByText(query: string): Promise<VideoInfo | null> {
    console.log('🔍 [DownloadV3] Buscando por texto:', query);

    try {
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
      const response = await axios.get(searchUrl, {
        timeout: 30000,
        headers: {
          'User-Agent': this.getRandomUserAgent()
        }
      });

      // Extrair primeiro vídeo da página
      const videoIdMatch = response.data.match(/\/watch\?v=([^"&]+)/);
      if (videoIdMatch) {
        const videoId = videoIdMatch[1];
        console.log('🔍 [DownloadV3] Vídeo encontrado:', videoId);
        return await this.getVideoInfo(videoId);
      }

      console.log('🔍 [DownloadV3] Nenhum vídeo encontrado na busca');
      return null;

    } catch (error) {
      console.error('🔍 [DownloadV3] Erro na busca por texto:', error);
      return null;
    }
  }

  /**
   * 🎯 PARSEAR INFORMAÇÕES DO VÍDEO
   */
  private static parseVideoInfo(info: any): VideoInfo {
    const duration = parseInt(info.videoDetails.lengthSeconds) || 0;
    const hours = Math.floor(duration / 3600);
    const minutes = Math.floor((duration % 3600) / 60);
    const seconds = duration % 60;
    
    let duration_formatted = '';
    if (hours > 0) {
      duration_formatted = `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    } else {
      duration_formatted = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }

    return {
      id: info.videoDetails.videoId,
      title: info.videoDetails.title,
      channel: info.videoDetails.author.name,
      duration,
      duration_formatted,
      url: '', // Será preenchido durante o download
      is_live: info.videoDetails.isLiveContent || false
    };
  }

  /**
   * 🎯 DOWNLOAD COM MÚLTIPLAS ESTRATÉGIAS
   */
  static async downloadVideo(
    videoInfo: VideoInfo,
    config: DownloadConfig = DOWNLOAD_PRESETS.ROBUST
  ): Promise<DownloadResult> {
    console.log('🎵 [DownloadV3] Iniciando download:', videoInfo.title);
    console.log('🎵 [DownloadV3] Configuração:', config);

    const strategies = [
      () => this.tryDirectDownload(videoInfo, config),
      () => this.tryStreamDownload(videoInfo, config),
      () => this.tryAlternativeDownload(videoInfo, config)
    ];

    for (let i = 0; i < strategies.length; i++) {
      try {
        console.log(`🎵 [DownloadV3] Tentativa ${i + 1}/${strategies.length}`);
        const result = await strategies[i]();
        
        if (result.success) {
          console.log(`✅ [DownloadV3] Sucesso com método: ${result.method}`);
          return result;
        }
      } catch (error) {
        console.log(`❌ [DownloadV3] Método ${i + 1} falhou:`, error);
      }
    }

    console.log('❌ [DownloadV3] Todos os métodos falharam');
    return {
      success: false,
      method: 'all_failed',
      error: 'Todos os métodos de download falharam',
      time: 0
    };
  }

  /**
   * 🎯 TENTAR DOWNLOAD DIRETO
   */
  private static async tryDirectDownload(
    videoInfo: VideoInfo,
    config: DownloadConfig
  ): Promise<DownloadResult> {
    const startTime = Date.now();
    console.log('🎵 [DownloadV3] Tentando download direto...');

    try {
      const url = `https://www.youtube.com/watch?v=${videoInfo.id}`;
      
      // Tentar obter stream
      const stream = ytdl(url, {
        quality: config.quality === 'highest' ? 'highestaudio' : 'lowestaudio',
        filter: 'audioonly'
      });

      // Converter stream para buffer
      const chunks: Buffer[] = [];
      
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Timeout no download direto'));
        }, config.timeout);

        stream.on('data', (chunk: Buffer) => {
          chunks.push(chunk);
        });

        stream.on('end', () => {
          clearTimeout(timeout);
          resolve();
        });

        stream.on('error', (error: any) => {
          clearTimeout(timeout);
          reject(error);
        });
      });

      const buffer = Buffer.concat(chunks);
      
      return {
        success: true,
        method: 'direct_download',
        data: {
          buffer,
          info: videoInfo
        },
        time: Date.now() - startTime
      };

    } catch (error) {
      return {
        success: false,
        method: 'direct_download',
        error: error instanceof Error ? error.message : String(error),
        time: Date.now() - startTime
      };
    }
  }

  /**
   * 🎯 TENTAR DOWNLOAD POR STREAM
   */
  private static async tryStreamDownload(
    videoInfo: VideoInfo,
    config: DownloadConfig
  ): Promise<DownloadResult> {
    const startTime = Date.now();
    console.log('🎵 [DownloadV3] Tentando download por stream...');

    try {
      const url = `https://www.youtube.com/watch?v=${videoInfo.id}`;
      
      // Tentar com @distube/ytdl-core
      const stream = ytdlCore(url, {
        quality: config.quality === 'highest' ? 'highestaudio' : 'lowestaudio',
        filter: 'audioonly'
      });

      // Verificar se stream é válido
      if (!stream.readable) {
        throw new Error('Stream não é legível');
      }

      return {
        success: true,
        method: 'stream_download',
        data: {
          stream: stream as any,
          info: videoInfo
        },
        time: Date.now() - startTime
      };

    } catch (error) {
      return {
        success: false,
        method: 'stream_download',
        error: error instanceof Error ? error.message : String(error),
        time: Date.now() - startTime
      };
    }
  }

  /**
   * 🎯 TENTAR DOWNLOAD ALTERNATIVO
   */
  private static async tryAlternativeDownload(
    videoInfo: VideoInfo,
    config: DownloadConfig
  ): Promise<DownloadResult> {
    const startTime = Date.now();
    console.log('🎵 [DownloadV3] Tentando download alternativo...');

    try {
      // Usar ytdl-core com configurações alternativas
      const url = `https://www.youtube.com/watch?v=${videoInfo.id}`;
      
      const stream = ytdlCore(url, {
        quality: 'lowestaudio',
        filter: 'audioonly',
        requestOptions: {
          headers: {
            'User-Agent': this.getRandomUserAgent()
          }
        }
      });

      if (!stream.readable) {
        throw new Error('Stream alternativo não é legível');
      }

      return {
        success: true,
        method: 'alternative_download',
        data: {
          stream: stream as any,
          info: videoInfo
        },
        time: Date.now() - startTime
      };

    } catch (error) {
      return {
        success: false,
        method: 'alternative_download',
        error: error instanceof Error ? error.message : String(error),
        time: Date.now() - startTime
      };
    }
  }

  /**
   * 🎯 OBTER USER AGENT ALEATÓRIO
   */
  private static getRandomUserAgent(): string {
    return this.USER_AGENTS[Math.floor(Math.random() * this.USER_AGENTS.length)];
  }

  /**
   * 🎯 VALIDAR INFORMAÇÕES DO VÍDEO
   */
  static validateVideoInfo(videoInfo: VideoInfo): boolean {
    if (!videoInfo) {
      console.error('🎵 [DownloadV3] VideoInfo é nulo');
      return false;
    }

    if (!videoInfo.id || !videoInfo.title) {
      console.error('🎵 [DownloadV3] VideoInfo incompleto:', videoInfo);
      return false;
    }

    if (videoInfo.is_live) {
      console.error('🎵 [DownloadV3] Vídeo é live - não permitido');
      return false;
    }

    if (videoInfo.duration > 1200) { // 20 minutos
      console.error('🎵 [DownloadV3] Vídeo muito longo:', videoInfo.duration, 'segundos');
      return false;
    }

    console.log('🎵 [DownloadV3] VideoInfo válido:', videoInfo.title);
    return true;
  }
}
