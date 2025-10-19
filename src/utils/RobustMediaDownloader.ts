/**
 * 🛡️ ROBUST MEDIA DOWNLOADER
 * 
 * Utilitário robusto para download de mídia com múltiplas estratégias
 * e tratamento de erros específicos do Baileys.
 */

import { downloadMediaMessage, WASocket, proto } from '@whiskeysockets/baileys';

export interface MediaDownloadOptions {
  /** Tentar reupload se a mídia expirou */
  allowReupload?: boolean;
  /** Timeout para download em ms */
  timeout?: number;
  /** Logger personalizado */
  logger?: any;
}

export interface MediaDownloadResult {
  success: boolean;
  buffer?: Buffer;
  error?: string;
  strategy?: string;
}

export class RobustMediaDownloader {
  /**
   * 🔄 Baixa mídia com múltiplas estratégias
   */
  static async downloadMedia(
    message: proto.IWebMessageInfo,
    sock: WASocket,
    options: MediaDownloadOptions = {}
  ): Promise<MediaDownloadResult> {
    const {
      allowReupload = true,
      timeout = 30000,
      logger = console
    } = options;

    // Log de debug inicial
    logger.info('[RobustMediaDownloader] Iniciando download de mídia');
    const debugInfo = this.getMediaDebugInfo(message);
    logger.info('[RobustMediaDownloader] Debug info:', debugInfo);

    // Verificar se a mensagem tem mídia
    const mediaMessage = this.extractMediaMessage(message);
    if (!mediaMessage) {
      logger.warn('[RobustMediaDownloader] Nenhuma mídia encontrada na mensagem');
      return {
        success: false,
        error: 'Nenhuma mídia encontrada na mensagem'
      };
    }

    // Verificar se a mídia tem chave válida
    if (!mediaMessage.mediaKey || !mediaMessage.url) {
      logger.warn('[RobustMediaDownloader] Mídia expirada ou inválida', {
        hasMediaKey: !!mediaMessage.mediaKey,
        hasUrl: !!mediaMessage.url,
        mimetype: mediaMessage.mimetype
      });
      
      // Tentar download mesmo sem chave válida (fallback)
      logger.info('[RobustMediaDownloader] Tentando download sem chave válida...');
      try {
        const fallbackBuffer = await this.downloadAsBuffer(message, sock, false, logger);
        if (fallbackBuffer && this.validateMediaBuffer(fallbackBuffer)) {
          logger.info('[RobustMediaDownloader] ✅ Sucesso com fallback sem chave');
          return {
            success: true,
            buffer: fallbackBuffer,
            strategy: 'Fallback sem chave'
          };
        }
      } catch (fallbackError) {
        logger.warn('[RobustMediaDownloader] Fallback sem chave falhou:', fallbackError);
      }
      
      return {
        success: false,
        error: 'Mídia expirada ou inválida - chave de mídia ausente'
      };
    }

    // Estratégias de download em ordem de preferência
    const strategies = [
      { name: 'Buffer com Reupload', fn: () => this.downloadAsBuffer(message, sock, true, logger) },
      { name: 'Buffer sem Reupload', fn: () => this.downloadAsBuffer(message, sock, false, logger) },
      { name: 'Stream com Reupload', fn: () => this.downloadAsStream(message, sock, true, logger) },
      { name: 'Stream sem Reupload', fn: () => this.downloadAsStream(message, sock, false, logger) }
    ];

    // Se reupload não for permitido, remover estratégias com reupload
    if (!allowReupload) {
      strategies.splice(0, 1); // Remove primeira estratégia (com reupload)
      strategies.splice(1, 1); // Remove terceira estratégia (stream com reupload)
    }

    // Tentar cada estratégia
    for (const strategy of strategies) {
      try {
        logger.info(`[RobustMediaDownloader] Tentando estratégia: ${strategy.name}`);
        
        const buffer = await Promise.race([
          strategy.fn(),
          new Promise<never>((_, reject) => 
            setTimeout(() => reject(new Error('Timeout')), timeout)
          )
        ]);

        // Validar buffer antes de retornar
        if (buffer && this.validateMediaBuffer(buffer)) {
          logger.info(`[RobustMediaDownloader] ✅ Sucesso com estratégia: ${strategy.name}`, {
            bufferSize: buffer.length,
            strategy: strategy.name
          });
          return {
            success: true,
            buffer,
            strategy: strategy.name
          };
        } else {
          logger.warn(`[RobustMediaDownloader] ⚠️ Buffer inválido retornado pela estratégia: ${strategy.name}`, {
            bufferSize: buffer?.length || 0,
            isValid: buffer ? this.validateMediaBuffer(buffer) : false
          });
        }
      } catch (error) {
        logger.warn(`[RobustMediaDownloader] ⚠️ Estratégia ${strategy.name} falhou:`, {
          error: error instanceof Error ? error.message : 'Erro desconhecido',
          stack: error instanceof Error ? error.stack : undefined
        });
        continue;
      }
    }

    // Todas as estratégias falharam
    return {
      success: false,
      error: 'Todas as estratégias de download falharam'
    };
  }

