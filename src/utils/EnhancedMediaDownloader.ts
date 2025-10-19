/**
 * 🚀 ENHANCED MEDIA DOWNLOADER
 * 
 * Utilitário aprimorado para download de mídia com fallbacks específicos
 * e tratamento robusto de erros do Baileys.
 */

import { downloadMediaMessage, WASocket, proto } from '@whiskeysockets/baileys';
import { RobustMediaDownloader, MediaDownloadResult, MediaDownloadOptions } from './RobustMediaDownloader';

export class EnhancedMediaDownloader {
  /**
   * 🎯 Download principal com fallbacks inteligentes
   */
  static async downloadMedia(
    message: proto.IWebMessageInfo,
    sock: WASocket,
    options: MediaDownloadOptions = {}
  ): Promise<MediaDownloadResult> {
    const logger = options.logger || console;
    
    try {
      logger.info('[EnhancedMediaDownloader] Iniciando download aprimorado');
      
      // Primeiro, tentar com o RobustMediaDownloader
      const robustResult = await RobustMediaDownloader.downloadMedia(message, sock, options);
      
      if (robustResult.success) {
        logger.info('[EnhancedMediaDownloader] ✅ Sucesso com RobustMediaDownloader');
        return robustResult;
      }
      
      logger.warn('[EnhancedMediaDownloader] RobustMediaDownloader falhou, tentando fallbacks');
      
      // Fallback 1: Tentar download direto sem reupload
      const fallback1 = await this.tryDirectDownload(message, sock, logger);
      if (fallback1.success) {
        logger.info('[EnhancedMediaDownloader] ✅ Sucesso com download direto');
        return fallback1;
      }
      
      // Fallback 2: Tentar com timeout reduzido
      const fallback2 = await this.tryReducedTimeout(message, sock, logger);
      if (fallback2.success) {
        logger.info('[EnhancedMediaDownloader] ✅ Sucesso com timeout reduzido');
        return fallback2;
      }
      
      // Fallback 3: Tentar com configurações alternativas
      const fallback3 = await this.tryAlternativeConfig(message, sock, logger);
      if (fallback3.success) {
        logger.info('[EnhancedMediaDownloader] ✅ Sucesso com configuração alternativa');
        return fallback3;
      }
      
      logger.error('[EnhancedMediaDownloader] ❌ Todos os métodos falharam');
      return {
        success: false,
        error: 'Todos os métodos de download falharam'
      };
      
    } catch (error) {
      logger.error('[EnhancedMediaDownloader] Erro crítico:', error);
      return {
        success: false,
        error: `Erro crítico: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      };
    }
  }

  /**
   * 🔄 Fallback 1: Download direto sem reupload
   */
  private static async tryDirectDownload(
    message: proto.IWebMessageInfo,
    sock: WASocket,
    logger: any
  ): Promise<MediaDownloadResult> {
    try {
      logger.debug('[EnhancedMediaDownloader] Tentando download direto');
      
      const buffer = await downloadMediaMessage(message, 'buffer', {});
      
      if (buffer && RobustMediaDownloader.validateMediaBuffer(buffer)) {
        return {
          success: true,
          buffer,
          strategy: 'Direct Download'
        };
      }
      
      return {
        success: false,
        error: 'Download direto falhou'
      };
      
    } catch (error) {
      logger.warn('[EnhancedMediaDownloader] Download direto falhou:', error);
      return {
        success: false,
        error: 'Download direto falhou'
      };
    }
  }

  /**
   * ⏱️ Fallback 2: Timeout reduzido
   */
  private static async tryReducedTimeout(
    message: proto.IWebMessageInfo,
    sock: WASocket,
    logger: any
  ): Promise<MediaDownloadResult> {
    try {
      logger.debug('[EnhancedMediaDownloader] Tentando com timeout reduzido');
      
      const buffer = await Promise.race([
        downloadMediaMessage(message, 'buffer', {}),
        new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Timeout reduzido')), 10000)
        )
      ]);
      
      if (buffer && RobustMediaDownloader.validateMediaBuffer(buffer)) {
        return {
          success: true,
          buffer,
          strategy: 'Reduced Timeout'
        };
      }
      
      return {
        success: false,
        error: 'Timeout reduzido falhou'
      };
      
    } catch (error) {
      logger.warn('[EnhancedMediaDownloader] Timeout reduzido falhou:', error);
      return {
        success: false,
        error: 'Timeout reduzido falhou'
      };
    }
  }

  /**
   * ⚙️ Fallback 3: Configuração alternativa
   */
  private static async tryAlternativeConfig(
    message: proto.IWebMessageInfo,
    sock: WASocket,
    logger: any
  ): Promise<MediaDownloadResult> {
    try {
      logger.debug('[EnhancedMediaDownloader] Tentando configuração alternativa');
      
      // Tentar com stream primeiro
      const stream = await downloadMediaMessage(message, 'stream', {});
      
      if (stream) {
        const chunks: Buffer[] = [];
        for await (const chunk of stream) {
          if (chunk && chunk.length > 0) {
            chunks.push(chunk);
          }
        }
        
        if (chunks.length > 0) {
          const buffer = Buffer.concat(chunks);
          if (RobustMediaDownloader.validateMediaBuffer(buffer)) {
            return {
              success: true,
              buffer,
              strategy: 'Alternative Stream'
            };
          }
        }
      }
      
      return {
        success: false,
        error: 'Configuração alternativa falhou'
      };
      
    } catch (error) {
      logger.warn('[EnhancedMediaDownloader] Configuração alternativa falhou:', error);
      return {
        success: false,
        error: 'Configuração alternativa falhou'
      };
    }
  }

  /**
   * 🔍 Diagnóstico completo da mídia
   */
  static async diagnoseMedia(
    message: proto.IWebMessageInfo,
    sock: WASocket
  ): Promise<any> {
    const debugInfo = RobustMediaDownloader.getMediaDebugInfo(message);
    
    return {
      ...debugInfo,
      timestamp: new Date().toISOString(),
      socketConnected: sock.user ? true : false,
      socketId: sock.user?.id || 'unknown'
    };
  }
}
