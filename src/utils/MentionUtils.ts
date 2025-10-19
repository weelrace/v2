import { WASocket } from '@whiskeysockets/baileys';

/**
 * 🎯 UTILITÁRIO DE MENÇÕES UNIFICADO - BAILEYS V7
 * 
 * Função simplificada para enviar mensagens com menções usando o padrão
 * baseado no sistema de boas-vindas e compatível com Baileys v7.
 * 
 * @author Wellington
 * @version 2.0.0
 */
export class MentionUtils {
  
  /**
   * 📤 Enviar mensagem com menção simplificada (BAILEYS V7)
   * 
   * @param sock - Socket do WhatsApp
   * @param groupJid - JID do grupo
   * @param message - Mensagem a ser enviada
   * @param targetJid - JID do usuário a ser mencionado
   * @param targetName - Nome do usuário (opcional)
   */
  static async sendMentionMessage(
    sock: WASocket,
    groupJid: string,
    message: string,
    targetJid: string,
    targetName?: string
  ): Promise<void> {
    try {
      console.log('📨 [MentionUtils] Enviando mensagem com menção...');
      
      // 🎯 BAILEYS V7: Normalizar JID para @s.whatsapp.net
      const normalizedJid = this.normalizeJid(targetJid);
      
      // Extrair número para menção
      const numero = normalizedJid.split('@')[0];
      
      // Obter nome do participante
      let nome = targetName || numero;
      if (!targetName) {
        try {
          const groupMeta = await sock.groupMetadata(groupJid);
          const participant = groupMeta.participants.find((p: any) => p.id === normalizedJid);
          if (participant?.name) {
            nome = participant.name;
          }
        } catch (error) {
          console.log('⚠️ [MentionUtils] Não foi possível obter nome do usuário, usando número');
        }
      }
      
      // ✅ CORREÇÃO: Formatar mensagem com @número para exibir nome
      const processedMessage = message.replace(/@usr/g, `@${numero}`);
      
      // 🎯 BAILEYS V7: Enviar mensagem com menções usando padrão correto
      await sock.sendMessage(groupJid, {
        text: processedMessage,
        mentions: [normalizedJid] // Array de JIDs para notificar
      });
      
      console.log(`✅ [MentionUtils] Mensagem enviada com menção para ${normalizedJid}`);
      
    } catch (error) {
      console.error('❌ [MentionUtils] Erro ao enviar mensagem com menção:', error);
      
      // Fallback: enviar sem menção
      try {
        await sock.sendMessage(groupJid, { text: message });
        console.log('⚠️ [MentionUtils] Mensagem enviada sem menção (fallback)');
      } catch (fallbackError) {
        console.error('❌ [MentionUtils] Erro no fallback:', fallbackError);
        throw fallbackError;
      }
    }
  }
  
  /**
   * 🎯 Normalizar JID para Baileys v7 (@s.whatsapp.net)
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

  /**
   * 🎯 Enviar mensagem com fallback para LIDs
   * 
   * @param sock - Socket do WhatsApp
   * @param groupJid - JID do grupo
   * @param message - Mensagem a ser enviada
   * @param mentions - Array de JIDs para menções
   */
  private static async sendMessageWithFallback(
    sock: WASocket,
    groupJid: string,
    message: string,
    mentions: string[]
  ): Promise<void> {
    try {
      // 🎯 BAILEYS V7: Tentar primeiro com @whatsapp.net
      const whatsappMentions = mentions.filter(m => m.includes('@s.whatsapp.net'));
      const lidMentions = mentions.filter(m => m.includes('@lid'));
      
      if (whatsappMentions.length > 0) {
        console.log('🎯 [MentionUtils] Tentando envio com @whatsapp.net primeiro...');
        try {
          await sock.sendMessage(groupJid, {
            text: message,
            mentions: whatsappMentions
          });
          console.log('✅ [MentionUtils] Mensagem enviada com @whatsapp.net!');
          return;
        } catch (whatsappError) {
          console.warn('⚠️ [MentionUtils] Falha com @whatsapp.net, tentando LID...', whatsappError);
        }
      }
      
      // 🔄 Tentar com LIDs
      if (lidMentions.length > 0) {
        console.log('🎯 [MentionUtils] Tentando envio com LID...');
        try {
          await sock.sendMessage(groupJid, {
            text: message,
            mentions: lidMentions
          });
          console.log('✅ [MentionUtils] Mensagem enviada com LID!');
          return;
        } catch (lidError) {
          console.warn('⚠️ [MentionUtils] Falha com LID, enviando sem menções...', lidError);
        }
      }
      
      // 🚨 Fallback final: enviar sem menções
      console.log('⚠️ [MentionUtils] Fallback final: enviando sem menções');
      await sock.sendMessage(groupJid, { text: message });
      
    } catch (error) {
      console.error('❌ [MentionUtils] Erro no envio com fallback:', error);
      throw error;
    }
  }

