/**
 * 🎵 MUSIC DOWNLOAD POOL
 * 
 * Pool de conexões para downloads simultâneos de música
 * - Gerencia múltiplas instâncias do yt-dlp
 * - Rate limiting inteligente
 * - Queue de downloads
 * - Retry com backoff exponencial
 */

import { default as YTDlpWrap } from 'yt-dlp-wrap';
import { EventEmitter } from 'events';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';

export interface DownloadRequest {
  id: string;
  videoId: string;
  title: string;
  priority: number;
  timestamp: number;
  retries: number;
}

export interface DownloadResult {
  id: string;
  success: boolean;
  audioBuffer?: Buffer;
  error?: string;
  downloadTime: number;
}

export interface PoolConfig {
  maxConcurrent: number;
  maxRetries: number;
  retryDelay: number;
  maxQueueSize: number;
  rateLimitDelay: number;
}

export class MusicDownloadPool extends EventEmitter {
  private pool: YTDlpWrap[] = [];
  private queue: DownloadRequest[] = [];
  private activeDownloads = new Map<string, Promise<DownloadResult>>();
  private config: PoolConfig;
  private isProcessing = false;

  constructor(config: Partial<PoolConfig> = {}) {
    super();
    
    this.config = {
      maxConcurrent: 3, // Máximo 3 downloads simultâneos
      maxRetries: 3,
      retryDelay: 1000,
      maxQueueSize: 50,
      rateLimitDelay: 2000, // 2 segundos entre downloads
      ...config
    };

    this.initializePool();
  }

  /**
   * 🏊 INICIALIZAR POOL DE CONEXÕES
   */
  private initializePool(): void {
    console.log(`🎵 [DownloadPool] Inicializando pool com ${this.config.maxConcurrent} conexões...`);
    
    for (let i = 0; i < this.config.maxConcurrent; i++) {
      const ytDlp = new YTDlpWrap();
      this.pool.push(ytDlp);
    }
    
    console.log(`🎵 [DownloadPool] Pool inicializado com sucesso!`);
  }

