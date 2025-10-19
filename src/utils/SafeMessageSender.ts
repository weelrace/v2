/**
 * 🛡️ SISTEMA DE ENVIO SEGURO DE MENSAGENS
 * 
 * Baseado na documentação completa, implementa múltiplas estratégias
 * de fallback para garantir entrega de mensagens
 */

import { WASocket } from '@whiskeysockets/baileys';

export interface SafeSendOptions {
  cooldownMs?: number;
  maxAttempts?: number;
  fallbackStrategies?: FallbackStrategy[];
  timeout?: number;
}

export interface FallbackStrategy {
  name: string;
  execute: (sock: WASocket, jid: string, message: any) => Promise<boolean>;
}

export class SafeMessageSender {
  private static instance: SafeMessageSender;
  private sendAttempts: Map<string, { count: number; lastAttempt: number }> = new Map();
  private cooldowns: Map<string, number> = new Map();
  
  public static getInstance(): SafeMessageSender {
    if (!SafeMessageSender.instance) {
      SafeMessageSender.instance = new SafeMessageSender();
    }
    return SafeMessageSender.instance;
  }

  /**
   * 📤 Método principal de envio seguro
   */
  public async sendMessage(
    sock: WASocket,
    jid: string,
    message: any,
    options: SafeSendOptions = {}
  ): Promise<boolean> {
    try {
      // Verificar cooldown
        if (!this.checkCooldown(jid, options.cooldownMs || 1000)) {
          console.warn('Mensagem bloqueada por cooldown', { jid });
          return false;
        }

        // Verificar limite de envios
        if (!this.checkSendLimit(jid, options.maxAttempts || 5)) {
          console.warn('Limite de envios excedido', { jid });
          return false;
        }

      // Registrar tentativa
      this.recordSendAttempt(jid);

      // Configurar estratégias de fallback
      const fallbackStrategies = options.fallbackStrategies || this.getDefaultFallbackStrategies();

      // Tentar envio com fallbacks
      for (const strategy of fallbackStrategies) {
        try {
          const result = await this.executeStrategy(sock, jid, message, strategy);
          if (result) {
            this.recordSuccessfulSend(jid);
            return true;
          }
        } catch (error) {
          console.warn(`Estratégia ${strategy.name} falhou`, { error, jid });
          continue;
        }
      }

      // Se todas as estratégias falharam
      this.recordFailedSend(jid);
      return false;

    } catch (error) {
      console.error('Erro crítico no envio de mensagem', { error, jid });
      return false;
    }
  }

  /**
   * 📝 Envio de texto simples
   */
  public async sendText(
    sock: WASocket,
    jid: string,
    text: string,
    options: SafeSendOptions = {}
  ): Promise<boolean> {
    const message = { text };
    return await this.sendMessage(sock, jid, message, options);
  }

  /**
   * 🖼️ Envio de imagem com legenda
   */
  public async sendImage(
    sock: WASocket,
    jid: string,
    imageBuffer: Buffer,
    caption: string = '',
    options: SafeSendOptions = {}
  ): Promise<boolean> {
    const message = {
      image: imageBuffer,
      caption: caption
    };
    return await this.sendMessage(sock, jid, message, options);
  }

  /**
   * 🎥 Envio de vídeo com legenda
   */
  public async sendVideo(
    sock: WASocket,
    jid: string,
    videoBuffer: Buffer,
    caption: string = '',
    options: SafeSendOptions = {}
  ): Promise<boolean> {
    const message = {
      video: videoBuffer,
      caption: caption
    };
    return await this.sendMessage(sock, jid, message, options);
  }

  /**
   * 🎭 Envio de sticker
   */
  public async sendSticker(
    sock: WASocket,
    jid: string,
    stickerBuffer: Buffer,
    options: SafeSendOptions = {}
  ): Promise<boolean> {
    const message = { sticker: stickerBuffer };
    return await this.sendMessage(sock, jid, message, options);
  }

  /**
   * 🔘 Envio de botões interativos
   */
  public async sendButtons(
    sock: WASocket,
    jid: string,
    text: string,
    buttons: Array<{ buttonId: string; buttonText: string; type: number }>,
    options: SafeSendOptions = {}
  ): Promise<boolean> {
    const message = {
      text: text,
      buttons: buttons,
      headerType: 1
    };
    return await this.sendMessage(sock, jid, message, options);
  }

