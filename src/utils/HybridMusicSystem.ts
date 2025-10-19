/**
 * 🎵 SISTEMA HÍBRIDO DE MÚSICA - Amanda Bot V3.2
 * 
 * Sistema robusto com múltiplas estratégias:
 * 1. yt-dlp (principal)
 * 2. yt-search + ytdl-core (fallback)
 * 3. Agentes e cookies para bypass
 * 4. Sistema de retry inteligente
 * 
 * @author Wellington
 * @version 3.2.4 - SISTEMA HÍBRIDO ROBUSTO
 * @since 2025-01-15
 */

import { spawn } from 'child_process';
import ytdl from 'ytdl-core';
import yts from 'yt-search';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';

export interface YTInfo {
  id_video: string;
  title: string;
  description: string;
  duration: number;
  channel: string;
  is_live: boolean;
  duration_formatted: string;
  url: string;
}

export interface DownloadResult {
  success: boolean;
  audioBuffer?: Buffer;
  error?: string;
  method?: string;
}

/**
 * 🎯 SISTEMA HÍBRIDO DE MÚSICA ROBUSTO
 */
export class HybridMusicSystem {
  private static tempDir = path.join(os.tmpdir(), 'amanda-bot-music');
  private static userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
  
  /**
   * 🚀 INICIALIZAR SISTEMA
   */
  static async initialize(): Promise<void> {
    try {
      await fs.ensureDir(this.tempDir);
      console.log('🎵 [HybridMusic] Sistema inicializado com sucesso');
    } catch (error) {
      console.error('🎵 [HybridMusic] Erro na inicialização:', error);
    }
  }

  /**
   * 🎯 BUSCAR MÚSICA COM SISTEMA HÍBRIDO
   */
  static async searchMusic(query: string): Promise<YTInfo | null> {
    console.log(`🎵 [HybridMusic] Buscando: "${query}"`);
    
    // Estratégia 1: Tentar yt-dlp primeiro
    try {
      const ytdlpResult = await this.searchWithYtDlp(query);
      if (ytdlpResult) {
        console.log(`🎵 [HybridMusic] ✅ Sucesso com yt-dlp: "${ytdlpResult.title}"`);
        return ytdlpResult;
      }
    } catch (error) {
      console.log(`🎵 [HybridMusic] ⚠️ yt-dlp falhou: ${error}`);
    }

    // Estratégia 2: Fallback com yt-search + ytdl-core
    try {
      const fallbackResult = await this.searchWithFallback(query);
      if (fallbackResult) {
        console.log(`🎵 [HybridMusic] ✅ Sucesso com fallback: "${fallbackResult.title}"`);
        return fallbackResult;
      }
    } catch (error) {
      console.log(`🎵 [HybridMusic] ⚠️ Fallback falhou: ${error}`);
    }

    console.log(`🎵 [HybridMusic] ❌ Todas as estratégias falharam`);
    return null;
  }

  /**
   * 📥 DOWNLOAD DE ÁUDIO COM SISTEMA HÍBRIDO
   */
  static async downloadAudio(videoId: string): Promise<DownloadResult> {
    console.log(`🎵 [HybridMusic] Download: ${videoId}`);
    
    // Estratégia 1: yt-dlp
    try {
      const ytdlpResult = await this.downloadWithYtDlp(videoId);
      if (ytdlpResult.success) {
        console.log(`🎵 [HybridMusic] ✅ Download com yt-dlp: ${ytdlpResult.audioBuffer?.length} bytes`);
        return ytdlpResult;
      }
    } catch (error) {
      console.log(`🎵 [HybridMusic] ⚠️ yt-dlp download falhou: ${error}`);
    }

    // Estratégia 2: ytdl-core com agente
    try {
      const ytdlResult = await this.downloadWithYtdlCore(videoId);
      if (ytdlResult.success) {
        console.log(`🎵 [HybridMusic] ✅ Download com ytdl-core: ${ytdlResult.audioBuffer?.length} bytes`);
        return ytdlResult;
      }
    } catch (error) {
      console.log(`🎵 [HybridMusic] ⚠️ ytdl-core download falhou: ${error}`);
    }

    return {
      success: false,
      error: 'Todas as estratégias de download falharam',
      method: 'hybrid'
    };
  }

