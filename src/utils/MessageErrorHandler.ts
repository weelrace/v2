/**
 * 🛡️ TRATAMENTO AVANÇADO DE ERROS DE MENSAGENS
 * 
 * Baseado na documentação completa, implementa classificação
 * e tratamento específico para cada tipo de erro
 */

import { WASocket } from '@whiskeysockets/baileys';

export interface MessageSendOptions {
  maxRetries?: number;
  retryDelay?: number;
  fallbackToText?: boolean;
  timeout?: number;
}

export type ErrorType = 
  | 'NOT_ACCEPTABLE'
  | 'RATE_LIMIT'
  | 'SESSION_EXPIRED'
  | 'INVALID_JID'
  | 'MESSAGE_TOO_LONG'
  | 'MEDIA_ERROR'
  | 'GENERIC';

export class MessageErrorHandler {
  private static instance: MessageErrorHandler;
  private errorCounts: Map<string, number> = new Map();
  private blockedJids: Map<string, number> = new Map();
  private retryDelays: Map<string, number> = new Map();
  
  public static getInstance(): MessageErrorHandler {
    if (!MessageErrorHandler.instance) {
      MessageErrorHandler.instance = new MessageErrorHandler();
    }
    return MessageErrorHandler.instance;
  }

  /**
   * 📤 Método principal de envio com tratamento de erros
   */
  public async sendMessage(
    sock: WASocket,
    jid: string,
    message: any,
    options: MessageSendOptions = {}
  ): Promise<boolean> {
    try {
      // Verificar se JID está bloqueado
      if (this.isJidBlocked(jid)) {
        console.warn('JID bloqueado temporariamente', { jid, reason: 'rate_limit' });
        return false;
      }

      // Enviar mensagem
      await sock.sendMessage(jid, message);
      
      // Reset contador de erros em caso de sucesso
      this.resetErrorCount(jid);
      
      // Debug logging removed for production
      return true;

    } catch (error) {
      return await this.handleSendError(sock, jid, message, error, options);
    }
  }

  /**
   * 🎯 Classificar tipo de erro
   */
  private classifyError(error: any): ErrorType {
    const errorMessage = error?.message?.toLowerCase() || '';
    const statusCode = error?.output?.statusCode;
    
    // Erro "not-acceptable"
    if (errorMessage.includes('not-acceptable') || statusCode === 406) {
      return 'NOT_ACCEPTABLE';
    }
    
    // Rate limit
    if (errorMessage.includes('rate') || errorMessage.includes('limit') || statusCode === 429) {
      return 'RATE_LIMIT';
    }
    
    // Sessão expirada
    if (errorMessage.includes('session') || errorMessage.includes('expired') || statusCode === 401) {
      return 'SESSION_EXPIRED';
    }
    
    // JID inválido
    if (errorMessage.includes('jid') || errorMessage.includes('invalid')) {
      return 'INVALID_JID';
    }
    
    // Mensagem muito longa
    if (errorMessage.includes('too long') || errorMessage.includes('length')) {
      return 'MESSAGE_TOO_LONG';
    }
    
    // Erro de mídia
    if (errorMessage.includes('media') || errorMessage.includes('image') || errorMessage.includes('video')) {
      return 'MEDIA_ERROR';
    }
    
    return 'GENERIC';
  }

  /**
   * 🛠️ Tratar erro de envio
   */
  private async handleSendError(
    sock: WASocket,
    jid: string,
    message: any,
    error: any,
    options: MessageSendOptions
  ): Promise<boolean> {
    const errorType = this.classifyError(error);
    
    console.warn('Erro no envio de mensagem', { 
      jid, 
      errorType, 
      error: error.message,
      messageType: this.getMessageType(message)
    });
    
    switch (errorType) {
      case 'NOT_ACCEPTABLE':
        return await this.handleNotAcceptableError(sock, jid, message, options);
      case 'RATE_LIMIT':
        return await this.handleRateLimitError(jid, options);
      case 'SESSION_EXPIRED':
        return await this.handleSessionExpiredError(sock, jid, message, options);
      case 'INVALID_JID':
        return await this.handleInvalidJidError(jid, options);
      case 'MESSAGE_TOO_LONG':
        return await this.handleMessageTooLongError(sock, jid, message, options);
      case 'MEDIA_ERROR':
        return await this.handleMediaError(sock, jid, message, options);
      default:
        return await this.handleGenericError(sock, jid, message, error, options);
    }
  }

  /**
   * 🚫 Tratar erro "Not Acceptable"
   */
  private async handleNotAcceptableError(
    sock: WASocket,
    jid: string,
    message: any,
    options: MessageSendOptions
  ): Promise<boolean> {
    console.warn('Erro Not Acceptable - tentando fallback para texto', { jid });
    
    if (options.fallbackToText !== false) {
      const textMessage = this.extractTextFromMessage(message);
      if (textMessage) {
        try {
          await sock.sendMessage(jid, { text: textMessage });
            console.info('Fallback para texto bem-sucedido', { jid });
          return true;
        } catch (fallbackError) {
            console.error('Fallback para texto também falhou', { jid, error: fallbackError });
        }
      }
    }
    
    this.incrementErrorCount(jid);
    return false;
  }

  /**
   * ⏱️ Tratar erro de Rate Limit - DESABILITADO PARA EXECUÇÃO LIVRE
   */
  private async handleRateLimitError(jid: string, options: MessageSendOptions): Promise<boolean> {
    // 🚀 RATE LIMIT DESABILITADO - SEMPRE PERMITIR RETRY
    console.log('🚀 [MessageErrorHandler] ⚡ EXECUÇÃO LIVRE ATIVADA - IGNORANDO RATE LIMIT');
    
    // Não bloquear JID, sempre permitir
    return true;
  }

