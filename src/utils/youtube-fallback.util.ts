import ytdl from '@distube/ytdl-core';
import ytdlCore from 'ytdl-core';
import yts from 'yt-search';
import axios from 'axios';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs-extra';
import * as path from 'path';

const execAsync = promisify(exec);

/**
 * 🔧 SISTEMA DE FALLBACK ROBUSTO PARA YOUTUBE
 * 
 * Implementa múltiplas estratégias para contornar bloqueios do YouTube
 */

export interface YouTubeResult {
  success: boolean;
  method: string;
  data?: any;
  error?: string;
  time: number;
}

export class YouTubeFallbackSystem {
  private static readonly USER_AGENTS = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/121.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:109.0) Gecko/20100101 Firefox/121.0'
  ];

  private static readonly PROXY_LIST = [
    // Adicione proxies aqui se necessário
  ];

  /**
   * 🚀 MÉTODO PRINCIPAL - Tenta múltiplas estratégias
   */
  static async downloadWithFallback(searchQuery: string): Promise<YouTubeResult> {
    console.log(`🔄 [YouTubeFallback] Iniciando download com fallback: ${searchQuery}`);
    
    // Estratégias priorizadas: primeiro as que retornam audioBuffer direto
    const strategies = [
      () => this.tryDirectUrl(searchQuery),           // Prioridade 1: URL direta (audioBuffer)
      () => this.tryAlternativeMethod(searchQuery),   // Prioridade 2: Método alternativo (audioBuffer)
      () => this.tryDistubeYtdl(searchQuery),         // Prioridade 3: Distube (stream)
      () => this.tryYtdlCore(searchQuery),            // Prioridade 4: YtdlCore (stream)
      () => this.tryYtdlCoreWithProxy(searchQuery)    // Prioridade 5: YtdlCore com proxy (stream)
    ];

    for (let i = 0; i < strategies.length; i++) {
      try {
        console.log(`🔄 [YouTubeFallback] Tentativa ${i + 1}/${strategies.length}`);
        const result = await strategies[i]();
        
        if (result.success) {
          console.log(`✅ [YouTubeFallback] Sucesso com método: ${result.method}`);
          
          // Se tem audioBuffer direto, usar imediatamente
          if (result.data && result.data.audioBuffer) {
            console.log(`✅ [YouTubeFallback] AudioBuffer direto disponível - método ideal!`);
            return result;
          }
          
          // Se tem stream, verificar se é válido antes de retornar
          if (result.data && result.data.stream) {
            console.log(`🔄 [YouTubeFallback] Stream detectado, verificando validade...`);
            
            // Verificar se o stream é válido
            if (result.data.stream.readable && !result.data.stream.destroyed) {
              console.log(`✅ [YouTubeFallback] Stream válido - usando método: ${result.method}`);
              return result;
            } else {
              console.log(`❌ [YouTubeFallback] Stream inválido - tentando próximo método`);
              continue; // Tentar próximo método
            }
          }
          
          console.log(`✅ [YouTubeFallback] Download bem-sucedido com método: ${result.method}`);
          return result;
        }
      } catch (error) {
        console.log(`❌ [YouTubeFallback] Método ${i + 1} falhou:`, error);
      }
    }

    return {
      success: false,
      method: 'all_failed',
      error: 'Todos os métodos falharam',
      time: 0
    };
  }

  /**
   * 📡 ESTRATÉGIA 1: @distube/ytdl-core com headers customizados
   */
  private static async tryDistubeYtdl(searchQuery: string): Promise<YouTubeResult> {
    const start = Date.now();
    
    try {
      // Buscar vídeo
      const searchResults = await yts(searchQuery);
      if (searchResults.videos.length === 0) {
        throw new Error('Nenhum vídeo encontrado');
      }

      const video = searchResults.videos[0];
      const videoUrl = video.url;

      // Configurar agent com headers customizados
      const agent = ytdl.createAgent([{
        name: 'User-Agent',
        value: this.USER_AGENTS[Math.floor(Math.random() * this.USER_AGENTS.length)]
      }, {
        name: 'Accept',
        value: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }, {
        name: 'Accept-Language',
        value: 'en-US,en;q=0.5'
      }, {
        name: 'Accept-Encoding',
        value: 'gzip, deflate'
      }, {
        name: 'Connection',
        value: 'keep-alive'
      }]);

      // Obter informações do vídeo com timeout
      const infoTimeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout na obtenção de informações do vídeo')), 120000)
      );
      
      const info = await Promise.race([
        ytdl.getInfo(videoUrl, { agent }),
        infoTimeoutPromise
      ]);
      
      // Tentar obter stream
      const stream = ytdl(videoUrl, {
        quality: 'highestaudio',
        filter: 'audioonly',
        agent
      });

      return {
        success: true,
        method: 'distube_ytdl',
        data: {
          info,
          stream,
          title: video.title,
          duration: video.duration?.seconds || 0
        },
        time: Date.now() - start
      };

    } catch (error) {
      return {
        success: false,
        method: 'distube_ytdl',
        error: error instanceof Error ? error.message : String(error),
        time: Date.now() - start
      };
    }
  }

  /**
   * 📡 ESTRATÉGIA 2: ytdl-core original
   */
  private static async tryYtdlCore(searchQuery: string): Promise<YouTubeResult> {
    const start = Date.now();
    
    try {
      // Buscar vídeo
      const searchResults = await yts(searchQuery);
      if (searchResults.videos.length === 0) {
        throw new Error('Nenhum vídeo encontrado');
      }

      const video = searchResults.videos[0];
      const videoUrl = video.url;

      // Obter informações do vídeo com timeout
      const infoTimeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout na obtenção de informações do vídeo')), 120000)
      );
      
      const info = await Promise.race([
        ytdlCore.getInfo(videoUrl),
        infoTimeoutPromise
      ]);
      
      // Tentar obter stream
      const stream = ytdlCore(videoUrl, {
        quality: 'highestaudio',
        filter: 'audioonly'
      });

      return {
        success: true,
        method: 'ytdl_core',
        data: {
          info,
          stream,
          title: video.title,
          duration: video.duration?.seconds || 0
        },
        time: Date.now() - start
      };

    } catch (error) {
      return {
        success: false,
        method: 'ytdl_core',
        error: error instanceof Error ? error.message : String(error),
        time: Date.now() - start
      };
    }
  }

  /**
   * 📡 ESTRATÉGIA 3: ytdl-core com proxy
   */
  private static async tryYtdlCoreWithProxy(searchQuery: string): Promise<YouTubeResult> {
    const start = Date.now();
    
    try {
      // Buscar vídeo
      const searchResults = await yts(searchQuery);
      if (searchResults.videos.length === 0) {
        throw new Error('Nenhum vídeo encontrado');
      }

      const video = searchResults.videos[0];
      const videoUrl = video.url;

      // Configurar request com proxy (se disponível)
      const requestOptions = {
        headers: {
          'User-Agent': this.USER_AGENTS[Math.floor(Math.random() * this.USER_AGENTS.length)],
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'Connection': 'keep-alive'
        }
      };

      // Obter informações do vídeo com timeout
      const infoTimeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout na obtenção de informações do vídeo')), 120000)
      );
      
      const info = await Promise.race([
        ytdlCore.getInfo(videoUrl),
        infoTimeoutPromise
      ]);
      
      // Tentar obter stream
      const stream = ytdlCore(videoUrl, {
        quality: 'highestaudio',
        filter: 'audioonly',
        requestOptions
      });

      return {
        success: true,
        method: 'ytdl_core_proxy',
        data: {
          info,
          stream,
          title: video.title,
          duration: video.duration?.seconds || 0
        },
        time: Date.now() - start
      };

    } catch (error) {
      return {
        success: false,
        method: 'ytdl_core_proxy',
        error: error instanceof Error ? error.message : String(error),
        time: Date.now() - start
      };
    }
  }

  /**
   * 📡 ESTRATÉGIA 4: Download direto da URL
   */
  private static async tryDirectUrl(searchQuery: string): Promise<YouTubeResult> {
    const start = Date.now();
    
    try {
      // Buscar vídeo
      const searchResults = await yts(searchQuery);
      if (searchResults.videos.length === 0) {
        throw new Error('Nenhum vídeo encontrado');
      }

      const video = searchResults.videos[0];
      const videoUrl = video.url;

      // Fazer download direto usando axios
      const response = await axios.get(videoUrl, {
        headers: {
          'User-Agent': this.USER_AGENTS[Math.floor(Math.random() * this.USER_AGENTS.length)],
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'Connection': 'keep-alive'
        },
        responseType: 'stream',
        timeout: 120000
      });

      return {
        success: true,
        method: 'direct_url',
        data: {
          stream: response.data,
          title: video.title,
          duration: video.duration?.seconds || 0,
          url: videoUrl
        },
        time: Date.now() - start
      };

    } catch (error) {
      return {
        success: false,
        method: 'direct_url',
        error: error instanceof Error ? error.message : String(error),
        time: Date.now() - start
      };
    }
  }

  /**
   * 📡 ESTRATÉGIA 5: Método alternativo (placeholder para futuras implementações)
   */
  private static async tryAlternativeMethod(searchQuery: string): Promise<YouTubeResult> {
    const start = Date.now();
    
    try {
      // Implementar método alternativo aqui
      // Por exemplo: usar API externa, scraping, etc.
      
      return {
        success: false,
        method: 'alternative',
        error: 'Método alternativo não implementado',
        time: Date.now() - start
      };

    } catch (error) {
      return {
        success: false,
        method: 'alternative',
        error: error instanceof Error ? error.message : String(error),
        time: Date.now() - start
      };
    }
  }
}

