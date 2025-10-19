import { WASocket } from '@whiskeysockets/baileys';

/**
 * 🎯 UTILITÁRIO PARA MENSAGENS QUOTED - BAILEYS V7
 * 
 * Implementa as boas práticas do Baileys v7 para mensagens quoted,
 * menções e respostas automáticas mantendo contexto da conversa.
 * 
 * @author Wellington
 * @version 1.0.0
 */
export class QuotedMessageUtils {
  
  /**
   * 📤 Enviar mensagem quoted com menções (BAILEYS V7)
   * 
   * @param sock - Socket do WhatsApp
   * @param chatJid - JID do chat/grupo
   * @param message - Mensagem a ser enviada
   * @param originalMessage - Mensagem original para quoted
   * @param mentions - Array de JIDs para menções
   * @param pushName - Nome do usuário (opcional)
   */
  static async sendQuotedMessage(
    sock: WASocket,
    chatJid: string,
    message: string,
    originalMessage: any,
    mentions: string[] = [],
    pushName?: string
  ): Promise<void> {
    try {
      console.log('📨 [QuotedMessageUtils] Enviando mensagem quoted...');
      
      // 🎯 BAILEYS V7: Construir opções da mensagem com contextInfo
      const messageOptions: any = {
        text: message,
        contextInfo: {
          quotedMessage: originalMessage.message, // Conteúdo da mensagem original
          mentionedJid: mentions // Array de JIDs mencionados
        }
      };

      // Adicionar menções se fornecidas
      if (mentions && mentions.length > 0) {
        messageOptions.mentions = mentions;
        console.log(`📨 [QuotedMessageUtils] Com ${mentions.length} menções`);
      }

      // Enviar mensagem
      await sock.sendMessage(chatJid, messageOptions);
      console.log('✅ [QuotedMessageUtils] Mensagem quoted enviada com sucesso!');
      
    } catch (error) {
      console.error('❌ [QuotedMessageUtils] Erro ao enviar mensagem quoted:', error);
      
      // Fallback: enviar sem quoted
      try {
        await sock.sendMessage(chatJid, { 
          text: message,
          mentions: mentions 
        });
        console.log('⚠️ [QuotedMessageUtils] Mensagem enviada sem quoted (fallback)');
      } catch (fallbackError) {
        console.error('❌ [QuotedMessageUtils] Erro no fallback:', fallbackError);
        throw fallbackError;
      }
    }
  }

  /**
   * 🎯 Enviar mensagem quoted mencionando o remetente original
   * 
   * @param sock - Socket do WhatsApp
   * @param chatJid - JID do chat/grupo
   * @param message - Mensagem a ser enviada
   * @param originalMessage - Mensagem original para quoted
   * @param pushName - Nome do usuário (opcional)
   */
  static async sendQuotedMessageWithSenderMention(
    sock: WASocket,
    chatJid: string,
    message: string,
    originalMessage: any,
    pushName?: string
  ): Promise<void> {
    try {
      console.log('📨 [QuotedMessageUtils] Enviando mensagem quoted com menção do remetente...');
      
      // 🎯 BAILEYS V7: Usar participant || participantAlt para identificar remetente
      const senderJid = originalMessage?.key?.participant || originalMessage?.key?.participantAlt;
      
      if (!senderJid) {
        console.warn('⚠️ [QuotedMessageUtils] Não foi possível identificar o remetente, enviando sem menção');
        await this.sendQuotedMessage(sock, chatJid, message, originalMessage);
        return;
      }

      // Normalizar JID para @s.whatsapp.net
      const normalizedJid = this.normalizeJid(senderJid);
      
      // Usar pushName se disponível, senão usar número
      const displayName = pushName || normalizedJid.split('@')[0];
      
      // Construir mensagem com menção
      const messageWithMention = `${displayName}, ${message}`;
      
      await this.sendQuotedMessage(sock, chatJid, messageWithMention, originalMessage, [normalizedJid]);
      
    } catch (error) {
      console.error('❌ [QuotedMessageUtils] Erro ao enviar mensagem quoted com menção:', error);
      throw error;
    }
  }

  /**
   * 🔄 Processar comando com resposta quoted
   * 
   * @param sock - Socket do WhatsApp
   * @param chatJid - JID do chat/grupo
   * @param originalMessage - Mensagem original
   * @param commandName - Nome do comando
   * @param response - Resposta do comando
   * @param pushName - Nome do usuário
   */
  static async processCommandWithQuotedResponse(
    sock: WASocket,
    chatJid: string,
    originalMessage: any,
    commandName: string,
    response: string,
    pushName?: string
  ): Promise<void> {
    try {
      console.log(`📨 [QuotedMessageUtils] Processando comando ${commandName} com resposta quoted...`);
      
      // Construir mensagem de resposta
      const responseMessage = pushName 
        ? `${pushName}, ${response}`
        : response;
      
      // Identificar remetente para menção
      const senderJid = originalMessage?.key?.participant || originalMessage?.key?.participantAlt;
      
      if (senderJid) {
        await this.sendQuotedMessage(sock, chatJid, responseMessage, originalMessage, [senderJid]);
      } else {
        await this.sendQuotedMessage(sock, chatJid, responseMessage, originalMessage);
      }
      
    } catch (error) {
      console.error('❌ [QuotedMessageUtils] Erro ao processar comando com resposta quoted:', error);
      throw error;
    }
  }