  /**
   * 📥 ADICIONAR DOWNLOAD À FILA
   */
  public async addDownload(
    videoId: string, 
    title: string, 
    priority: number = 1
  ): Promise<DownloadResult> {
    const requestId = `${videoId}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    
    const request: DownloadRequest = {
      id: requestId,
      videoId,
      title,
      priority,
      timestamp: Date.now(),
      retries: 0
    };

    // Verificar se fila está cheia
    if (this.queue.length >= this.config.maxQueueSize) {
      throw new Error('Fila de downloads está cheia. Tente novamente em alguns minutos.');
    }

    // Adicionar à fila (ordenada por prioridade)
    this.queue.push(request);
    this.queue.sort((a, b) => b.priority - a.priority);

    console.log(`🎵 [DownloadPool] Download adicionado à fila: ${title} (posição: ${this.queue.length})`);

    // Iniciar processamento se não estiver rodando
    if (!this.isProcessing) {
      this.processQueue();
    }

    // Aguardar resultado
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Timeout: Download demorou muito para ser processado'));
      }, 300000); // 5 minutos timeout

      this.once(`download:${requestId}`, (result: DownloadResult) => {
        clearTimeout(timeout);
        if (result.success) {
          resolve(result);
        } else {
          reject(new Error(result.error));
        }
      });
    });
  }

  /**
   * ⚙️ PROCESSAR FILA DE DOWNLOADS
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing) return;
    
    this.isProcessing = true;
    console.log(`🎵 [DownloadPool] Iniciando processamento da fila...`);

    while (this.queue.length > 0 && this.activeDownloads.size < this.config.maxConcurrent) {
      const request = this.queue.shift();
      if (!request) break;

      // Verificar se ainda há slots disponíveis
      if (this.activeDownloads.size >= this.config.maxConcurrent) {
        this.queue.unshift(request); // Devolver à fila
        break;
      }

      // Processar download
      const downloadPromise = this.processDownload(request);
      this.activeDownloads.set(request.id, downloadPromise);

      // Aguardar um pouco para rate limiting
      await this.delay(this.config.rateLimitDelay);
    }

    this.isProcessing = false;
  }

  /**
   * 🎵 PROCESSAR DOWNLOAD INDIVIDUAL
   */
  private async processDownload(request: DownloadRequest): Promise<DownloadResult> {
    const startTime = Date.now();
    
    try {
      console.log(`🎵 [DownloadPool] Processando: ${request.title} (tentativa ${request.retries + 1})`);
      
      const audioBuffer = await this.downloadWithYtDlp(request.videoId, request.title);
      
      const result: DownloadResult = {
        id: request.id,
        success: true,
        audioBuffer,
        downloadTime: Date.now() - startTime
      };

      console.log(`🎵 [DownloadPool] ✅ Sucesso: ${request.title} (${result.downloadTime}ms)`);
      
      // Emitir resultado
      this.emit(`download:${request.id}`, result);
      
      return result;

    } catch (error) {
      console.error(`🎵 [DownloadPool] ❌ Erro: ${request.title} - ${error.message}`);
      
      // Tentar novamente se não excedeu tentativas
      if (request.retries < this.config.maxRetries) {
        request.retries++;
        
        // Backoff exponencial
        const delay = this.config.retryDelay * Math.pow(2, request.retries - 1);
        console.log(`🎵 [DownloadPool] Retry em ${delay}ms...`);
        
        setTimeout(() => {
          this.queue.unshift(request); // Adicionar no início da fila
          this.processQueue();
        }, delay);
        
        return {
          id: request.id,
          success: false,
          error: `Retry ${request.retries}/${this.config.maxRetries}`,
          downloadTime: Date.now() - startTime
        };
      }

      const result: DownloadResult = {
        id: request.id,
        success: false,
        error: error.message,
        downloadTime: Date.now() - startTime
      };

      // Emitir resultado de erro
      this.emit(`download:${request.id}`, result);
      
      return result;

    } finally {
      // Remover da lista de downloads ativos
      this.activeDownloads.delete(request.id);
      
      // Continuar processamento da fila
      this.processQueue();
    }
  }

  /**
   * 🎵 DOWNLOAD COM YT-DLP
   */
  private async downloadWithYtDlp(videoId: string, title: string): Promise<Buffer> {
    const ytDlp = this.pool[Math.floor(Math.random() * this.pool.length)];
    const outputPath = this.getTempPath('%(ext)s');
    const outputDir = path.dirname(outputPath);
    const outputTemplate = path.join(outputDir, '%(title)s.%(ext)s');
    
    await ytDlp.exec([
      `https://www.youtube.com/watch?v=${videoId}`,
      '--extract-audio',
      '--audio-format', 'mp3',
      '--audio-quality', '192K',
      '--output', outputTemplate,
      '--no-playlist',
      '--no-warnings',
      '--quiet',
      '--socket-timeout', '30',
      '--retries', '3'
    ]);

    // Procurar o arquivo baixado
    const files = fs.readdirSync(outputDir);
    const mp3File = files.find(file => file.endsWith('.mp3'));
    
    if (!mp3File) {
      throw new Error('Arquivo MP3 não encontrado após download');
    }

    const fullPath = path.join(outputDir, mp3File);
    const audioBuffer = fs.readFileSync(fullPath);
    
    // Limpar arquivo temporário
    fs.removeSync(fullPath);
    
    return audioBuffer;
  }

  /**
   * 📊 OBTER ESTATÍSTICAS DO POOL
   */
  public getStats() {
    return {
      poolSize: this.pool.length,
      queueSize: this.queue.length,
      activeDownloads: this.activeDownloads.size,
      maxConcurrent: this.config.maxConcurrent,
      maxQueueSize: this.config.maxQueueSize
    };
  }

  /**
   * 🧹 LIMPAR FILA
   */
  public clearQueue(): void {
    this.queue = [];
    console.log('🎵 [DownloadPool] Fila limpa!');
  }

  /**
   * ⏱️ DELAY
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 📁 OBTER CAMINHO TEMPORÁRIO
   */
  private getTempPath(extension: string): string {
    const tempDir = path.join(os.tmpdir(), 'music_download_pool');
    
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }
    
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 7);
    return path.join(tempDir, `${timestamp}${random}.${extension}`);
  }

  /**
   * 🔄 REINICIAR POOL
   */
  public restart(): void {
    console.log('🎵 [DownloadPool] Reiniciando pool...');
    
    // Limpar fila
    this.clearQueue();
    
    // Limpar downloads ativos
    this.activeDownloads.clear();
    
    // Reinicializar pool
    this.pool = [];
    this.initializePool();
    
    console.log('🎵 [DownloadPool] Pool reiniciado!');
  }
}

// Instância singleton
export const musicDownloadPool = new MusicDownloadPool();
