/**
 * 🎯 MENTION HELPERS - WRAPPER PARA MentionUtils
 * 
 * Arquivo criado para compatibilidade com smoke-test-mentions.js
 * Redireciona chamadas para o MentionUtils existente
 */

import { WASocket } from '@whiskeysockets/baileys';
import { MentionUtils } from './MentionUtils';

/**
 * 🎯 INTERFACE DO MENTION HELPERS
 */
export interface MentionHelpers {
  /**
   * Enviar mensagem com menção simplificada
   */
  sendMentionMessage(
    sock: WASocket,
    groupJid: string,
    message: string,
    targetJid: string,
    targetName?: string
  ): Promise<void>;
  
  /**
   * Enviar mensagem com múltiplas menções
   */
  sendMultipleMentions(
    sock: WASocket,
    groupJid: string,
    message: string,
    targetJids: string[]
  ): Promise<void>;
  
  /**
   * Formatar JID para menção
   */
  formatJidForMention(jid: string): string;
  
  /**
   * Extrair número de JID
   */
  extractNumberFromJid(jid: string): string;
}

/**
 * 🏭 CRIAR INSTÂNCIA DO MENTION HELPERS
 * 
 * @param sock - Socket do WhatsApp
 * @returns Instância do MentionHelpers
 */
export function createMentionHelpers(sock: WASocket): MentionHelpers {
  return {
    /**
     * 📤 Enviar mensagem com menção simplificada
     */
    async sendMentionMessage(
      sock: WASocket,
      groupJid: string,
      message: string,
      targetJid: string,
      targetName?: string
    ): Promise<void> {
      await MentionUtils.sendMentionMessage(sock, groupJid, message, targetJid, targetName);
    },
    
    /**
     * 📤 Enviar mensagem com múltiplas menções
     */
    async sendMultipleMentions(
      sock: WASocket,
      groupJid: string,
      message: string,
      targetJids: string[]
    ): Promise<void> {
      await MentionUtils.sendMultipleMentionMessage(sock, groupJid, message, targetJids);
    },
    
    /**
     * 🔧 Formatar JID para menção
     */
    formatJidForMention(jid: string): string {
      // Normalizar JID para formato de menção
      if (jid.includes('@lid')) {
        return jid;
      } else if (!jid.includes('@')) {
        return `${jid}@s.whatsapp.net`;
      } else if (!jid.includes('@s.whatsapp.net')) {
        const numero = jid.split('@')[0];
        return `${numero}@s.whatsapp.net`;
      }
      return jid;
    },
    
    /**
     * 🔧 Extrair número de JID
     */
    extractNumberFromJid(jid: string): string {
      return jid.split('@')[0];
    }
  };
}

/**
 * 🏭 EXPORTAÇÃO PADRÃO
 */
export { MentionUtils };

