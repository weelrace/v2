import { injectable } from 'inversify';

/**
 * 📝 Parser V2 para mensagens do WhatsApp
 * Fornece funcionalidades avançadas para parsing de mensagens
 */
@injectable()
export class MessageParserV2 {
  /**
   * 🔍 Parseia mensagem bruta do Baileys
   * @param message Mensagem bruta do Baileys
   * @returns Dados parseados da mensagem
   */
  public parse(message: any): any {
    try {
      // Extrair dados básicos da mensagem
      const senderJid = message.key.remoteJid;
      const chatId = message.key.remoteJid;
      const messageId = message.key.id;
      const timestamp = message.messageTimestamp;

      // Verificar se é grupo
      const isGroup = chatId?.endsWith('@g.us');

      // Verificar se é bot
      const isBot = senderJid?.includes('@s.whatsapp.net') && senderJid?.includes('bot');

      // Verificar se é dono
      const isOwner = senderJid?.includes('5511999999999'); // TODO: Configurar dono

      // Verificar se é admin global
      const isGlobalAdmin = false; // TODO: Implementar verificação

      // Extrair conteúdo da mensagem
      let messageContent = '';
      let messageType = 'text';
      let hasMedia = false;
      let mediaType = '';

      if (message.message?.conversation) {
        messageContent = message.message.conversation;
        messageType = 'text';
      } else if (message.message?.extendedTextMessage?.text) {
        messageContent = message.message.extendedTextMessage.text;
        messageType = 'text';
      } else if (message.message?.imageMessage) {
        messageContent = message.message.imageMessage.caption || '';
        messageType = 'image';
        hasMedia = true;
        mediaType = 'image';
      } else if (message.message?.videoMessage) {
        messageContent = message.message.videoMessage.caption || '';
        messageType = 'video';
        hasMedia = true;
        mediaType = 'video';
      } else if (message.message?.audioMessage) {
        messageContent = '';
        messageType = 'audio';
        hasMedia = true;
        mediaType = 'audio';
      } else if (message.message?.documentMessage) {
        messageContent = message.message.documentMessage.caption || '';
        messageType = 'document';
        hasMedia = true;
        mediaType = 'document';
      } else if (message.message?.stickerMessage) {
        messageContent = '';
        messageType = 'sticker';
        hasMedia = true;
        mediaType = 'sticker';
      }

      // Verificar se é comando
      const isCommand = messageContent.startsWith('!');
      let commandName = '';
      let commandArgs: string[] = [];

      if (isCommand) {
        const parts = messageContent.slice(1).split(' ');
        commandName = parts[0];
        commandArgs = parts.slice(1);
      }

      // Extrair menções
      const mentionedJids: string[] = [];
      if (message.message?.extendedTextMessage?.contextInfo?.mentionedJid) {
        mentionedJids.push(...message.message.extendedTextMessage.contextInfo.mentionedJid);
      }

      // Extrair mensagem citada
      const quotedMessageId = message.message?.extendedTextMessage?.contextInfo?.quotedMessage?.key?.id;

      return {
        senderJid,
        chatId,
        messageId,
        isGroup,
        isBot,
        isOwner,
        isGlobalAdmin,
        messageContent,
        messageType,
        isCommand,
        commandName,
        commandArgs,
        hasMedia,
        mediaType,
        quotedMessageId,
        mentionedJids,
        timestamp
      };
    } catch (error) {
      console.error(`❌ [MessageParserV2] Erro ao parsear mensagem:`, error);
      return null;
    }
  }
}