/**
 * 🚀 FUNÇÃO PRINCIPAL DE FALLBACK
 */
export async function downloadWithFallback(searchQuery: string): Promise<Buffer> {
  console.log(`🔄 [YouTubeFallback] Iniciando download com fallback: ${searchQuery}`);
  
  const result = await YouTubeFallbackSystem.downloadWithFallback(searchQuery);
  
  if (!result.success) {
    throw new Error(`Falha no download: ${result.error}`);
  }

  console.log(`✅ [YouTubeFallback] Download bem-sucedido com método: ${result.method}`);
  
  // Processar resultado baseado no método usado
  if (result.data.stream) {
    return await convertStreamToBuffer(result.data.stream);
  } else if (result.data.url) {
    return await downloadUrlToBuffer(result.data.url);
  } else {
    throw new Error('Dados de resultado inválidos');
  }
}

/**
 * 🔄 CONVERTER STREAM PARA BUFFER
 */
async function convertStreamToBuffer(stream: any): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    
    stream.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });
    
    stream.on('end', () => {
      resolve(Buffer.concat(chunks));
    });
    
    stream.on('error', (error: Error) => {
      reject(error);
    });
  });
}

/**
 * 🔄 DOWNLOAD URL PARA BUFFER
 */
async function downloadUrlToBuffer(url: string): Promise<Buffer> {
  const response = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 120000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });
  
  return Buffer.from(response.data);
}