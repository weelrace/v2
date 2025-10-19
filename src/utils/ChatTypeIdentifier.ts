/**
 * 🔍 CHAT TYPE IDENTIFIER
 * 
 * Utilitário para identificar tipos de chat baseado no documento fornecido.
 * Implementa a lógica de identificação descrita no GUIA_IDENTIFICACAO_GRUPOS_CANAIS_PRIVADO.md
 */

export type ChatType = 'private' | 'group' | 'broadcast' | 'unknown';

export interface ChatInfo {
  type: ChatType;
  isGroup: boolean;
  isPrivate: boolean;
  isBroadcast: boolean;
  isUnknown: boolean;
  remoteJid: string;
}

export class ChatTypeIdentifier {
  /**
   * 🔍 Identifica o tipo de chat baseado no remoteJid
   * 
   * Baseado no documento GUIA_IDENTIFICACAO_GRUPOS_CANAIS_PRIVADO.md:
   * - @g.us = Grupo
   * - @s.whatsapp.net = Privado
   * - @lid = Privado (novo formato WhatsApp)
   * - status@broadcast = Broadcast
   */
  static identifyChatType(remoteJid: string): ChatType {
    if (!remoteJid) return 'unknown';
    
    if (remoteJid === 'status@broadcast') {
      return 'broadcast';
    } else if (remoteJid.includes('@g.us')) {
      return 'group';
    } else if (remoteJid.includes('@s.whatsapp.net') || remoteJid.includes('@lid')) {
      return 'private';
    }
    
    return 'unknown';
  }

  /**
   * 📊 Obtém informações completas do chat
   */
  static getChatInfo(remoteJid: string): ChatInfo {
    const type = this.identifyChatType(remoteJid);
    
    return {
      type,
      isGroup: type === 'group',
      isPrivate: type === 'private',
      isBroadcast: type === 'broadcast',
      isUnknown: type === 'unknown',
      remoteJid
    };
  }

  /**
   * ✅ Valida se o remoteJid é válido para processamento
   */
  static isValidForProcessing(remoteJid: string): boolean {
    const type = this.identifyChatType(remoteJid);
    return type === 'group' || type === 'private';
  }

  /**
   * 🚫 Verifica se deve ser ignorado
   */
  static shouldIgnore(remoteJid: string): boolean {
    const type = this.identifyChatType(remoteJid);
    return type === 'broadcast' || type === 'unknown';
  }

  /**
   * 📝 Obtém emoji para o tipo de chat
   */
  static getChatEmoji(remoteJid: string): string {
    const type = this.identifyChatType(remoteJid);
    
    const emojis = {
      'private': '👤',
      'group': '👥',
      'broadcast': '📡',
      'unknown': '❓'
    };
    
    return emojis[type];
  }

  /**
   * 📝 Obtém nome legível do tipo de chat
   */
  static getChatTypeName(remoteJid: string): string {
    const type = this.identifyChatType(remoteJid);
    
    const names = {
      'private': 'Privado',
      'group': 'Grupo',
      'broadcast': 'Broadcast',
      'unknown': 'Desconhecido'
    };
    
    return names[type];
  }

  /**
   * 🔍 Verifica se é mensagem de grupo
   */
  static isGroupMessage(remoteJid: string): boolean {
    return this.identifyChatType(remoteJid) === 'group';
  }

  /**
   * 🔍 Verifica se é mensagem privada
   */
  static isPrivateMessage(remoteJid: string): boolean {
    return this.identifyChatType(remoteJid) === 'private';
  }

  /**
   * 🔍 Verifica se é broadcast
   */
  static isBroadcastMessage(remoteJid: string): boolean {
    return this.identifyChatType(remoteJid) === 'broadcast';
  }

  /**
   * 📊 Gera log formatado para o tipo de chat
   */
  static formatLogMessage(remoteJid: string, action: string, details?: string): string {
    const emoji = this.getChatEmoji(remoteJid);
    const typeName = this.getChatTypeName(remoteJid);
    const baseMessage = `${emoji} [${typeName}] ${action}`;
    
    return details ? `${baseMessage} - ${details}` : baseMessage;
  }

  /**
   * 📋 Exemplos de uso (para documentação)
   */
  static getExamples(): Record<string, string> {
    return {
      'private': '5521999999999@s.whatsapp.net',
      'group': '120363123456789012@g.us',
      'broadcast': 'status@broadcast',
      'unknown': 'invalid-id'
    };
  }
}

// Exportar funções utilitárias para compatibilidade
export const identifyChatType = ChatTypeIdentifier.identifyChatType;
export const getChatInfo = ChatTypeIdentifier.getChatInfo;
export const isGroupMessage = ChatTypeIdentifier.isGroupMessage;
export const isPrivateMessage = ChatTypeIdentifier.isPrivateMessage;
export const isBroadcastMessage = ChatTypeIdentifier.isBroadcastMessage;