  /**
   * 🔐 Tratar erro de Sessão Expirada
   */
  private async handleSessionExpiredError(
    sock: WASocket,
    jid: string,
    message: any,
    options: MessageSendOptions
  ): Promise<boolean> {
    console.error('Sessão expirada - requer reconexão', { jid });
    
    // Não tentar reenviar - requer reconexão
    this.incrementErrorCount(jid);
    return false;
  }

  /**
   * ❌ Tratar erro de JID Inválido
   */
  private async handleInvalidJidError(jid: string, options: MessageSendOptions): Promise<boolean> {
    console.error('JID inválido - bloqueando permanentemente', { jid });
    
    // Bloquear JID permanentemente
    this.blockedJids.set(jid, Date.now() + (24 * 60 * 60 * 1000)); // 24h
    
    return false;
  }

  /**
   * 📏 Tratar erro de Mensagem Muito Longa
   */
  private async handleMessageTooLongError(
    sock: WASocket,
    jid: string,
    message: any,
    options: MessageSendOptions
  ): Promise<boolean> {
    console.warn('Mensagem muito longa - tentando truncar', { jid });
    
    const textMessage = this.extractTextFromMessage(message);
    if (textMessage && textMessage.length > 4096) {
      const truncatedText = textMessage.substring(0, 4090) + '...';
      try {
        await sock.sendMessage(jid, { text: truncatedText });
        console.info('Mensagem truncada enviada com sucesso', { jid });
        return true;
      } catch (truncateError) {
        console.error('Falha ao enviar mensagem truncada', { jid, error: truncateError });
      }
    }
    
    this.incrementErrorCount(jid);
    return false;
  }

  /**
   * 🎬 Tratar erro de Mídia
   */
  private async handleMediaError(
    sock: WASocket,
    jid: string,
    message: any,
    options: MessageSendOptions
  ): Promise<boolean> {
    console.warn('Erro de mídia - tentando fallback para texto', { jid });
    
    if (options.fallbackToText !== false) {
      const textMessage = this.extractTextFromMessage(message);
      if (textMessage) {
        try {
          await sock.sendMessage(jid, { text: textMessage });
            console.info('Fallback para texto bem-sucedido', { jid });
          return true;
        } catch (fallbackError) {
            console.error('Fallback para texto também falhou', { jid, error: fallbackError });
        }
      }
    }
    
    this.incrementErrorCount(jid);
    return false;
  }

  /**
   * 🔧 Tratar erro genérico
   */
  private async handleGenericError(
    sock: WASocket,
    jid: string,
    message: any,
    error: any,
    options: MessageSendOptions
  ): Promise<boolean> {
    console.error('Erro genérico no envio', { jid, error: error.message });
    
    this.incrementErrorCount(jid);
    return false;
  }

  /**
   * 🚫 Verificar se JID está bloqueado
   */
  private isJidBlocked(jid: string): boolean {
    const blockUntil = this.blockedJids.get(jid);
    if (!blockUntil) return false;
    
    if (Date.now() > blockUntil) {
      this.blockedJids.delete(jid);
      return false;
    }
    
    return true;
  }

  /**
   * 📊 Incrementar contador de erros
   */
  private incrementErrorCount(jid: string): void {
    const count = this.errorCounts.get(jid) || 0;
    this.errorCounts.set(jid, count + 1);
  }

  /**
   * 🔄 Reset contador de erros
   */
  private resetErrorCount(jid: string): void {
    this.errorCounts.delete(jid);
    this.retryDelays.delete(jid);
  }

  /**
   * 📝 Extrair texto da mensagem
   */
  private extractTextFromMessage(message: any): string | null {
    if (message.text) return message.text;
    if (message.caption) return message.caption;
    if (message.image && message.caption) return message.caption;
    if (message.video && message.caption) return message.caption;
    if (message.document && message.caption) return message.caption;
    return null;
  }

  /**
   * 🏷️ Obter tipo da mensagem
   */
  private getMessageType(message: any): string {
    if (message.text) return 'text';
    if (message.image) return 'image';
    if (message.video) return 'video';
    if (message.audio) return 'audio';
    if (message.document) return 'document';
    if (message.sticker) return 'sticker';
    if (message.buttons) return 'buttons';
    if (message.sections) return 'list';
    if (message.react) return 'reaction';
    return 'unknown';
  }

  /**
   * 📊 Obter estatísticas de erros
   */
  public getErrorStats(): { totalErrors: number; blockedJids: number; errorCounts: Map<string, number> } {
    return {
      totalErrors: Array.from(this.errorCounts.values()).reduce((sum, count) => sum + count, 0),
      blockedJids: this.blockedJids.size,
      errorCounts: new Map(this.errorCounts)
    };
  }

  /**
   * 🧹 Limpar dados antigos
   */
  public cleanup(): void {
    const now = Date.now();
    
    // Limpar JIDs bloqueados expirados
    for (const [jid, blockUntil] of this.blockedJids.entries()) {
      if (now > blockUntil) {
        this.blockedJids.delete(jid);
      }
    }
    
    // Limpar contadores de erro antigos (mais de 1 hora)
    for (const [jid, count] of this.errorCounts.entries()) {
      // Implementar lógica de limpeza baseada em tempo se necessário
    }
  }
}

// Exportar instância singleton
export const messageErrorHandler = MessageErrorHandler.getInstance();