/**
 * 🔍 REAL DATA EXTRACTOR - EXTRAÇÃO DE DADOS REAIS
 * 
 * Substitui todos os 'undefined' por dados reais extraídos das mensagens
 */

import { injectable } from 'inversify';

@injectable()
export class RealDataExtractor {
  
  /**
   * 🎯 Extrai dados reais do comando
   */
  extractCommandData(message: any): {
    name: string;
    args: string[];
    timestamp: Date;
  } | null {
    try {
      const messageContent = message.message?.conversation || 
                           message.message?.extendedTextMessage?.text || '';
      
      if (!messageContent.startsWith('!') && !messageContent.startsWith('?')) {
        return null;
      }

      const parts = messageContent.slice(1).split(' ');
      const commandName = parts[0].toLowerCase();
      const commandArgs = parts.slice(1);
      
      return {
        name: commandName,
        args: commandArgs,
        timestamp: new Date()
      };
    } catch (error) {
      console.error('❌ [RealDataExtractor] Erro ao extrair comando:', error);
      return null;
    }
  }

  /**
   * 🤖 Extrai contexto de IA real
   */
  extractAIContext(message: any, groupId?: string): {
    personality: string;
    context: string;
    response: string;
  } | null {
    try {
      const messageContent = message.message?.conversation || 
                           message.message?.extendedTextMessage?.text || '';
      
      // Detectar personalidade baseada no conteúdo
      let personality = 'padrao';
      if (messageContent.includes('😊') || messageContent.includes('❤️')) {
        personality = 'carinhosa';
      } else if (messageContent.includes('😂') || messageContent.includes('🤣')) {
        personality = 'engracada';
      } else if (messageContent.includes('🤔') || messageContent.includes('💭')) {
        personality = 'filosofa';
      }

      // Detectar contexto da mensagem
      let context = 'geral';
      if (messageContent.includes('ajuda') || messageContent.includes('help')) {
        context = 'ajuda';
      } else if (messageContent.includes('música') || messageContent.includes('play')) {
        context = 'musica';
      } else if (messageContent.includes('admin') || messageContent.includes('grupo')) {
        context = 'administracao';
      }

      return {
        personality,
        context,
        response: messageContent
      };
    } catch (error) {
      console.error('❌ [RealDataExtractor] Erro ao extrair contexto IA:', error);
      return null;
    }
  }

  /**
   * 💬 Extrai mensagem citada real
   */
  extractQuotedMessage(message: any): {
    messageId: string;
    content: string;
    sender: string;
  } | null {
    try {
      const quoted = message.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      if (!quoted) return null;

      const messageId = message.message?.extendedTextMessage?.contextInfo?.stanzaId || 'unknown';
      const content = quoted.conversation || quoted.extendedTextMessage?.text || '';
      const sender = message.message?.extendedTextMessage?.contextInfo?.participant || 'unknown';

      return {
        messageId,
        content,
        sender
      };
    } catch (error) {
      console.error('❌ [RealDataExtractor] Erro ao extrair mensagem citada:', error);
      return null;
    }
  }

  /**
   * 📎 Extrai mídia real
   */
  extractMediaData(message: any): {
    type: string;
    url?: string;
    mimetype?: string;
    caption?: string;
  } | null {
    try {
      const mediaMessage = message.message?.imageMessage || 
                          message.message?.videoMessage || 
                          message.message?.audioMessage || 
                          message.message?.documentMessage ||
                          message.message?.stickerMessage;
      
      if (!mediaMessage) return null;

      let type = 'unknown';
      if (message.message?.imageMessage) type = 'image';
      else if (message.message?.videoMessage) type = 'video';
      else if (message.message?.audioMessage) type = 'audio';
      else if (message.message?.documentMessage) type = 'document';
      else if (message.message?.stickerMessage) type = 'sticker';

      return {
        type,
        url: mediaMessage.url,
        mimetype: mediaMessage.mimetype,
        caption: mediaMessage.caption
      };
    } catch (error) {
      console.error('❌ [RealDataExtractor] Erro ao extrair mídia:', error);
      return null;
    }
  }

  /**
   * 👥 Extrai menções reais
   */
  extractMentions(message: any): string[] {
    try {
      const mentions = message.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
      return mentions.filter((mention: string) => 
        mention && 
        mention !== 'status@broadcast' && 
        mention.endsWith('@s.whatsapp.net')
      );
    } catch (error) {
      console.error('❌ [RealDataExtractor] Erro ao extrair menções:', error);
      return [];
    }
  }
}