  /**
   * 📦 Baixa mídia como buffer
   */
  private static async downloadAsBuffer(
    message: proto.IWebMessageInfo,
    sock: WASocket,
    useReupload: boolean,
    logger: any
  ): Promise<Buffer> {
    try {
      const options: any = {};
      
      if (useReupload) {
        options.reuploadRequest = sock.updateMediaMessage;
        logger.debug('[RobustMediaDownloader] Usando reupload para buffer');
      }

      logger.debug('[RobustMediaDownloader] Chamando downloadMediaMessage com buffer');
      const buffer = await downloadMediaMessage(
        message,
        'buffer',
        {},
        options
      );

      if (!buffer) {
        throw new Error('Buffer vazio retornado pelo downloadMediaMessage');
      }

      if (!(buffer instanceof Buffer)) {
        throw new Error('Tipo de retorno inválido - esperado Buffer');
      }

      logger.debug('[RobustMediaDownloader] Buffer baixado com sucesso', {
        size: buffer.length,
        useReupload
      });

      return buffer;

    } catch (error) {
      logger.error('[RobustMediaDownloader] Erro no downloadAsBuffer:', {
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        useReupload,
        stack: error instanceof Error ? error.stack : undefined
      });
      throw error;
    }
  }

  /**
   * 🌊 Baixa mídia como stream e converte para buffer
   */
  private static async downloadAsStream(
    message: proto.IWebMessageInfo,
    sock: WASocket,
    useReupload: boolean,
    logger: any
  ): Promise<Buffer> {
    try {
      const options: any = {};
      
      if (useReupload) {
        options.reuploadRequest = sock.updateMediaMessage;
        logger.debug('[RobustMediaDownloader] Usando reupload para stream');
      }

      logger.debug('[RobustMediaDownloader] Chamando downloadMediaMessage com stream');
      const stream = await downloadMediaMessage(
        message,
        'stream',
        {},
        options
      );

      if (!stream) {
        throw new Error('Stream vazio retornado pelo downloadMediaMessage');
      }

      // Converter stream para buffer
      const chunks: Buffer[] = [];
      let totalSize = 0;
      
      for await (const chunk of stream) {
        if (chunk && chunk.length > 0) {
          chunks.push(chunk);
          totalSize += chunk.length;
        }
      }

      if (chunks.length === 0) {
        throw new Error('Nenhum chunk válido recebido do stream');
      }

      const buffer = Buffer.concat(chunks);
      logger.debug('[RobustMediaDownloader] Stream convertido para buffer com sucesso', {
        chunks: chunks.length,
        totalSize,
        useReupload
      });

      return buffer;

    } catch (error) {
      logger.error('[RobustMediaDownloader] Erro no downloadAsStream:', {
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        useReupload,
        stack: error instanceof Error ? error.stack : undefined
      });
      throw error;
    }
  }

  /**
   * 🔍 Extrai mensagem de mídia da mensagem
   */
  private static extractMediaMessage(message: proto.IWebMessageInfo): any {
    // Verificar mensagem direta
    if (message.message?.imageMessage) {
      return message.message.imageMessage;
    }
    if (message.message?.videoMessage) {
      return message.message.videoMessage;
    }
    if (message.message?.audioMessage) {
      return message.message.audioMessage;
    }
    if (message.message?.documentMessage) {
      return message.message.documentMessage;
    }

    // Verificar mensagem respondida
    const quotedMessage = message.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (quotedMessage) {
      if (quotedMessage.imageMessage) return quotedMessage.imageMessage;
      if (quotedMessage.videoMessage) return quotedMessage.videoMessage;
      if (quotedMessage.audioMessage) return quotedMessage.audioMessage;
      if (quotedMessage.documentMessage) return quotedMessage.documentMessage;
    }

    return null;
  }

  /**
   * ✅ Valida se o buffer de mídia é válido
   */
  static validateMediaBuffer(buffer: Buffer): boolean {
    if (!buffer || buffer.length === 0) {
      return false;
    }

    // Verificar tamanho mínimo (pelo menos 50 bytes para imagens pequenas)
    if (buffer.length < 50) {
      return false;
    }

    // Verificar se não é apenas zeros
    const nonZeroBytes = buffer.filter(byte => byte !== 0).length;
    if (nonZeroBytes < 5) {
      return false;
    }

    // Verificar se não é apenas um padrão repetitivo
    const firstByte = buffer[0];
    const allSame = buffer.every(byte => byte === firstByte);
    if (allSame && buffer.length > 10) {
      return false;
    }

    return true;
  }

  /**
   * 🔧 Obtém informações de debug da mídia
   */
  static getMediaDebugInfo(message: proto.IWebMessageInfo): any {
    const mediaMessage = this.extractMediaMessage(message);
    
    if (!mediaMessage) {
      return { hasMedia: false };
    }

    return {
      hasMedia: true,
      hasMediaKey: !!mediaMessage.mediaKey,
      hasUrl: !!mediaMessage.url,
      mediaKeyLength: mediaMessage.mediaKey?.length || 0,
      urlLength: mediaMessage.url?.length || 0,
      mimetype: mediaMessage.mimetype || 'unknown',
      fileLength: mediaMessage.fileLength || 0
    };
  }
}
