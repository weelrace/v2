/**
 * 🏗️ CONTEXT PROCESSOR V2 - PROCESSADOR DE CONTEXTO
 * 
 * Processador especializado para construção e validação de contexto.
 * Versão V2 com melhor performance e funcionalidades.
 * 
 * @author Wellington
 * @version 2.0.0
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { MessageContextV2 } from '@/core/v2/MessageHandlerV2';
import { LidResolutionService } from '@/services/LidResolutionService';
import { LidFallbackService } from '@/services/LidFallbackService';

/**
 * 🔍 DADOS BRUTOS DA MENSAGEM
 */
interface RawMessageData {
  messageId: string;
  from: string;
  to: string;
  timestamp: Date;
  messageType: string;
  messageContent: string;
  hasMedia: boolean;
  mediaType?: string;
  isReply: boolean;
  replyToMessageId?: string;
  isForwarded: boolean;
  mentions: string[];
  isGroupMessage: boolean;
  isPrivateMessage: boolean;
  isCommunityMessage: boolean;
}

@injectable()
export class ContextProcessorV2 {
  constructor(
    @inject(TYPES.GroupServiceV2) private groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) private memberService: MemberServiceV2,
    @inject(TYPES.UserServiceV2) private userService: UserServiceV2
  ) {}

  /**
   * 🏗️ Constrói contexto completo
   */
  async buildContext(sock: any, message: any): Promise<MessageContextV2 | null> {
    try {
      console.log('🏗️ [ContextProcessorV2] Construindo contexto...');

      // 1. Extrair dados brutos da mensagem
      const rawData = this.extractRawMessageData(message);
      if (!rawData) {
        console.log('❌ [ContextProcessorV2] Falha ao extrair dados brutos');
        return null;
      }

      // 2. Usar tipo de conversa já determinado na extração
      const isGroupMessage = rawData.isGroupMessage;
      const isPrivateMessage = rawData.isPrivateMessage;
      const isCommunityMessage = rawData.isCommunityMessage;
      
      console.log('🔍 [ContextProcessorV2] DEBUG - Detecção de conversa:', {
        from: rawData.from,
        to: rawData.to,
        isGroupMessage,
        isPrivateMessage,
        isCommunityMessage,
        messageType: rawData.messageType
      });

      // 3. Extrair dados do grupo (se aplicável)
      let groupData = null;
      if (isGroupMessage) {
        groupData = await this.extractGroupData(rawData.to);
      }

      // 4. Extrair dados do usuário com verificação de admin em tempo real
      const userData = await this.extractUserDataWithSocket(sock, rawData.from, rawData.isGroupMessage ? rawData.to : undefined);
      if (!userData) {
        console.log('❌ [ContextProcessorV2] Falha ao extrair dados do usuário');
        return null;
      }

      // 5. Verificar se é comando
      const commandData = this.extractCommandData(rawData.messageContent, isGroupMessage);

      // 6. Determinar nível do bot
      const botLevel = await this.determineBotLevel(rawData.to, isGroupMessage);

      // 7. Construir contexto final
      const context: MessageContextV2 = {
        // Dados básicos
        messageId: rawData.messageId,
        from: rawData.from,
        to: rawData.to,
        timestamp: rawData.timestamp,
        
        // Dados do Baileys (para envio de mensagens)
        sock: sock,
        message: message,
        
        // Dados do grupo
        groupId: groupData?.groupId,
        groupName: groupData?.groupName,
        isGroupMessage,
        isPrivateMessage,
        isCommunityMessage,
        
        // Dados do usuário
        userId: userData.userId,
        userName: userData.userName,
        userJid: userData.userJid,
        userLevel: userData.userLevel,
        
        // Dados da mensagem
        messageType: rawData.messageType,
        messageContent: rawData.messageContent,
        hasMedia: rawData.hasMedia,
        mediaType: rawData.mediaType,
        
        // Dados do comando
        isCommand: commandData.isCommand,
        commandName: commandData.commandName,
        commandArgs: commandData.commandArgs,
        commandCategory: commandData.commandCategory,
        
        // Contexto adicional
        isReply: rawData.isReply,
        replyToMessageId: rawData.replyToMessageId,
        isForwarded: rawData.isForwarded,
        mentions: rawData.mentions,
        
        // Dados do bot
        botLevel,
        
        // Metadados
        metadata: {
          platform: 'whatsapp',
          version: '2.0.0',
          source: 'message_handler',
          sessionId: this.generateSessionId(),
          requestId: this.generateRequestId()
        }
      };

      console.log('✅ [ContextProcessorV2] Contexto construído com sucesso');
      return context;

    } catch (error) {
      console.error('❌ [ContextProcessorV2] Erro ao construir contexto:', error);
      return null;
    }
  }

  /**
   * 🔍 Extrai dados brutos da mensagem (BAILEYS V7 COMPATIBLE)
   */
  private extractRawMessageData(message: any): RawMessageData | null {
    try {
      const messageId = message.key?.id || '';
      
      // 🎯 BAILEYS V7: Usar remoteJid || remoteJidAlt para identificar chat/grupo
      const remoteJid = message.key?.remoteJid || message.key?.remoteJidAlt || '';
      
      // Determinar tipo de conversa baseado no remoteJid
      const isGroupMessage = remoteJid.endsWith('@g.us');
      const isPrivateMessage = remoteJid.endsWith('@s.whatsapp.net');
      const isCommunityMessage = remoteJid.endsWith('@lid');
      const isLidMessage = LidResolutionService.isLid(remoteJid);
      
      // 🎯 BAILEYS V7: Usar participant || participantAlt para identificar remetente
      let from: string;
      if (isGroupMessage || isCommunityMessage || isLidMessage) {
        // Para grupos, comunidades e LID, o participant indica quem enviou
        from = message.key?.participant || message.key?.participantAlt || '';
      } else {
        // Para mensagens privadas, o remoteJid é quem enviou
        from = remoteJid;
      }
      
      const to = remoteJid; // Sempre o destino da mensagem
      const timestamp = new Date(message.messageTimestamp * 1000);
      
      console.log('🔍 [ContextProcessorV2] DEBUG - Extração de JIDs (Baileys V7):', {
        messageId,
        remoteJid,
        remoteJidAlt: message.key?.remoteJidAlt,
        participant: message.key?.participant,
        participantAlt: message.key?.participantAlt,
        from,
        to,
        isGroupMessage,
        isPrivateMessage,
        isCommunityMessage,
        isLidMessage
      });

      // Determinar tipo de mensagem
      let messageType = 'unknown';
      let messageContent = '';
      let hasMedia = false;
      let mediaType = '';

      if (message.message?.conversation) {
        messageType = 'text';
        messageContent = message.message.conversation;
        console.log('🔍 [ContextProcessorV2] DEBUG - Mensagem conversation:', messageContent);
      } else if (message.message?.extendedTextMessage) {
        messageType = 'text';
        messageContent = message.message.extendedTextMessage.text || '';
        console.log('🔍 [ContextProcessorV2] DEBUG - Mensagem extendedTextMessage:', messageContent);
      } else if (message.message?.imageMessage) {
        messageType = 'image';
        hasMedia = true;
        mediaType = 'image';
        messageContent = message.message.imageMessage.caption || '';
      } else if (message.message?.videoMessage) {
        messageType = 'video';
        hasMedia = true;
        mediaType = 'video';
        messageContent = message.message.videoMessage.caption || '';
      } else if (message.message?.audioMessage) {
        messageType = 'audio';
        hasMedia = true;
        mediaType = 'audio';
        messageContent = '';
      } else if (message.message?.documentMessage) {
        messageType = 'document';
        hasMedia = true;
        mediaType = 'document';
        messageContent = message.message.documentMessage.caption || '';
      } else if (message.message?.stickerMessage) {
        messageType = 'sticker';
        hasMedia = true;
        mediaType = 'sticker';
        messageContent = '';
      } else {
        // Tentar extrair de outros tipos conhecidos
        const messageKeys = Object.keys(message.message || {});
        if (messageKeys.length > 0) {
          // Filtrar apenas tipos de mensagem válidos
          const validTypes = ['text', 'image', 'video', 'audio', 'document', 'sticker', 'location', 'contact', 'group_invite', 'call', 'poll', 'list', 'button'];
          const validKey = messageKeys.find(key => validTypes.includes(key));
          
          if (validKey) {
            messageType = validKey;
          } else {
            // Se não encontrar tipo válido, usar 'text' como fallback
            messageType = 'text';
            console.log(`⚠️ [ContextProcessorV2] Tipo de mensagem não reconhecido: ${messageKeys.join(', ')}, usando 'text' como fallback`);
          }
          messageContent = '';
        }
      }

      // 🎯 BAILEYS V7: Verificar se é resposta (quoted message)
      const isReply = !!(message.message?.extendedTextMessage?.contextInfo?.quotedMessage);
      const replyToMessageId = message.message?.extendedTextMessage?.contextInfo?.stanzaId;

      // Verificar se foi encaminhada
      const isForwarded = !!(message.message?.extendedTextMessage?.contextInfo?.forwardingScore);

      // 🎯 BAILEYS V7: Extrair menções de forma mais robusta
      const mentions: string[] = [];
      if (message.message?.extendedTextMessage?.contextInfo?.mentionedJid) {
        mentions.push(...message.message.extendedTextMessage.contextInfo.mentionedJid);
      }
      
      // Também verificar em outros tipos de mensagem que podem ter menções
      if (message.message?.conversation && message.message?.conversation.includes('@')) {
        // Extrair menções de mensagens simples que contenham @
        const mentionMatches = message.message.conversation.match(/@\d+/g);
        if (mentionMatches) {
          // Converter para JIDs completos (assumindo @s.whatsapp.net)
          const fullJids = mentionMatches.map(mention => 
            mention.replace('@', '') + '@s.whatsapp.net'
          );
          mentions.push(...fullJids);
        }
      }

      return {
        messageId,
        from,
        to,
        timestamp,
        messageType,
        messageContent,
        hasMedia,
        mediaType,
        isReply,
        replyToMessageId,
        isForwarded,
        mentions,
        isGroupMessage,
        isPrivateMessage,
        isCommunityMessage
      };

    } catch (error) {
      console.error('❌ [ContextProcessorV2] Erro ao extrair dados brutos:', error);
      return null;
    }
  }

  /**
   * 🏢 Extrai dados do grupo
   */
  private async extractGroupData(groupJid: string): Promise<{
    groupId: string;
    groupName: string;
  } | null> {
    try {
      const groupData = await this.groupService.getGroupByJid(groupJid);
      if (!groupData) {
        return null;
      }

      return {
        groupId: groupData.groupId,
        groupName: groupData.name
      };

    } catch (error) {
      console.error('❌ [ContextProcessorV2] Erro ao extrair dados do grupo:', error);
      return null;
    }
  }

  /**
   * 👤 Extrai dados do usuário com verificação de admin em tempo real
   */
  async extractUserDataWithSocket(sock: any, userJid: string, groupJid?: string): Promise<{
    userId: string;
    userName: string;
    userJid: string;
    userLevel: 'member' | 'admin' | 'owner';
  } | null> {
    try {
      const userData = await this.userService.getUserByJid(userJid);
      
      // Verificar se é owner do bot (usando variáveis de ambiente)
      const ownerNumbers = (process.env.OWNER_NUMBERS || '').split(',').map(n => n.trim());
      const normalizedUserJid = userJid.replace('@s.whatsapp.net', '');
      const isOwner = ownerNumbers.includes(normalizedUserJid);
      
      console.log('🔍 [ContextProcessorV2] Verificação de owner:', {
        userJid,
        normalizedUserJid,
        ownerNumbers,
        isOwner
      });
      
      if (isOwner) {
        return {
          userId: userJid,
          userName: await this.resolveUserName(userJid, userData, undefined),
          userJid,
          userLevel: 'owner'
        };
      }
      
      // Verificar se é admin global do bot
      const adminNumbers = (process.env.ADMIN_NUMBERS || '').split(',').map(n => n.trim());
      const isGlobalAdmin = adminNumbers.includes(normalizedUserJid);
      
      console.log('🔍 [ContextProcessorV2] Verificação de admin global:', {
        userJid,
        normalizedUserJid,
        adminNumbers,
        isGlobalAdmin
      });
      
      if (isGlobalAdmin) {
        return {
          userId: userJid,
          userName: await this.resolveUserName(userJid, userData, undefined),
          userJid,
          userLevel: 'admin'
        };
      }
      
      // Se é mensagem de grupo, verificar se é admin do grupo em tempo real
      if (groupJid && groupJid.endsWith('@g.us') && sock) {
        try {
          console.log('🔍 [ContextProcessorV2] Verificando admin do grupo via socket...');
          const isGroupAdmin = await this.groupService.isUserAdmin(sock, groupJid, userJid);
          
          console.log('🔍 [ContextProcessorV2] Resultado da verificação de admin do grupo:', {
            userJid,
            groupJid,
            isGroupAdmin
          });
          
          if (isGroupAdmin) {
            return {
              userId: userJid,
              userName: await this.resolveUserName(userJid, userData, undefined),
              userJid,
              userLevel: 'admin'
            };
          }
        } catch (error) {
          console.error('❌ [ContextProcessorV2] Erro ao verificar admin do grupo via socket:', error);
        }
      }
      
      // Usuário comum
      return {
        userId: userJid,
        userName: await this.resolveUserName(userJid, userData, undefined),
        userJid,
        userLevel: 'member'
      };

    } catch (error) {
      console.error('❌ [ContextProcessorV2] Erro ao extrair dados do usuário:', error);
      return {
        userId: userJid,
        userName: 'Usuário',
        userJid,
        userLevel: 'member'
      };
    }
  }

  /**
   * 👤 Extrai dados do usuário (método original para compatibilidade)
   */
  private async extractUserData(userJid: string, groupJid?: string): Promise<{
    userId: string;
    userName: string;
    userJid: string;
    userLevel: 'member' | 'admin' | 'owner';
  } | null> {
    try {
      const userData = await this.userService.getUserByJid(userJid);
      
      // Verificar se é owner do bot (usando variáveis de ambiente)
      const ownerNumbers = (process.env.OWNER_NUMBERS || '').split(',').map(n => n.trim());
      const normalizedUserJid = userJid.replace('@s.whatsapp.net', '');
      const isOwner = ownerNumbers.includes(normalizedUserJid);
      
      if (isOwner) {
        return {
          userId: userJid,
          userName: await this.resolveUserName(userJid, userData, undefined),
          userJid,
          userLevel: 'owner'
        };
      }
      
      // Verificar se é admin global do bot
      const adminNumbers = (process.env.ADMIN_NUMBERS || '').split(',').map(n => n.trim());
      const isGlobalAdmin = adminNumbers.includes(normalizedUserJid);
      
      if (isGlobalAdmin) {
        return {
          userId: userJid,
          userName: await this.resolveUserName(userJid, userData, undefined),
          userJid,
          userLevel: 'admin'
        };
      }
      
      // Se é mensagem de grupo, verificar se é admin do grupo
      if (groupJid && groupJid.endsWith('@g.us')) {
        try {
          // Usar o GroupServiceV2 para verificar se é admin do grupo
          // Primeiro, precisamos do socket para fazer a verificação
          // Por enquanto, vamos verificar via banco de dados e depois melhorar
          const groupData = await this.groupService.getGroupByJid(groupJid);
          if (groupData && groupData.members?.admins?.includes(userJid)) {
            return {
              userId: userJid,
              userName: await this.resolveUserName(userJid, userData, undefined),
              userJid,
              userLevel: 'admin'
            };
          }
        } catch (error) {
          console.error('❌ [ContextProcessorV2] Erro ao verificar admin do grupo:', error);
        }
      }
      
      // Usuário comum
      return {
        userId: userJid,
        userName: await this.resolveUserName(userJid, userData, undefined),
        userJid,
        userLevel: 'member'
      };

    } catch (error) {
      console.error('❌ [ContextProcessorV2] Erro ao extrair dados do usuário:', error);
      return {
        userId: userJid,
        userName: 'Usuário',
        userJid,
        userLevel: 'member'
      };
    }
  }

  /**
   * ⚙️ Extrai dados do comando
   */
  private extractCommandData(messageContent: string, isGroupMessage: boolean): {
    isCommand: boolean;
    commandName?: string;
    commandArgs?: string[];
    commandCategory?: string;
  } {
    try {
      // Verificar prefixo baseado no tipo de mensagem
      const expectedPrefix = isGroupMessage ? '!' : '?';
      // Log removido para reduzir poluição do console
      
      if (!messageContent.startsWith(expectedPrefix)) {
        return { isCommand: false };
      }

      // Extrair comando e argumentos
      const parts = messageContent.slice(1).split(' ');
      const commandName = parts[0].toLowerCase();
      let commandArgs = parts.slice(1);

      // 🔧 MELHORIA: Processar argumentos para comandos que lidam com menções
      // Comandos que podem ter menções com espaços como argumentos
      const mentionCommands = ['verperfil', 'perfil', 'bam', 'banir', 'promover', 'advertir', 'remover'];
      
      if (mentionCommands.includes(commandName) && commandArgs.length > 0) {
        // Se o primeiro argumento é uma menção que pode ter espaços
        if (commandArgs[0].startsWith('@')) {
          // Tentar reconstruir a menção completa juntando argumentos até encontrar um número ou JID completo
          let reconstructedMention = commandArgs[0];
          let i = 1;
          
          while (i < commandArgs.length && 
                 !commandArgs[i].match(/^\d+$/) && 
                 !commandArgs[i].includes('@s.whatsapp.net') &&
                 !commandArgs[i].startsWith('@')) {
            reconstructedMention += ' ' + commandArgs[i];
            i++;
          }
          
          // Se reconstruímos algo diferente, substituir o primeiro argumento
          if (reconstructedMention !== commandArgs[0]) {
            console.log('🔧 [ContextProcessorV2] Menção reconstruída:', reconstructedMention);
            commandArgs = [reconstructedMention, ...commandArgs.slice(i)];
          }
        }
      }

      // Determinar categoria baseada no nome do comando
      let commandCategory = 'misc';
      if (commandName.startsWith('admin') || ['banir', 'promover', 'advertir'].includes(commandName)) {
        commandCategory = 'admin';
      } else if (['menu', 'ping', 'status'].includes(commandName)) {
        commandCategory = 'utils';
      } else if (['play', 'letra', 'voz'].includes(commandName)) {
        commandCategory = 'music';
      } else if (['perfil', 'verperfil', 'niver'].includes(commandName)) {
        commandCategory = 'user';
      } else if (['bam'].includes(commandName)) {
        commandCategory = 'brincadeiras';
      }

      return {
        isCommand: true,
        commandName,
        commandArgs,
        commandCategory
      };

    } catch (error) {
      console.error('❌ [ContextProcessorV2] Erro ao extrair dados do comando:', error);
      return { isCommand: false };
    }
  }

  /**
   * 🤖 Determina nível do bot
   */
  private async determineBotLevel(chatJid: string, isGroupMessage: boolean): Promise<'member' | 'admin' | 'owner'> {
    try {
      if (!isGroupMessage) {
        return 'owner'; // Em conversas privadas, o bot é sempre "dono"
      }

      // Verificar se o bot é admin do grupo
      const groupData = await this.groupService.getGroupByJid(chatJid);
      if (!groupData) {
        return 'member';
      }

      // Verificar se o bot está na lista de admins
      const botJid = process.env.BOT_JID || '';
      if (groupData.members?.admins?.includes(botJid)) {
        return 'admin';
      }

      return 'member';

    } catch (error) {
      console.error('❌ [ContextProcessorV2] Erro ao determinar nível do bot:', error);
      return 'member';
    }
  }

  /**
   * 🆔 Gera ID de sessão
   */
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 🆔 Gera ID de requisição
   */
  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 🔍 Valida contexto
   */
  validateContext(context: MessageContextV2): boolean {
    try {
      // Validar campos obrigatórios
      if (!context.messageId || !context.from || !context.to) {
        return false;
      }

      // Validar dados do usuário
      if (!context.userId || !context.userJid) {
        return false;
      }

      // Validar nível do usuário
      if (!['member', 'admin', 'owner'].includes(context.userLevel)) {
        return false;
      }

      // Validar dados do grupo (se for mensagem de grupo)
      if (context.isGroupMessage && (!context.groupId || !context.groupName)) {
        return false;
      }

      return true;

    } catch (error) {
      console.error('❌ [ContextProcessorV2] Erro ao validar contexto:', error);
      return false;
    }
  }

  /**
   * 👤 Resolver nome do usuário a partir do JID
   */
  private async resolveUserName(userJid: string, userData: any, sock?: any): Promise<string> {
    try {
      // 1. Tentar usar dados já disponíveis
      if (userData?.pushName) {
        return userData.pushName;
      }
      
      if (userData?.displayName) {
        return userData.displayName;
      }
      
      // 2. Tentar buscar no socket se disponível
      if (sock) {
        try {
          const contact = await sock.getContact(userJid);
          if (contact?.name || contact?.pushName) {
            return contact.name || contact.pushName;
          }
        } catch (error) {
          // Ignorar erro e continuar
        }
      }
      
      // 3. Tentar extrair número do JID
      const number = userJid.split('@')[0];
      if (number && number.length > 5) {
        return `Usuário ${number}`;
      }
      
      // 4. Fallback
      return 'Usuário';
    } catch (error) {
      console.error('❌ [ContextProcessorV2] Erro ao resolver nome do usuário:', error);
      return 'Usuário';
    }
  }
}