  /**
   * 🎯 Enviar mensagem com múltiplas menções quoted
   * 
   * @param sock - Socket do WhatsApp
   * @param chatJid - JID do chat/grupo
   * @param message - Mensagem a ser enviada
   * @param originalMessage - Mensagem original para quoted
   * @param mentions - Array de JIDs para menções
   */
  static async sendQuotedMessageWithMultipleMentions(
    sock: WASocket,
    chatJid: string,
    message: string,
    originalMessage: any,
    mentions: string[]
  ): Promise<void> {
    try {
      console.log(`📨 [QuotedMessageUtils] Enviando mensagem quoted com ${mentions.length} menções...`);
      
      // Remover duplicatas das menções
      const uniqueMentions = [...new Set(mentions)].filter(mention => mention);
      
      await this.sendQuotedMessage(sock, chatJid, message, originalMessage, uniqueMentions);
      
    } catch (error) {
      console.error('❌ [QuotedMessageUtils] Erro ao enviar mensagem quoted com múltiplas menções:', error);
      throw error;
    }
  }

  /**
   * 🔍 Extrair menções da mensagem original (BAILEYS V7)
   * 
   * @param message - Mensagem original
   * @returns Array de JIDs mencionados
   */
  static extractMentionsFromMessage(message: any): string[] {
    try {
      const mentions: string[] = [];
      
      // 🎯 BAILEYS V7: Verificar menções em extendedTextMessage
      if (message?.message?.extendedTextMessage?.contextInfo?.mentionedJid) {
        mentions.push(...message.message.extendedTextMessage.contextInfo.mentionedJid);
      }
      
      // Verificar em outros tipos de mensagem
      if (message?.message?.conversation && message.message.conversation.includes('@')) {
        const mentionMatches = message.message.conversation.match(/@\d+/g);
        if (mentionMatches) {
          const fullJids = mentionMatches.map(mention => 
            mention.replace('@', '') + '@s.whatsapp.net'
          );
          mentions.push(...fullJids);
        }
      }
      
      // Remover duplicatas
      return [...new Set(mentions)].filter(mention => mention);
      
    } catch (error) {
      console.error('❌ [QuotedMessageUtils] Erro ao extrair menções:', error);
      return [];
    }
  }

  /**
   * 🎯 Identificar remetente da mensagem (BAILEYS V7)
   * 
   * @param message - Mensagem original
   * @returns JID do remetente
   */
  static identifySender(message: any): string | null {
    try {
      // 🎯 BAILEYS V7: Usar participant || participantAlt
      const participant = message?.key?.participant || message?.key?.participantAlt;
      
      if (participant) {
        return participant;
      }
      
      // Fallback: usar remoteJid para mensagens privadas
      const remoteJid = message?.key?.remoteJid || message?.key?.remoteJidAlt;
      if (remoteJid && remoteJid.endsWith('@s.whatsapp.net')) {
        return remoteJid;
      }
      
      return null;
      
    } catch (error) {
      console.error('❌ [QuotedMessageUtils] Erro ao identificar remetente:', error);
      return null;
    }
  }

  /**
   * 🔍 Identificar chat/grupo da mensagem (BAILEYS V7)
   * 
   * @param message - Mensagem original
   * @returns JID do chat/grupo
   */
  static identifyChat(message: any): string | null {
    try {
      // 🎯 BAILEYS V7: Usar remoteJid || remoteJidAlt
      const remoteJid = message?.key?.remoteJid || message?.key?.remoteJidAlt;
      
      if (remoteJid) {
        return remoteJid;
      }
      
      return null;
      
    } catch (error) {
      console.error('❌ [QuotedMessageUtils] Erro ao identificar chat:', error);
      return null;
    }
  }

  /**
   * 🎯 Normalizar JID para @s.whatsapp.net
   * 
   * @param jid - JID a ser normalizado
   * @returns JID normalizado no formato correto
   */
  private static normalizeJid(jid: string): string {
    // Se já tem @s.whatsapp.net, retornar como está
    if (jid.includes('@s.whatsapp.net')) {
      return jid;
    }
    
    // Se é apenas número, adicionar @s.whatsapp.net
    if (/^\d+$/.test(jid)) {
      return `${jid}@s.whatsapp.net`;
    }
    
    // Se tem @ mas não é @s.whatsapp.net, substituir
    if (jid.includes('@')) {
      const numero = jid.split('@')[0];
      return `${numero}@s.whatsapp.net`;
    }
    
    // Retornar como está se não conseguir determinar
    return jid;
  }
}