  /**
   * 📤 Enviar mensagem com múltiplas menções (BAILEYS V7)
   * 
   * @param sock - Socket do WhatsApp
   * @param groupJid - JID do grupo
   * @param message - Mensagem a ser enviada
   * @param targetJids - Array de JIDs dos usuários a serem mencionados
   */
  static async sendMultipleMentionMessage(
    sock: WASocket,
    groupJid: string,
    message: string,
    targetJids: string[]
  ): Promise<void> {
    try {
      console.log(`📨 [MentionUtils] Enviando mensagem com ${targetJids.length} menções...`);
      
      // 🎯 BAILEYS V7: Normalizar todos os JIDs para @s.whatsapp.net
      const normalizedJids = targetJids.map(jid => this.normalizeJid(jid));
      
      // Remover duplicatas
      const uniqueJids = [...new Set(normalizedJids)];
      
      // Processar mensagem com menções
      let processedMessage = message;
      uniqueJids.forEach((jid, index) => {
        const numero = jid.split('@')[0];
        const placeholder = `@usr${index + 1}`;
        processedMessage = processedMessage.replace(new RegExp(placeholder, 'g'), `@${numero}`);
      });
      
      // Enviar mensagem com menções
      await sock.sendMessage(groupJid, {
        text: processedMessage,
        mentions: uniqueJids
      });
      
      console.log(`✅ [MentionUtils] Mensagem enviada com ${uniqueJids.length} menções`);
      
    } catch (error) {
      console.error('❌ [MentionUtils] Erro ao enviar mensagem com múltiplas menções:', error);
      
      // Fallback: enviar sem menções
      try {
        await sock.sendMessage(groupJid, { text: message });
        console.log('⚠️ [MentionUtils] Mensagem enviada sem menções (fallback)');
      } catch (fallbackError) {
        console.error('❌ [MentionUtils] Erro no fallback:', fallbackError);
        throw fallbackError;
      }
    }
  }

  /**
   * 🎯 Processar comando com menção automática (BAILEYS V7)
   * 
   * @param sock - Socket do WhatsApp
   * @param groupJid - JID do grupo
   * @param originalMessage - Mensagem original
   * @param commandName - Nome do comando
   * @param response - Resposta do comando
   * @param pushName - Nome do usuário
   */
  static async processCommandWithMention(
    sock: WASocket,
    groupJid: string,
    originalMessage: any,
    commandName: string,
    response: string,
    pushName?: string
  ): Promise<void> {
    try {
      console.log(`📨 [MentionUtils] Processando comando ${commandName} com menção...`);
      
      // 🎯 BAILEYS V7: Identificar remetente
      const senderJid = originalMessage?.key?.participant || originalMessage?.key?.participantAlt;
      
      if (!senderJid) {
        console.warn('⚠️ [MentionUtils] Não foi possível identificar o remetente, enviando sem menção');
        await sock.sendMessage(groupJid, { text: response });
        return;
      }

      // Construir mensagem com menção
      const messageWithMention = pushName 
        ? `${pushName}, ${response}`
        : response;
      
      // Enviar com menção usando fallback
      await this.sendMessageWithFallback(sock, groupJid, messageWithMention, [senderJid]);
      
    } catch (error) {
      console.error('❌ [MentionUtils] Erro ao processar comando com menção:', error);
      throw error;
    }
  }
  
  /**
   * 📤 Enviar mensagem com menção de array de participantes
   * 
   * @param sock - Socket do WhatsApp
   * @param groupJid - JID do grupo
   * @param message - Mensagem a ser enviada
   * @param participants - Array de participantes com JID
   */
  static async sendParticipantMentionMessage(
    sock: WASocket,
    groupJid: string,
    message: string,
    participants: Array<{ id: string; name?: string }>
  ): Promise<void> {
    try {
      const mentions: string[] = [];
      let processedMessage = message;
      
      // Processar cada participante
      participants.forEach((participant, index) => {
        // Normalizar JID (igual ao sistema de boas-vindas)
        const normalizedJid = participant.id.includes('@lid') ? participant.id : participant.id;
        
        // Extrair número para menção (igual ao sistema de boas-vindas)
        const numero = normalizedJid.split('@')[0];
        
        // Substituir @usr1, @usr2, etc. na mensagem
        const placeholder = `@usr${index + 1}`;
        processedMessage = processedMessage.replace(new RegExp(placeholder, 'g'), `@${numero}`);
        
        mentions.push(normalizedJid);
      });
      
      // Enviar mensagem com menções usando a mesma lógica do sistema de boas-vindas
      await sock.sendMessage(groupJid, {
        text: processedMessage,
        mentions: mentions
      });
      
    } catch (error) {
      console.error('❌ [MentionUtils] Erro ao enviar mensagem com menção de participantes:', error);
      throw error;
    }
  }
}
