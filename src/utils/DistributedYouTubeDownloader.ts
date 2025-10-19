/**
 * 🌐 SISTEMA DE DOWNLOAD DISTRIBUÍDO DO YOUTUBE
 * 
 * Sistema para fazer múltiplas requisições simultâneas
 * com IPs diferentes para evitar timeouts e bloqueios.
 * 
 * @author Amanda Bot
 * @version 2.0
 * @created 2024
 */

import ytdl from '@distube/ytdl-core';
import { ProxyRotationSystem } from './ProxyRotationSystem';
import axios from 'axios';

export interface DownloadResult {
  success: boolean;
  data?: any;
  method: string;
  time: number;
  error?: string;
}

export class DistributedYouTubeDownloader {
  private static readonly MAX_PARALLEL_REQUESTS = 5;
  private static readonly REQUEST_TIMEOUT = 15000;

  /**
   * 🌐 DOWNLOAD DISTRIBUÍDO
   */
  public static async downloadDistributed(
    videoUrl: string,
    options: {
      useProxies?: boolean;
      parallelRequests?: number;
      timeout?: number;
    } = {}
  ): Promise<DownloadResult> {
    const {
      useProxies = true,
      parallelRequests = 3,
      timeout = this.REQUEST_TIMEOUT
    } = options;

    console.log(`🌐 [DistributedYouTubeDownloader] Iniciando download distribuído para ${videoUrl}`);

    try {
      // 1. Tentar método original primeiro
      console.log(`🔄 [DistributedYouTubeDownloader] Tentativa 1: Método original`);
      const originalResult = await this.tryOriginalMethod(videoUrl, timeout);
      if (originalResult.success) {
        return originalResult;
      }

      // 2. Tentar com proxies
      if (useProxies) {
        console.log(`🔄 [DistributedYouTubeDownloader] Tentativa 2: Com proxies`);
        const proxyResult = await this.tryWithProxies(videoUrl, timeout);
        if (proxyResult.success) {
          return proxyResult;
        }
      }

      // 3. Tentar requisições paralelas
      console.log(`🔄 [DistributedYouTubeDownloader] Tentativa 3: Requisições paralelas`);
      const parallelResult = await this.tryParallelRequests(videoUrl, parallelRequests, timeout);
      if (parallelResult.success) {
        return parallelResult;
      }

      // 4. Tentar com rotação de IPs
      console.log(`🔄 [DistributedYouTubeDownloader] Tentativa 4: Rotação de IPs`);
      const rotationResult = await this.tryWithIPRotation(videoUrl, timeout);
      if (rotationResult.success) {
        return rotationResult;
      }

      throw new Error('Todas as estratégias de download distribuído falharam');

    } catch (error) {
      console.error(`❌ [DistributedYouTubeDownloader] Erro geral:`, error);
      return {
        success: false,
        method: 'distributed_error',
        time: 0,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * 🎯 MÉTODO ORIGINAL
   */
  private static async tryOriginalMethod(videoUrl: string, timeout: number): Promise<DownloadResult> {
    const startTime = Date.now();
    
    try {
      const videoInfo = await ytdl.getInfo(videoUrl);
      const time = Date.now() - startTime;
      
      return {
        success: true,
        data: videoInfo,
        method: 'original',
        time
      };
    } catch (error) {
      const time = Date.now() - startTime;
      return {
        success: false,
        method: 'original',
        time,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * 🌐 TENTAR COM PROXIES
   */
  private static async tryWithProxies(videoUrl: string, timeout: number): Promise<DownloadResult> {
    const startTime = Date.now();
    
    try {
      // Configurar proxies se não estiverem configurados
      if (ProxyRotationSystem.getStats().totalProxies === 0) {
        ProxyRotationSystem.addFreeProxies();
      }

      const result = await ProxyRotationSystem.makeSmartRequest(videoUrl);
      const time = Date.now() - startTime;
      
      return {
        success: true,
        data: result,
        method: 'proxy',
        time
      };
    } catch (error) {
      const time = Date.now() - startTime;
      return {
        success: false,
        method: 'proxy',
        time,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * 🔄 REQUISIÇÕES PARALELAS
   */
  private static async tryParallelRequests(
    videoUrl: string, 
    numRequests: number, 
    timeout: number
  ): Promise<DownloadResult> {
    const startTime = Date.now();
    
    try {
      const requests = Array.from({ length: numRequests }, (_, i) => 
        this.makeSingleRequest(videoUrl, timeout, i)
      );

      const results = await Promise.allSettled(requests);
      
      // Encontrar primeiro sucesso
      for (let i = 0; i < results.length; i++) {
        const result = results[i];
        if (result.status === 'fulfilled' && result.value.success) {
          const time = Date.now() - startTime;
          return {
            success: true,
            data: result.value.data,
            method: `parallel_${i + 1}`,
            time
          };
        }
      }

      const time = Date.now() - startTime;
      return {
        success: false,
        method: 'parallel',
        time,
        error: 'Todas as requisições paralelas falharam'
      };

    } catch (error) {
      const time = Date.now() - startTime;
      return {
        success: false,
        method: 'parallel',
        time,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * 🌐 ROTAÇÃO DE IPs
   */
  private static async tryWithIPRotation(videoUrl: string, timeout: number): Promise<DownloadResult> {
    const startTime = Date.now();
    
    try {
      // Simular rotação de IPs usando diferentes User-Agents e headers
      const userAgents = [
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:89.0) Gecko/20100101',
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:89.0) Gecko/20100101'
      ];

      for (let i = 0; i < userAgents.length; i++) {
        try {
          const userAgent = userAgents[i];
          console.log(`🔄 [DistributedYouTubeDownloader] Tentando IP ${i + 1} com User-Agent: ${userAgent.substring(0, 50)}...`);
          
          const response = await axios.get(videoUrl, {
            timeout,
            headers: {
              'User-Agent': userAgent,
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
              'Accept-Encoding': 'gzip, deflate',
              'Connection': 'keep-alive',
              'Upgrade-Insecure-Requests': '1',
              'Cache-Control': 'no-cache',
              'Pragma': 'no-cache'
            }
          });

          const time = Date.now() - startTime;
          return {
            success: true,
            data: response.data,
            method: `ip_rotation_${i + 1}`,
            time
          };

        } catch (error) {
          console.log(`❌ [DistributedYouTubeDownloader] IP ${i + 1} falhou:`, (error as Error).message);
          if (i < userAgents.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }
      }

      const time = Date.now() - startTime;
      return {
        success: false,
        method: 'ip_rotation',
        time,
        error: 'Todos os IPs falharam'
      };

    } catch (error) {
      const time = Date.now() - startTime;
      return {
        success: false,
        method: 'ip_rotation',
        time,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * 🎯 FAZER REQUISIÇÃO ÚNICA
   */
  private static async makeSingleRequest(
    videoUrl: string, 
    timeout: number, 
    index: number
  ): Promise<DownloadResult> {
    const startTime = Date.now();
    
    try {
      // Usar diferentes configurações para cada requisição
      const configs = [
        { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
        { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36' },
        { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36' }
      ];

      const config = configs[index % configs.length];
      
      const response = await axios.get(videoUrl, {
        timeout,
        headers: {
          'User-Agent': config.userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
          'Accept-Encoding': 'gzip, deflate',
          'Connection': 'keep-alive',
          'Upgrade-Insecure-Requests': '1'
        }
      });

      const time = Date.now() - startTime;
      return {
        success: true,
        data: response.data,
        method: `single_${index + 1}`,
        time
      };

    } catch (error) {
      const time = Date.now() - startTime;
      return {
        success: false,
        method: `single_${index + 1}`,
        time,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * 📊 ESTATÍSTICAS DO SISTEMA
   */
  public static getStats(): {
    maxParallelRequests: number;
    requestTimeout: number;
    proxyStats: any;
  } {
    return {
      maxParallelRequests: this.MAX_PARALLEL_REQUESTS,
      requestTimeout: this.REQUEST_TIMEOUT,
      proxyStats: ProxyRotationSystem.getStats()
    };
  }
}