  /**
   * 📋 Envio de lista
   */
  public async sendList(
    sock: WASocket,
    jid: string,
    text: string,
    buttonText: string,
    sections: any[],
    options: SafeSendOptions = {}
  ): Promise<boolean> {
    const message = {
      text: text,
      footer: buttonText,
      title: text,
      buttonText: buttonText,
      sections: sections
    };
    return await this.sendMessage(sock, jid, message, options);
  }

  /**
   * 😊 Envio de reação
   */
  public async reactToMessage(
    sock: WASocket,
    jid: string,
    messageKey: any,
    emoji: string,
    options: SafeSendOptions = {}
  ): Promise<boolean> {
    const message = {
      react: {
        text: emoji,
        key: messageKey
      }
    };
    return await this.sendMessage(sock, jid, message, options);
  }

  /**
   * 🔄 Estratégias de fallback padrão
   */
  private getDefaultFallbackStrategies(): FallbackStrategy[] {
    return [
      {
        name: 'standard',
        execute: async (sock, jid, message) => {
          await sock.sendMessage(jid, message);
          return true;
        }
      },
      {
        name: 'text_fallback',
        execute: async (sock, jid, message) => {
          // Converter mídia para texto
          const textMessage = this.convertToText(message);
          await sock.sendMessage(jid, { text: textMessage });
          return true;
        }
      },
      {
        name: 'simplified_text',
        execute: async (sock, jid, message) => {
          // Simplificar mensagem
          const simplifiedMessage = this.simplifyMessage(message);
          await sock.sendMessage(jid, simplifiedMessage);
          return true;
        }
      },
      {
        name: 'basic_text',
        execute: async (sock, jid, message) => {
          // Apenas texto básico
          const basicText = this.extractBasicText(message);
          await sock.sendMessage(jid, { text: basicText });
          return true;
        }
      }
    ];
  }

  /**
   * ⏱️ Verificar cooldown
   */
  private checkCooldown(jid: string, cooldownMs: number): boolean {
    const lastSend = this.cooldowns.get(jid);
    if (!lastSend) return true;
    
    const now = Date.now();
    return (now - lastSend) >= cooldownMs;
  }

  /**
   * 📊 Verificar limite de envios
   */
  private checkSendLimit(jid: string, maxAttempts: number): boolean {
    const attempts = this.sendAttempts.get(jid);
    if (!attempts) return true;
    
    return attempts.count < maxAttempts;
  }

  /**
   * 📝 Registrar tentativa de envio
   */
  private recordSendAttempt(jid: string): void {
    const attempts = this.sendAttempts.get(jid) || { count: 0, lastAttempt: 0 };
    attempts.count++;
    attempts.lastAttempt = Date.now();
    this.sendAttempts.set(jid, attempts);
  }

  /**
   * ✅ Registrar envio bem-sucedido
   */
  private recordSuccessfulSend(jid: string): void {
    this.cooldowns.set(jid, Date.now());
    this.sendAttempts.delete(jid);
  }

  /**
   * ❌ Registrar falha no envio
   */
  private recordFailedSend(jid: string): void {
    // Manter tentativas para controle de limite
    console.warn('Falha no envio de mensagem', { jid });
  }

  /**
   * 🎯 Executar estratégia
   */
  private async executeStrategy(
    sock: WASocket,
    jid: string,
    message: any,
    strategy: FallbackStrategy
  ): Promise<boolean> {
    try {
      return await strategy.execute(sock, jid, message);
    } catch (error) {
      console.warn(`Estratégia ${strategy.name} falhou`, { error, jid });
      return false;
    }
  }

  /**
   * 📝 Converter mensagem para texto
   */
  private convertToText(message: any): string {
    if (message.text) return message.text;
    if (message.caption) return message.caption;
    if (message.image) return '[Imagem]';
    if (message.video) return '[Vídeo]';
    if (message.audio) return '[Áudio]';
    if (message.document) return '[Documento]';
    if (message.sticker) return '[Sticker]';
    return '[Mensagem]';
  }

  /**
   * 🔧 Simplificar mensagem
   */
  private simplifyMessage(message: any): any {
    // Remover elementos complexos
    const simplified = { ...message };
    delete simplified.buttons;
    delete simplified.sections;
    delete simplified.listMessage;
    delete simplified.templateMessage;
    return simplified;
  }

  /**
   * 📄 Extrair texto básico
   */
  private extractBasicText(message: any): string {
    return this.convertToText(message);
  }
}

// Exportar instância singleton
export const safeMessageSender = SafeMessageSender.getInstance();