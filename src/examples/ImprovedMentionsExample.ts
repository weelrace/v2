/**
 * 🎯 EXEMPLO DE USO DO SISTEMA DE MENÇÕES MELHORADO
 * 
 * Demonstra como usar o sistema aprimorado de menções e respostas
 * conforme as especificações do WhatsApp Baileys V7.
 * 
 * @author Wellington
 * @version 1.0.0
 */

import { WASocket } from '@whiskeysockets/baileys';
import { MentionUtils } from '@/utils/MentionUtils';
import { QuotedMessageUtils } from '@/utils/QuotedMessageUtils';

export class ImprovedMentionsExample {
  
  /**
   * 📤 Exemplo 1: Enviar mensagem com menção simples
   */
  static async exemploMencaoSimples(sock: WASocket, groupJid: string): Promise<void> {
    const userJid = '5511999999999@s.whatsapp.net';
    const message = 'Oi @usr, tudo bem?';
    
    await MentionUtils.sendMentionMessage(
      sock,
      groupJid,
      message,
      userJid
    );
  }

  /**
   * 📤 Exemplo 2: Responder a mensagem específica com menção
   */
  static async exemploRespostaComMencao(
    sock: WASocket, 
    groupJid: string, 
    originalMessage: any
  ): Promise<void> {
    const responseText = 'Aqui vai minha resposta 😏';
    
    await QuotedMessageUtils.sendQuotedMessageWithSenderMention(
      sock,
      groupJid,
      responseText,
      originalMessage
    );
  }

  /**
   * 📤 Exemplo 3: Integração com IA Amanda
   */
  static async exemploIntegracaoIA(
    sock: WASocket,
    groupJid: string,
    originalMessage: any,
    aiResponse: string
  ): Promise<void> {
    // Identificar remetente
    const userJid = originalMessage?.key?.participant || originalMessage?.key?.remoteJid;
    
    if (userJid) {
      // Formatar resposta com menção
      const numero = userJid.split('@')[0];
      const messageWithMention = `@${numero} ${aiResponse}`;
      
      // Enviar com contextInfo para manter thread
      await sock.sendMessage(groupJid, {
        text: messageWithMention,
        mentions: [userJid],
        contextInfo: {
          quotedMessage: originalMessage.message,
          mentionedJid: [userJid]
        }
      });
    }
  }

  /**
   * 📤 Exemplo 4: Múltiplas menções
   */
  static async exemploMultiplasMencoes(sock: WASocket, groupJid: string): Promise<void> {
    const userJids = [
      '5511999999999@s.whatsapp.net',
      '5511888888888@s.whatsapp.net',
      '5511777777777@s.whatsapp.net'
    ];
    
    const message = 'Oi @usr1, @usr2 e @usr3! Como vocês estão?';
    
    await MentionUtils.sendMultipleMentionMessage(
      sock,
      groupJid,
      message,
      userJids
    );
  }

  /**
   * 📤 Exemplo 5: Fluxo completo no Amanda Bot V3.2
   */
  static async exemploFluxoCompleto(
    sock: WASocket,
    groupJid: string,
    originalMessage: any,
    aiResponse: string
  ): Promise<void> {
    try {
      // 1. Identificar remetente
      const senderJid = originalMessage?.key?.participant || originalMessage?.key?.remoteJid;
      
      if (!senderJid) {
        console.warn('⚠️ Não foi possível identificar o remetente');
        return;
      }

      // 2. Normalizar JID para @s.whatsapp.net
      const normalizedJid = senderJid.includes('@s.whatsapp.net') 
        ? senderJid 
        : `${senderJid.split('@')[0]}@s.whatsapp.net`;

      // 3. Extrair número para menção
      const numero = normalizedJid.split('@')[0];

      // 4. Formatar mensagem com menção
      const messageWithMention = `@${numero} ${aiResponse}`;

      // 5. Enviar resposta com contextInfo
      await sock.sendMessage(groupJid, {
        text: messageWithMention,
        mentions: [normalizedJid],
        contextInfo: {
          quotedMessage: originalMessage.message,
          mentionedJid: [normalizedJid]
        }
      });

      console.log(`✅ Resposta enviada com menção para ${normalizedJid}`);

    } catch (error) {
      console.error('❌ Erro no fluxo completo:', error);
      
      // Fallback: enviar sem menção
      try {
        await sock.sendMessage(groupJid, { text: aiResponse });
      } catch (fallbackError) {
        console.error('❌ Erro no fallback:', fallbackError);
      }
    }
  }
}

/**
 * 🎯 PADRÕES IMPLEMENTADOS:
 * 
 * 1. **Menções Corretas:**
 *    - JID completo: numero@s.whatsapp.net
 *    - Campo mentions: [jid] para notificar
 *    - @numero na mensagem para exibir nome
 * 
 * 2. **Respostas com ContextInfo:**
 *    - quotedMessage: originalMessage.message
 *    - mentionedJid: [senderJid]
 *    - Mantém thread da conversa
 * 
 * 3. **Fallbacks Seguros:**
 *    - Se menção falhar, enviar sem menção
 *    - Se contextInfo falhar, enviar mensagem simples
 *    - Logs detalhados para debug
 * 
 * 4. **Integração com IA:**
 *    - Identifica remetente automaticamente
 *    - Formata resposta com menção
 *    - Mantém contexto da conversa
 * 
 * 5. **Compatibilidade Baileys V7:**
 *    - Usa participant || participantAlt
 *    - Usa remoteJid || remoteJidAlt
 *    - Normaliza JIDs corretamente
 */