  /**
   * 🔍 BUSCAR COM YT-DLP
   */
  private static async searchWithYtDlp(query: string): Promise<YTInfo | null> {
    return new Promise((resolve, reject) => {
      const isURL = query.includes('youtube.com') || query.includes('youtu.be');
      let videoId: string | undefined;

      if (isURL) {
        const match = query.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/);
        videoId = match ? match[1] : undefined;
      } else {
        // Para busca por texto, usar yt-search primeiro
        yts(query).then(({ videos }) => {
          if (videos.length === 0) {
            resolve(null);
            return;
          }
          videoId = videos[0].url;
          this.getVideoInfoWithYtDlp(videoId).then(resolve).catch(reject);
        }).catch(reject);
        return;
      }

      if (!videoId) {
        resolve(null);
        return;
      }

      this.getVideoInfoWithYtDlp(videoId).then(resolve).catch(reject);
    });
  }

  /**
   * 📊 OBTER INFORMAÇÕES COM YT-DLP
   */
  private static async getVideoInfoWithYtDlp(videoId: string): Promise<YTInfo | null> {
    return new Promise((resolve, reject) => {
      const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
      const args = [
        '--dump-json',
        '--no-warnings',
        '--no-playlist',
        '--user-agent', this.userAgent,
        videoUrl
      ];

      const ytdlp = spawn('yt-dlp', args);
      let output = '';
      let errorOutput = '';

      ytdlp.stdout.on('data', (data) => {
        output += data.toString();
      });

      ytdlp.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      ytdlp.on('close', (code) => {
        if (code === 0 && output) {
          try {
            const info = JSON.parse(output);
            const ytInfo: YTInfo = {
              id_video: videoId,
              title: info.title || 'Título não disponível',
              description: info.description || '',
              duration: info.duration || 0,
              channel: info.uploader || 'Canal desconhecido',
              is_live: info.is_live || false,
              duration_formatted: this.formatSeconds(info.duration || 0),
              url: videoUrl
            };
            resolve(ytInfo);
          } catch (error) {
            reject(new Error(`Erro ao processar JSON: ${error}`));
          }
        } else {
          reject(new Error(`yt-dlp falhou: ${errorOutput}`));
        }
      });

      ytdlp.on('error', (error) => {
        reject(new Error(`Erro ao executar yt-dlp: ${error.message}`));
      });
    });
  }

  /**
   * 📥 DOWNLOAD COM YT-DLP
   */
  private static async downloadWithYtDlp(videoId: string): Promise<DownloadResult> {
    return new Promise((resolve) => {
      const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
      const outputPath = path.join(this.tempDir, `${videoId}.%(ext)s`);
      
      const args = [
        '--extract-audio',
        '--audio-format', 'mp3',
        '--audio-quality', '128K',
        '--output', outputPath,
        '--no-playlist',
        '--no-warnings',
        '--user-agent', this.userAgent,
        videoUrl
      ];

      const ytdlp = spawn('yt-dlp', args);
      let errorOutput = '';

      ytdlp.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      ytdlp.on('close', async (code) => {
        if (code === 0) {
          try {
            // Encontrar arquivo baixado
            const files = await fs.readdir(this.tempDir);
            const audioFile = files.find(file => file.startsWith(videoId) && file.endsWith('.mp3'));
            
            if (audioFile) {
              const audioPath = path.join(this.tempDir, audioFile);
              const audioBuffer = await fs.readFile(audioPath);
              await fs.remove(audioPath);
              
              resolve({
                success: true,
                audioBuffer,
                method: 'yt-dlp'
              });
            } else {
              resolve({
                success: false,
                error: 'Arquivo de áudio não encontrado',
                method: 'yt-dlp'
              });
            }
          } catch (error) {
            resolve({
              success: false,
              error: `Erro ao processar arquivo: ${error}`,
              method: 'yt-dlp'
            });
          }
        } else {
          resolve({
            success: false,
            error: `yt-dlp falhou: ${errorOutput}`,
            method: 'yt-dlp'
          });
        }
      });

      ytdlp.on('error', (error) => {
        resolve({
          success: false,
          error: `Erro ao executar yt-dlp: ${error.message}`,
          method: 'yt-dlp'
        });
      });
    });
  }

  /**
   * 🔍 BUSCAR COM FALLBACK (yt-search + ytdl-core)
   */
  private static async searchWithFallback(query: string): Promise<YTInfo | null> {
    try {
      const isURL = query.includes('youtube.com') || query.includes('youtu.be');
      let videoId: string | undefined;

      if (isURL) {
        const match = query.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/);
        videoId = match ? match[1] : undefined;
      } else {
        const { videos } = await yts(query);
        if (!videos.length) {
          return null;
        }
        videoId = videos[0].url;
      }

      if (!videoId) {
        return null;
      }

      // Obter informações com ytdl-core
      const info = await ytdl.getInfo(videoId, {
        requestOptions: {
          headers: {
            'User-Agent': this.userAgent
          }
        }
      });

      const ytInfo: YTInfo = {
        id_video: videoId,
        title: info.videoDetails.title || 'Título não disponível',
        description: info.videoDetails.description || '',
        duration: parseInt(info.videoDetails.lengthSeconds) || 0,
        channel: info.videoDetails.author?.name || 'Canal desconhecido',
        is_live: (info.videoDetails as any).isLiveContent || false,
        duration_formatted: this.formatSeconds(parseInt(info.videoDetails.lengthSeconds) || 0),
        url: `https://www.youtube.com/watch?v=${videoId}`
      };

      return ytInfo;

    } catch (error) {
      throw new Error(`Fallback falhou: ${error}`);
    }
  }

  /**
   * 📥 DOWNLOAD COM YTDL-CORE
   */
  private static async downloadWithYtdlCore(videoId: string): Promise<DownloadResult> {
    return new Promise((resolve) => {
      try {
        const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
        const stream = ytdl(videoUrl, {
          quality: 'highestaudio',
          filter: 'audioonly',
          requestOptions: {
            headers: {
              'User-Agent': this.userAgent
            }
          }
        });

        const chunks: Buffer[] = [];

        stream.on('data', (chunk) => {
          chunks.push(chunk);
        });

        stream.on('end', () => {
          const audioBuffer = Buffer.concat(chunks);
          resolve({
            success: true,
            audioBuffer,
            method: 'ytdl-core'
          });
        });

        stream.on('error', (error) => {
          resolve({
            success: false,
            error: `ytdl-core falhou: ${error.message}`,
            method: 'ytdl-core'
          });
        });

      } catch (error) {
        resolve({
          success: false,
          error: `Erro no ytdl-core: ${error}`,
          method: 'ytdl-core'
        });
      }
    });
  }

  /**
   * ⏱️ FORMATAR SEGUNDOS EM MM:SS
   */
  private static formatSeconds(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  /**
   * 🧹 LIMPAR ARQUIVOS TEMPORÁRIOS
   */
  static async cleanup(): Promise<void> {
    try {
      await fs.remove(this.tempDir);
      console.log('🎵 [HybridMusic] Limpeza concluída');
    } catch (error) {
      console.error('🎵 [HybridMusic] Erro na limpeza:', error);
    }
  }
}
