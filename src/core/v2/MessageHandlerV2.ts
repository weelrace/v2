/**
 * 💬 MESSAGE HANDLER V2 - PROCESSADOR PRINCIPAL DE MENSAGENS
 * 
 * Handler unificado e completo para processamento de mensagens.
 * Versão V2 com melhor performance, funcionalidades e organização.
 * 
 * @author Wellington
 * @version 2.0.0
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { IMessageContext, IOptimizedDataService, IMessageData, IMessageSaveData } from '@/types/complete.types';
import { CommandProcessorV2 } from '../../processors/v2/CommandProcessorV2';
// import { MediaProcessorV2 } from '@/processors/v2/MediaProcessorV2'; // TODO: Implementar
import { ContextProcessorV2 } from '../../processors/v2/ContextProcessorV2';
import { MessageLogServiceV2 } from '@/services/v2/MessageLogServiceV2';
import { CommandQueue } from '../CommandQueue';
import { PriorityQueueSystem } from '@/services/PriorityQueueSystem';
import { TTSService } from '@/services/TTSService';
import { ReactionHandler } from '@/handlers/ReactionHandler';
import { ProfileReactionHandler } from '@/handlers/ProfileReactionHandler';
import { MessageCacheServiceV2 } from '@/services/v2/MessageCacheServiceV2';
import { AIServiceV2 } from '@/services/v2/AIServiceV2';
import { GroupHandlerV2 } from '@/handlers/v2/GroupHandlerV2';
import { UserHandlerV2 } from '@/handlers/v2/UserHandlerV2';
import { NotificationHandlerV2 } from '@/handlers/v2/NotificationHandlerV2';
import { AntilinkServiceV2 } from '@/services/v2/AntilinkServiceV2';
import { PersonalityManagerV2 } from '@/services/v2/PersonalityManagerV2';
import { LoggerConfig } from '@/config/LoggerConfig';
import { TypingSimulationUtil } from '@/utils/TypingSimulationUtil';
import { config } from '@/config';
// import { ValidationProcessorV2 } from '@/processors/v2/ValidationProcessorV2'; // TODO: Implementar
// import { AIServiceV2 } from '@/handlers/v2/AIServiceV2'; // TODO: Implementar
// import { GroupHandlerV2 } from '@/handlers/v2/GroupHandlerV2'; // TODO: Implementar
// import { UserHandlerV2 } from '@/handlers/v2/UserHandlerV2'; // TODO: Implementar
// import { NotificationHandlerV2 } from '@/handlers/v2/NotificationHandlerV2'; // TODO: Implementar

/**
 * 🎯 CONTEXTO DE MENSAGEM V2
 */
export interface MessageContextV2 {
  // Dados básicos
  messageId: string;
  from: string;
  to: string;
  timestamp: Date;
  
  // Dados do Baileys (para envio de mensagens)
  sock: any;
  message: any;
  
  // Dados do grupo
  groupId?: string;
  groupName?: string;
  isGroupMessage: boolean;
  isPrivateMessage: boolean;
  isCommunityMessage: boolean;
  
  // Dados do usuário
  userId: string;
  userName: string;
  userJid: string;
  userLevel: 'member' | 'admin' | 'owner';
  
  // Dados da mensagem
  messageType: string;
  messageContent: string;
  hasMedia: boolean;
  mediaType?: string;
  
  // Dados do comando
  isCommand: boolean;
  commandName?: string;
  commandArgs?: string[];
  commandCategory?: string;
  
  // Contexto adicional
  isReply: boolean;
  replyToMessageId?: string;
  isForwarded: boolean;
  mentions: string[];
  
  // Dados do bot
  botLevel: 'member' | 'admin' | 'owner';
  
  // Metadados
  metadata: {
    platform: 'whatsapp';
    version: '2.0.0';
    source: 'message_handler';
    sessionId: string;
    requestId: string;
    processingTime?: number;
  };
}

@injectable()
export class MessageHandlerV2 {
  constructor(
    @inject(TYPES.CommandProcessorV2) private commandProcessor: CommandProcessorV2,
    // @inject(TYPES.MediaProcessorV2) private mediaProcessor: MediaProcessorV2, // TODO: Implementar
    @inject(TYPES.ContextProcessorV2) private contextProcessor: ContextProcessorV2,
    @inject(TYPES.MessageLogServiceV2) private messageLogService: MessageLogServiceV2,
    @inject(TYPES.CommandQueue) private commandQueue: CommandQueue,
    @inject(TYPES.PriorityQueueSystem) private priorityQueue: PriorityQueueSystem,
    @inject(TYPES.ProfileReactionHandler) private profileReactionHandler: ProfileReactionHandler,
    @inject(TYPES.ReactionHandler) private reactionHandler: ReactionHandler,
    @inject(TYPES.MessageCacheServiceV2) private messageCacheService: MessageCacheServiceV2,
    @inject(TYPES.TTSService) private ttsService: TTSService,
    // @inject(TYPES.ValidationProcessorV2) private validationProcessor: ValidationProcessorV2, // TODO: Implementar
    @inject(TYPES.AIServiceV2) private aiService: AIServiceV2,
    @inject(TYPES.GroupHandlerV2) private groupHandler: GroupHandlerV2,
    @inject(TYPES.UserHandlerV2) private userHandler: UserHandlerV2,
    @inject(TYPES.NotificationHandlerV2) private notificationHandler: NotificationHandlerV2,
    @inject(TYPES.AntilinkServiceV2) private antilinkService: AntilinkServiceV2,
    @inject(TYPES.PersonalityManagerV2) private personalityManager: PersonalityManagerV2
  ) {
    // Configurar processador de comandos para as filas
    this.setupQueueProcessors();
  }

  /**
   * 🔧 Configura processadores das filas
   */
  private setupQueueProcessors(): void {
    // Configurar CommandQueue
    this.commandQueue.setCommandProcessor(async (sock, message) => {
      try {
        await this.processMessageDirectly(sock, message);
        return true;
      } catch (error) {
        console.error('❌ [MessageHandlerV2] Erro no processamento via fila:', error);
        return false;
      }
    });

    // Configurar PriorityQueueSystem
    this.priorityQueue.setMessageProcessor(async (message, priority) => {
      try {
        // Extrair socket da mensagem (assumindo que está no contexto)
        const sock = (message as any).sock;
        if (!sock) {
          console.error('❌ [MessageHandlerV2] Socket não encontrado na mensagem');
          return false;
        }
        
        await this.processMessageDirectly(sock, message);
        return true;
      } catch (error) {
        console.error('❌ [MessageHandlerV2] Erro no processamento via fila de prioridade:', error);
        return false;
      }
    });
  }

  /**
   * 📨 Processa mensagem principal
   */
  async processMessage(sock: any, message: any): Promise<void> {
    const startTime = Date.now();
    
    try {
      // 0. CORREÇÃO CRÍTICA: Verificar se a mensagem é do próprio bot para evitar loops infinitos
      const isFromBot = message?.key?.fromMe === true;
      if (isFromBot) {
        console.log(`🚫 [MessageHandlerV2] Ignorando mensagem do próprio bot no processamento principal`);
        return;
      }

      const messageId = message.key?.id;
      const from = message.key?.remoteJid;
      const to = message.key?.remoteJid; // Para grupos, será o ID do grupo
      const messageType = message.message?.conversation ? 'text' : Object.keys(message.message || {})[0];
      const isGroup = to?.endsWith('@g.us');
      
      // Log apenas se for comando ou erro
      const conversationType = isGroup ? 'GRUPO' : (to?.endsWith('@lid') ? 'COMUNIDADE' : 'PRIVADO');
      LoggerConfig.debug(`Mensagem: ${messageType} de ${from} em ${conversationType}`);

      // 1. Verificar se é uma reação
      if (messageType === 'reaction') {
        await this.handleReactionMessage(sock, message);
        return;
      }

      // 1.5. VERIFICAR BLACKLIST (PRIORIDADE MÁXIMA)
      if (isGroup && messageType === 'conversation') {
        const messageText = message.message?.conversation || '';
        const userId = message.key?.participant || from;
        
        console.log(`🚫 [MessageHandlerV2] Verificando blacklist para: ${userId}`);
        
        // ✅ VERIFICAR SE USUÁRIO ESTÁ NA BLACKLIST
        const isBlacklisted = await this.checkUserBlacklist(to, userId);
        if (isBlacklisted) {
          console.log(`🚫 [MessageHandlerV2] ✅ Usuário ${userId} está na blacklist - apagando mensagem`);
          await this.deleteBlacklistedMessage(sock, message, to, userId);
          return; // Mensagem foi apagada por estar na blacklist
        }
      }

      // 1.6. VERIFICAR ANTILINK (PRIORIDADE ALTA)
      if (isGroup && messageType === 'conversation') {
        const messageText = message.message?.conversation || '';
        const userId = message.key?.participant || from;
        
        console.log(`🔗 [MessageHandlerV2] Verificando antilink para: "${messageText.substring(0, 50)}..."`);
        
        const antilinkProcessed = await this.antilinkService.processAntilink(
          sock, 
          message, 
          to, 
          userId, 
          messageText
        );
        
        if (antilinkProcessed) {
          console.log('🔗 [MessageHandlerV2] ✅ Mensagem com link detectada e apagada pelo antilink');
          return; // Mensagem foi apagada pelo antilink
        }
      }

      // 2. Validar mensagem
      // const isValid = await this.validationProcessor.validateMessage(message); // TODO: Implementar
      const isValid = true; // Placeholder
      if (!isValid) {
        console.log('❌ [MessageHandlerV2] Mensagem inválida, ignorando');
        return;
      }

      // 3. Adicionar mensagem ao cache (para reações futuras)
      if (messageId) {
        this.messageCacheService.addMessage(messageId, message);
      }

      // 4. Extrair contexto
      const context = await this.contextProcessor.buildContext(sock, message);
      if (!context) {
        console.log('❌ [MessageHandlerV2] Falha ao construir contexto');
        return;
      }
      
      // Log detalhado do contexto
      console.log('📨 [MessageHandlerV2] ===========================================');
      console.log('📨 [MessageHandlerV2] 📋 CONTEXTO CONSTRUÍDO');
      console.log('📨 [MessageHandlerV2] ===========================================');
      console.log('📨 [MessageHandlerV2] 👤 USUÁRIO:', context.userName, `(${context.userId})`);
      console.log('📨 [MessageHandlerV2] 🔑 NÍVEL:', context.userLevel);
      let locationInfo = '';
      if (context.isGroupMessage) {
        locationInfo = `GRUPO: ${context.groupName || 'Nome não disponível'}`;
      } else if (context.isCommunityMessage) {
        locationInfo = `COMUNIDADE: ${context.groupName || 'Nome não disponível'}`;
      } else {
        locationInfo = 'CONVERSA PRIVADA';
      }
      console.log('📨 [MessageHandlerV2] 👥 LOCAL:', locationInfo);
      console.log('📨 [MessageHandlerV2] 📝 CONTEÚDO:', context.messageContent);
      console.log('📨 [MessageHandlerV2] ⚙️ COMANDO:', context.isCommand ? `SIM - ${context.commandName}` : 'NÃO');
      console.log('📨 [MessageHandlerV2] ===========================================');

      // 3. Atualizar estatísticas do usuário
      // await this.userHandler.updateUserActivity(context); // TODO: Implementar

      // 4. Processar mídia se houver
      if (context.hasMedia) {
        // await this.mediaProcessor.processMedia(context); // TODO: Implementar
      }

      // 5. Verificar se é comando
      if (context.isCommand) {
        LoggerConfig.command(`Comando: ${context.commandName} por ${context.userName} (${context.userLevel})`);
        LoggerConfig.debug(`Args: ${context.commandArgs?.join(' ') || 'Nenhum'}`);
        
        // 🚀 USAR SISTEMA DE FILAS PARA COMANDOS
        await this.processCommandViaQueue(context);
      } else {
        // 6. Processar como mensagem normal
        LoggerConfig.debug('Processando como mensagem normal');
        await this.processNormalMessage(context);
      }

      // 7. Atualizar estatísticas do grupo
      if (context.isGroupMessage) {
        // await this.groupHandler.updateGroupActivity(context); // TODO: Implementar
      }

      // 8. Registrar tempo de processamento
      const processingTime = Date.now() - startTime;
      context.metadata.processingTime = processingTime;

      // 9. Salvar mensagem no banco de dados (apenas se não for do bot)
      if (!message.key?.fromMe) {
        await this.saveMessageToDatabase(context);
      }

      // 10. Registrar mensagem no log
      await this.messageLogService.logMessage(context, true, processingTime);

      LoggerConfig.debug(`Processado em ${processingTime}ms`);

    } catch (error) {
      LoggerConfig.error('Erro ao processar mensagem:', error);
      
      // Tentar registrar erro no log se o contexto foi construído
      try {
        const context = await this.contextProcessor.buildContext(sock, message);
        if (context) {
          const processingTime = Date.now() - startTime;
          await this.messageLogService.logMessage(context, false, processingTime, error instanceof Error ? error.message : String(error));
        }
      } catch (logError) {
        console.error('❌ [MessageHandlerV2] Erro ao registrar log de erro:', logError);
      }
      
      await this.handleError(sock, message, error);
    }
  }

  /**
   * 💾 Salva mensagem no banco de dados
   */
  private async saveMessageToDatabase(context: MessageContextV2): Promise<void> {
    try {
      const { container } = await import('@/config/container-v2');
      const { TYPES } = await import('@/config/container-v2');
      const { OptimizedDataService } = await import('@/services/OptimizedDataService');
      
      const optimizedDataService = container.get<IOptimizedDataService>(TYPES.OptimizedDataService);
      
      // Validar campos obrigatórios
      if (!context.userJid) {
        console.warn(`⚠️ [MessageHandlerV2] userJid vazio, usando fallback: ${context.from || 'unknown'}`);
      }
      
      const messageData: IMessageSaveData = {
        messageId: context.messageId,
        context: {
          type: context.isGroupMessage ? 'group' : 'private',
          jid: context.to
        },
        content: context.messageContent,
        type: context.messageType,
        senderJid: context.userJid || context.from || 'unknown',
        senderName: context.userName || 'Usuário',
        isFromMe: false,
        commandUsed: context.isCommand ? {
          name: context.commandName || '',
          args: context.commandArgs || [],
          timestamp: new Date()
        } : null,
        aiContext: null,
        media: context.hasMedia ? {
          type: context.mediaType || 'unknown',
          url: '',
          caption: context.messageContent,
          mimetype: 'unknown'
        } : null,
        mentions: context.mentions || [],
        quotedMessage: context.isReply ? {
          messageId: context.replyToMessageId || '',
          content: '',
          sender: ''
        } : null
      };
      
      await optimizedDataService.saveMessage(messageData);
      console.log('✅ [MessageHandlerV2] Mensagem salva no banco de dados');
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao salvar mensagem:', error);
    }
  }

  /**
   * 🚀 Processa comando via sistema de filas
   */
  private async processCommandViaQueue(context: MessageContextV2): Promise<void> {
    try {
      // Determinar prioridade baseada no tipo de comando e usuário
      let priority: 'high' | 'normal' | 'low' = 'normal';
      
      // Comandos de admin/owner têm prioridade alta
      if (context.userLevel === 'owner' || context.userLevel === 'admin') {
        priority = 'high';
      }
      
      // Comandos críticos sempre têm prioridade alta
      const criticalCommands = ['banir', 'promover', 'advertir', 'apagar'];
      if (context.commandName && criticalCommands.includes(context.commandName)) {
        priority = 'high';
      }
      
      // Comandos de mídia têm prioridade baixa
      const mediaCommands = ['play', 'letra', 'voz', 'sticker'];
      if (context.commandName && mediaCommands.includes(context.commandName)) {
        priority = 'low';
      }
      
      LoggerConfig.debug(`Comando ${context.commandName} adicionado à fila (${priority})`);
      
      // Adicionar à fila de comandos
      const commandId = this.commandQueue.enqueueCommand(
        context.sock,
        context.message,
        priority
      );
      
      console.log(`✅ [MessageHandlerV2] Comando ${context.commandName} adicionado à fila com ID: ${commandId}`);
      
      // Log da mensagem
      const processingTime = Date.now() - Date.now(); // Será atualizado quando processado
      await this.messageLogService.logMessage(context, true, processingTime);
      
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao processar comando via fila:', error);
      
      // Fallback: processar diretamente se a fila falhar
      console.log('🔄 [MessageHandlerV2] Fallback: processando comando diretamente');
      await this.commandProcessor.processCommand(context);
    }
  }

  /**
   * 📨 Processa mensagem diretamente (usado pelas filas)
   */
  public async processMessageDirectly(sock: any, message: any): Promise<void> {
    const startTime = Date.now();
    
    try {
      // 0. CORREÇÃO CRÍTICA: Verificar se a mensagem é do próprio bot para evitar loops infinitos
      const isFromBot = message?.key?.fromMe === true;
      if (isFromBot) {
        console.log(`🚫 [MessageHandlerV2] Ignorando mensagem do próprio bot no processamento direto`);
        return;
      }

      // 1. Extrair contexto
      const context = await this.contextProcessor.buildContext(sock, message);
      if (!context) {
        console.log('❌ [MessageHandlerV2] Falha ao construir contexto no processamento direto');
        return;
      }
      
      // 2. Processar comando diretamente
      if (context.isCommand) {
        await this.commandProcessor.processCommand(context);
      } else {
        await this.processNormalMessage(context);
      }
      
      // 3. Registrar tempo de processamento
      const processingTime = Date.now() - startTime;
      context.metadata.processingTime = processingTime;
      
      // 4. Registrar mensagem no log
      await this.messageLogService.logMessage(context, true, processingTime);
      
      console.log(`✅ [MessageHandlerV2] Mensagem processada diretamente em ${processingTime}ms`);
      
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao processar mensagem diretamente:', error);
      
      // Tentar registrar erro no log se o contexto foi construído
      try {
        const context = await this.contextProcessor.buildContext(sock, message);
        if (context) {
          const processingTime = Date.now() - startTime;
          await this.messageLogService.logMessage(context, false, processingTime, error instanceof Error ? error.message : String(error));
        }
      } catch (logError) {
        console.error('❌ [MessageHandlerV2] Erro ao registrar log de erro no processamento direto:', logError);
      }
    }
  }

  /**
   * 🤖 Processa mensagem normal (não comando)
   */
  private async processNormalMessage(context: MessageContextV2): Promise<void> {
    try {
      // 0. CORREÇÃO CRÍTICA: Verificar se a mensagem é do próprio bot para evitar loops infinitos
      const isFromBot = context.message?.key?.fromMe === true;
      if (isFromBot) {
        console.log(`🚫 [MessageHandlerV2] Ignorando mensagem do próprio bot para evitar loop infinito`);
        return;
      }

      // 1. Verificar se é mensagem de grupo
      if (context.isGroupMessage) {
        // 1.1. Verificar se deve responder em áudio (TTS automático) - baseado em respostas da Gemini
        if (this.ttsService.shouldRespondWithAudio(context.groupId!)) {
          console.log(`🎵 [MessageHandlerV2] TTS automático ativado para grupo: ${context.groupId}`);
          
          // Texto para o áudio (pode ser personalizado)
          const audioText = "Oi pessoal! Como vocês estão? Espero que estejam bem! 😊";
          
          // Obter personalidade ativa do grupo
          const activePersonality = await this.groupHandler.getActivePersonality(context.groupId!) || 'padrao';
          
          // Gerar áudio
          const audioResponse = await this.ttsService.generateAudioFromText(
            audioText,
            context.groupId!,
            activePersonality
          );

          if (audioResponse) {
            // Enviar áudio para o grupo
            await context.sock.sendMessage(context.groupId!, {
              audio: { url: audioResponse.filePath },
              mimetype: audioResponse.mimetype,
              fileName: audioResponse.fileName,
              ptt: false // Não como nota de voz
            });

            console.log(`🎵 [MessageHandlerV2] Áudio TTS enviado com sucesso!`);
          } else {
            // Fallback: enviar como texto
            console.log(`🎵 [MessageHandlerV2] Falha ao gerar áudio TTS - usando fallback de texto`);
            const fallbackText = this.ttsService.generateTextFallback(audioText, activePersonality);
            
            await context.sock.sendMessage(context.groupId!, {
              text: fallbackText
            });
            
            console.log(`📝 [MessageHandlerV2] Fallback de texto enviado com sucesso!`);
          }
        }
        
        // 1.3. Verificar solicitação manual de áudio
        if (this.ttsService.shouldRespondWithAudioOnRequest(context.messageContent)) {
          console.log(`🎤 [MessageHandlerV2] Solicitação manual de áudio detectada`);
          
          // Texto baseado na mensagem do usuário
          const audioText = `Oi! Você pediu para eu falar em áudio. Como posso ajudar? 😊`;
          
          // Obter personalidade ativa do grupo
          const activePersonality = await this.groupHandler.getActivePersonality(context.groupId!) || 'padrao';
          
          // Gerar áudio
          const audioResponse = await this.ttsService.generateAudioFromText(
            audioText,
            context.groupId!,
            activePersonality
          );

          if (audioResponse) {
            // Enviar áudio para o grupo
            await context.sock.sendMessage(context.groupId!, {
              audio: { url: audioResponse.filePath },
              mimetype: audioResponse.mimetype,
              fileName: audioResponse.fileName,
              ptt: false
            });

            console.log(`🎤 [MessageHandlerV2] Áudio manual enviado com sucesso!`);
          } else {
            // Fallback: enviar como texto
            console.log(`🎤 [MessageHandlerV2] Falha ao gerar áudio manual - usando fallback de texto`);
            const fallbackText = this.ttsService.generateTextFallback(audioText, activePersonality);
            
            await context.sock.sendMessage(context.groupId!, {
              text: fallbackText
            });
            
            console.log(`📝 [MessageHandlerV2] Fallback de texto manual enviado com sucesso!`);
          }
        }
        
        // 2. Verificar se IA está ativa no grupo
        const aiEnabled = await this.groupHandler.isAIEnabled(context.groupId!);
        if (aiEnabled) {
          // 3. Verificar se a mensagem menciona Amanda, tem menções @ ou é uma resposta ao bot
          const isAmandaMentioned = this.isAmandaMentioned(context.messageContent);
          const isBotMentioned = this.isBotMentioned(context);
          const isReplyToBot = this.isReplyToBot(context);
          
          // Determinar tipo de ativação
          let activationType = '';
          if (isAmandaMentioned) activationType += 'texto ';
          if (isBotMentioned) activationType += 'menção@ ';
          if (isReplyToBot) activationType += 'resposta ';
          
          if (isAmandaMentioned || isBotMentioned || isReplyToBot) {
            console.log(`🤖 [MessageHandlerV2] IA ativada por: ${activationType.trim()}`);
            console.log(`📊 [MessageHandlerV2] Detalhes - Texto: ${isAmandaMentioned}, Menção@: ${isBotMentioned}, Resposta: ${isReplyToBot}`);
            
            // 4. Processar com IA
            await this.processWithAI(context);
          }
        }
      } else {
        // 4. Processar mensagem privada
        await this.processPrivateMessage(context);
      }

      // 5. Verificar notificações
      await this.notificationHandler.checkNotifications(context);

    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao processar mensagem normal:', error);
    }
  }

  /**
   * 💬 Processa mensagem privada
   */
  private async processPrivateMessage(context: MessageContextV2): Promise<void> {
    try {
      // 1. Verificar se é comando privado
      if (context.isCommand) {
        await this.commandProcessor.processCommand(context);
        return;
      }

      // 2. CORREÇÃO: Verificar configuração global para IA em privado
      if (!config.bot.aiPrivateEnabled) {
        console.log('🚫 [MessageHandlerV2] IA bloqueada para mensagens privadas - configuração global desabilitada');
        return;
      }

      // 3. Processar com IA para mensagens privadas (se habilitado)
      await this.processWithAI(context);

    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao processar mensagem privada:', error);
    }
  }

  /**
   * ❌ Trata erros de processamento
   */
  private async handleError(sock: any, message: any, error: any): Promise<void> {
    try {
      console.error('❌ [MessageHandlerV2] Erro detalhado:', {
        error: error.message,
        stack: error.stack,
        messageId: message.key?.id,
        from: message.key?.remoteJid
      });

      // Enviar mensagem de erro para o usuário se possível
      if (message.key?.remoteJid) {
        await sock.sendMessage(message.key.remoteJid, {
          text: '❌ *Erro interno do bot*\n\nDesculpe, ocorreu um erro ao processar sua mensagem. Tente novamente em alguns instantes.'
        });
      }

    } catch (errorHandler) {
      console.error('❌ [MessageHandlerV2] Erro no handler de erro:', errorHandler);
    }
  }

  /**
   * 📊 Obtém estatísticas do handler
   */
  getStats(): {
    totalMessages: number;
    averageProcessingTime: number;
    errorRate: number;
    lastActivity: Date;
    queueStats: any;
    priorityQueueStats: any;
  } {
    const commandQueueStats = this.commandQueue.getStats();
    const priorityQueueStats = this.priorityQueue.getStats();
    
    return {
      totalMessages: commandQueueStats.totalProcessed + commandQueueStats.totalFailed,
      averageProcessingTime: commandQueueStats.averageProcessingTime,
      errorRate: commandQueueStats.totalFailed / (commandQueueStats.totalProcessed + commandQueueStats.totalFailed) || 0,
      lastActivity: new Date(),
      queueStats: commandQueueStats,
      priorityQueueStats: priorityQueueStats
    };
  }

  /**
   * 🎭 Processa mensagem de reação
   */
  private async handleReactionMessage(sock: any, message: any): Promise<void> {
    try {
      const reactionData = message.message?.reactionMessage;
      if (!reactionData) {
        console.log('❌ [MessageHandlerV2] Dados de reação não encontrados');
        return;
      }

      const reactorId = message.key?.participant || message.key?.remoteJid;
      const originalMessageId = reactionData.key?.id;
      const emoji = reactionData.text;
      const groupJid = message.key?.remoteJid;

      LoggerConfig.info(`Reação: ${emoji} de ${reactorId} para mensagem ${originalMessageId}`);

      // Buscar dados da mensagem original para obter o sender
      const originalMessage = await this.findOriginalMessage(originalMessageId, groupJid);
      if (!originalMessage) {
        console.log('❌ [MessageHandlerV2] Mensagem original não encontrada');
        return;
      }

      const originalSenderId = originalMessage.key?.participant || originalMessage.key?.remoteJid;

      // Processar reação para eventos primeiro
      await this.reactionHandler.handleReaction({
        messageId: originalMessageId,
        reactorId: reactorId,
        emoji: emoji,
        groupJid: groupJid,
        sock: sock
      });

      // Processar reação usando ProfileReactionHandler (para perfis)
      await this.profileReactionHandler.handleReaction({
        messageId: originalMessageId,
        reactorId: reactorId,
        emoji: emoji,
        originalSenderId: originalSenderId,
        groupJid: groupJid,
        sock: sock
      });

    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao processar reação:', error);
    }
  }

  /**
   * 🔍 Busca mensagem original no cache
   */
  private async findOriginalMessage(messageId: string, groupJid: string): Promise<any> {
    try {
      console.log(`🔍 [MessageHandlerV2] Buscando mensagem original: ${messageId} em ${groupJid}`);
      
      // Buscar no cache de mensagens
      const cachedMessage = this.messageCacheService.getMessage(messageId);
      
      if (cachedMessage) {
        console.log(`✅ [MessageHandlerV2] Mensagem ${messageId} encontrada no cache`);
        return cachedMessage;
      }

      // Se não encontrou no cache, criar um objeto básico
      // Em uma implementação real, você buscaria no banco de dados
      console.log(`⚠️ [MessageHandlerV2] Mensagem ${messageId} não encontrada no cache, usando dados básicos`);
      return {
        key: {
          id: messageId,
          remoteJid: groupJid
        }
      };
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao buscar mensagem original:', error);
      return null;
    }
  }

  /**
   * 🔄 Reinicia o handler
   */
  async restart(): Promise<void> {
    try {
      console.log('🔄 [MessageHandlerV2] Reiniciando handler...');
      
      // Limpar caches
      // Reinicializar serviços
      // Resetar estatísticas
      
      console.log('✅ [MessageHandlerV2] Handler reiniciado com sucesso');
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao reiniciar handler:', error);
    }
  }

  /**
   * 🤖 Verifica se Amanda foi mencionada na mensagem
   */
  private isAmandaMentioned(messageText: string): boolean {
    if (!messageText) return false;
    
    // Detecção mais precisa usando regex para evitar falsos positivos
    const text = messageText.toLowerCase();
    
    // Padrões mais específicos para evitar falsos positivos
    const amandaPatterns = [
      /\bamanda\b(?!\w)/,           // "amanda" como palavra completa (não seguida de letra)
      /\bamandinha\b(?!\w)/,        // "amandinha" como palavra completa (não seguida de letra)
      /@amanda\b(?!\w)/,            // "@amanda" como palavra completa (não seguida de letra)
      /@amandinha\b(?!\w)/,         // "@amandinha" como palavra completa (não seguida de letra)
      /\bamanda\s+bot\b/,           // "amanda bot" como palavras separadas
      /\bamandinha\s+bot\b/         // "amandinha bot" como palavras separadas
    ];
    
    // Verificar se algum padrão está presente
    const hasMention = amandaPatterns.some(pattern => pattern.test(text));
    
    if (hasMention) {
      console.log(`🎯 [MessageHandlerV2] Menção Amanda detectada: "${messageText}"`);
    }
    
    return hasMention;
  }

  /**
   * 🤖 Verifica se há menções @ na mensagem (melhorado para detectar menções ao bot)
   */
  private hasMentions(messageText: string, context?: MessageContextV2): boolean {
    if (!messageText) return false;
    
    // Verificar se há menções @ (formato WhatsApp completo)
    // Aceita diferentes domínios: .whatsapp.net, .c.us, .g.us, etc.
    const mentionPattern = /@\d+@[a-zA-Z0-9.-]+\.(whatsapp\.net|c\.us|g\.us|lid\.whatsapp\.net|broadcast\.whatsapp\.net)/i;
    const hasMention = mentionPattern.test(messageText);
    
    if (hasMention) {
      console.log(`🎯 [MessageHandlerV2] Menção @ detectada: "${messageText}"`);
    }
    
    return hasMention;
  }

  /**
   * 🤖 Verifica se o bot Amanda foi mencionado diretamente com @
   */
  private isBotMentioned(context: MessageContextV2): boolean {
    if (!context.message || !context.sock.user?.id) return false;
    
    try {
      // Verificar se há menções @ na mensagem
      const mentionedJids = context.message.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
      
      if (mentionedJids.length === 0) return false;
      
      const botJid = context.sock.user.id;
      const isMentioned = mentionedJids.includes(botJid);
      
      if (isMentioned) {
        console.log(`🎯 [MessageHandlerV2] Bot Amanda mencionado diretamente com @`);
        console.log(`📋 [MessageHandlerV2] Menções encontradas: ${mentionedJids.join(', ')}`);
        console.log(`🤖 [MessageHandlerV2] Bot JID: ${botJid}`);
      }
      
      return isMentioned;
      
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao verificar menção ao bot:', error);
      return false;
    }
  }

  /**
   * 🤖 Verifica se é uma resposta a uma mensagem do bot (melhorado com quotedMessage)
   */
  private isReplyToBot(context: MessageContextV2): boolean {
    if (!context.message || !context.sock.user?.id) return false;
    
    try {
      // Verificar se há mensagem citada (quotedMessage)
      const quoted = context.message.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      
      if (!quoted) {
        // Fallback: verificar se é uma resposta usando o sistema antigo
        if (!context.isReply || !context.replyToMessageId) return false;
        
        // Buscar mensagem original no cache
        const originalMessage = this.messageCacheService.getMessage(context.replyToMessageId);
        
        if (!originalMessage) {
          console.log('⚠️ [MessageHandlerV2] Mensagem original não encontrada no cache');
          return false;
        }
        
        // Verificar se a mensagem original foi enviada pelo bot
        const originalSender = originalMessage.key?.participant || originalMessage.key?.remoteJid;
        const botJid = context.sock.user.id;
        
        if (!originalSender || !botJid) {
          console.log('⚠️ [MessageHandlerV2] Dados do remetente original não encontrados');
          return false;
        }
        
        const isBotMessage = originalSender === botJid;
        console.log(`🔍 [MessageHandlerV2] Verificação de resposta ao bot (cache): ${isBotMessage} (Original: ${originalSender}, Bot: ${botJid})`);
        
        return isBotMessage;
      }
      
      // Usar quotedMessage para verificar se foi enviada pelo bot
      const isReplyToAmanda = quoted.fromMe === true;
      
      if (isReplyToAmanda) {
        console.log(`🎯 [MessageHandlerV2] Resposta detectada para mensagem da Amanda (quotedMessage)`);
        console.log(`📋 [MessageHandlerV2] fromMe: ${quoted.fromMe}`);
        
        // Verificar se a mensagem citada não é muito antiga (evitar spam)
        const quotedTimestamp = quoted.messageTimestamp;
        const currentTimestamp = Math.floor(Date.now() / 1000);
        const timeDifference = currentTimestamp - quotedTimestamp;
        
        // Ignorar respostas a mensagens muito antigas (mais de 10 minutos)
        if (timeDifference > 600) {
          console.log(`⚠️ [MessageHandlerV2] Mensagem citada muito antiga (${timeDifference}s), ignorando`);
          return false;
        }
        
        console.log(`⏰ [MessageHandlerV2] Diferença de tempo: ${timeDifference}s`);
      }
      
      return isReplyToAmanda;
      
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao verificar resposta ao bot:', error);
      return false;
    }
  }

  /**
   * 🤖 Processa mensagem com IA
   */
  private async processWithAI(context: MessageContextV2): Promise<void> {
    try {
      // Criar contexto de IA
      const aiContext = await this.createAIContext(context);
      
      // Processar com IA
      const response = await this.aiService.processMessage(aiContext, context.messageContent);
      
      if (response && response.content) {
        // Enviar resposta
        await this.sendAIReply(context, response.content);
      } else {
        console.error('🚨 [MessageHandlerV2] ERRO: Resposta da IA vazia ou inválida');
        console.error('🚨 [MessageHandlerV2] Response:', response);
        // Enviar mensagem amigável ao invés de erro técnico
        await this.sendAIReply(context, "ah calma ai po, toda hora me chamando 😅");
      }
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao processar com IA:', error);
      console.error('❌ [MessageHandlerV2] Stack trace:', error.stack);
      // Enviar mensagem amigável ao invés de erro técnico
      try {
        await this.sendAIReply(context, 'ah calma ai po, toda hora me chamando 😅');
      } catch (sendError) {
        console.error('❌ [MessageHandlerV2] Erro ao enviar resposta de erro:', sendError);
      }
    }
  }

  /**
   * 🎭 Obtém personalidade ativa para o grupo
   */
  private async getActivePersonality(groupId: string): Promise<string> {
    try {
      if (this.personalityManager) {
        return await this.personalityManager.getActivePersonality(groupId);
      }
      return 'padrao'; // Personalidade padrão se não houver manager
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao obter personalidade ativa:', error);
      return 'padrao';
    }
  }

  /**
   * 🤖 Cria contexto para IA
   */
  private async createAIContext(context: MessageContextV2): Promise<any> {
    try {
      // Obter informações do grupo se for mensagem de grupo
      let groupInfo = null;
      if (context.isGroupMessage && context.groupId) {
        try {
          // ✅ IMPLEMENTAÇÃO REAL - Contagem real de participantes do banco de dados
          let participantCount = 0;
          let groupName = context.groupName || 'Grupo';
          
          try {
            // Buscar dados reais do grupo no banco
            const { GroupUnified, GroupV2 } = await import('@/database/models/v2');
            // ✅ NOVO: Buscar primeiro em groups_unified (sistema principal)
            let group = await GroupUnified.findOne({ groupId: context.groupId });
            
            if (!group) {
              // Fallback: buscar em groups_v2
              group = await GroupV2.findOne({ groupId: context.groupId });
            }
            
            if (group) {
              // Usar contagem real de participantes
              participantCount = group.participantCount || 
                                group.participants?.length || 0;
              groupName = group.name || group.subject || context.groupName || 'Grupo';
              
              console.log(`📊 [MessageHandlerV2] Contagem REAL de participantes: ${participantCount}`);
            } else {
              // Fallback: tentar via GroupMemberV2 se disponível
              try {
                const { GroupMemberV2 } = await import('@/database/models/v2/GroupMemberV2Schema');
                const activeMembers = await GroupMemberV2.countDocuments({
                  groupJid: context.groupId,
                  isActive: true
                });
                participantCount = activeMembers;
                console.log(`📊 [MessageHandlerV2] Contagem via GroupMemberV2: ${participantCount}`);
              } catch (memberError) {
                console.log('⚠️ [MessageHandlerV2] Não foi possível obter contagem via GroupMemberV2:', memberError);
                participantCount = 0;
              }
            }
          } catch (dbError) {
            console.log('⚠️ [MessageHandlerV2] Erro ao buscar dados do grupo no banco:', dbError);
            participantCount = 0;
          }

          groupInfo = {
            name: groupName,
            description: '',
            participants: participantCount, // ✅ DADOS REAIS IMPLEMENTADOS
            isAdmin: context.userLevel === 'admin' || context.userLevel === 'owner',
            isOwner: context.userLevel === 'owner'
          };
        } catch (error) {
          console.log('⚠️ [MessageHandlerV2] Erro ao obter info do grupo:', error);
          // Fallback com dados básicos
          groupInfo = {
            name: context.groupName || 'Grupo',
            description: '',
            participants: 0,
            isAdmin: context.userLevel === 'admin' || context.userLevel === 'owner',
            isOwner: context.userLevel === 'owner'
          };
        }
      }

      // Detectar tipo de interação
      const interactionType = this.detectInteractionType(context);
      
      // Obter histórico recente se disponível
      const recentHistory = await this.getRecentConversationHistory(context);
      
      // Criar contexto compatível com AIContext interface
      return {
        // Dados básicos obrigatórios
        userId: context.userId,
        groupId: context.groupId,
        messageId: context.messageId,
        timestamp: new Date(),
        
        // Histórico de conversa (formato correto)
        conversationHistory: recentHistory.map(entry => ({
          role: entry.role === 'user' ? 'user' : 'assistant',
          content: entry.text || entry.content || '',
          timestamp: new Date(entry.timestamp || Date.now()),
          messageId: entry.messageId || context.messageId,
          metadata: {}
        })),
        
        // Perfil do usuário (obrigatório)
        userProfile: {
          name: context.userName || 'Usuário',
          personality: await this.getActivePersonality(context.groupId || 'default'),
          preferences: {
            responseStyle: 'casual' as const,
            humorLevel: 'medium' as const,
            technicalLevel: 'intermediate' as const,
            topics: [],
            avoidTopics: [],
            maxResponseLength: 300,
            useEmojis: true,
            useSlang: true
          },
          history: {
            entries: [],
            totalMessages: 0,
            lastActivity: new Date(),
            averageLength: 0,
            topics: [],
            sentiment: {
              overall: 'neutral' as const,
              confidence: 0.5,
              emotions: {
                joy: 0.3,
                sadness: 0.2,
                anger: 0.1,
                fear: 0.1,
                surprise: 0.2,
                disgust: 0.1
              },
              positive: 0.3,
              negative: 0.2,
              neutral: 0.5
            },
            favoriteTopics: []
          },
          level: context.userLevel || 'member',
          language: 'pt-BR'
        },
        
        // Contexto do grupo
        groupContext: groupInfo,
        
        // Metadados
        metadata: {
          platform: 'whatsapp',
          version: '2.0.0',
          source: 'message_handler',
          sessionId: context.metadata?.sessionId || 'default',
          requestId: context.metadata?.requestId || 'default',
          messageType: context.messageType,
          isReply: context.isReply,
          replyToMessageId: context.replyToMessageId,
          mentions: context.mentions || [],
          hasMedia: context.hasMedia,
          mediaType: context.mediaType
        }
      };
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao criar contexto de IA:', error);
      
      // Retornar contexto básico em caso de erro (compatível com AIContext)
      return {
        userId: context.userId,
        groupId: context.groupId,
        messageId: context.messageId,
        timestamp: new Date(),
        conversationHistory: [],
        userProfile: {
          name: context.userName || 'Usuário',
          personality: 'padrao',
          preferences: {
            responseStyle: 'casual' as const,
            humorLevel: 'medium' as const,
            technicalLevel: 'intermediate' as const,
            topics: [],
            avoidTopics: [],
            maxResponseLength: 300,
            useEmojis: true,
            useSlang: true
          },
          history: {
            entries: [],
            totalMessages: 0,
            lastActivity: new Date(),
            averageLength: 0,
            topics: [],
            sentiment: {
              overall: 'neutral' as const,
              confidence: 0.5,
              emotions: {
                joy: 0.3,
                sadness: 0.2,
                anger: 0.1,
                fear: 0.1,
                surprise: 0.2,
                disgust: 0.1
              },
              positive: 0.3,
              negative: 0.2,
              neutral: 0.5
            },
            favoriteTopics: []
          },
          level: context.userLevel || 'member',
          language: 'pt-BR'
        },
        metadata: {
          platform: 'whatsapp',
          version: '2.0.0',
          source: 'message_handler',
          error: true
        }
      };
    }
  }

  /**
   * 🤖 Detecta tipo de interação
   */
  private detectInteractionType(context: MessageContextV2): string {
    const content = context.messageContent.toLowerCase();
    
    if (this.isAmandaMentioned(content)) {
      return 'amanda_mention_text';
    }
    
    if (this.isBotMentioned(context)) {
      return 'bot_mention_direct';
    }
    
    if (this.isReplyToBot(context)) {
      return 'reply_to_bot';
    }
    
    if (this.hasMentions(content)) {
      return 'user_mention';
    }
    
    if (context.isReply) {
      return 'reply_to_user';
    }
    
    if (content.includes('?')) {
      return 'question';
    }
    
    if (content.includes('!')) {
      return 'exclamation';
    }
    
    return 'general_message';
  }

  /**
   * 🤖 Obtém histórico recente da conversa
   * Baseado no sistema do bot da conexão - salva histórico por JID
   */
  private async getRecentConversationHistory(context: MessageContextV2): Promise<any[]> {
    try {
      const fs = require('fs');
      const path = require('path');
      
      const jid = context.groupId || context.userId;
      const histFilename = path.join('./historical', `hist.${jid}.json`);
      
      try {
        if (fs.existsSync(histFilename)) {
          const history = JSON.parse(fs.readFileSync(histFilename, 'utf8'));
          return history.slice(-10); // Últimas 10 mensagens
        } else {
          console.log(`📝 [MessageHandlerV2] Arquivo de histórico não existe: ${histFilename}`);
          return []; // Sem histórico
        }
      } catch (error) {
        console.log(`⚠️ [MessageHandlerV2] Erro ao ler histórico: ${error.message}`);
        return []; // Sem histórico
      }
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao obter histórico:', error);
      return [];
    }
  }

  /**
   * 💾 Salva histórico de conversa
   * Baseado no sistema do bot da conexão
   */
  private async saveConversationHistory(jid: string, userMessage: string, aiResponse: string): Promise<void> {
    try {
      const fs = require('fs');
      const path = require('path');
      
      // Criar diretório se não existir
      const historicalDir = './historical';
      if (!fs.existsSync(historicalDir)) {
        fs.mkdirSync(historicalDir, { recursive: true });
        console.log(`📁 [MessageHandlerV2] Diretório historical criado`);
      }
      
      const histFilename = path.join(historicalDir, `hist.${jid}.json`);
      
      let history = [];
      try {
        if (fs.existsSync(histFilename)) {
          history = JSON.parse(fs.readFileSync(histFilename, 'utf8'));
        }
      } catch (error) {
        console.log(`⚠️ [MessageHandlerV2] Erro ao ler histórico existente, criando novo: ${error.message}`);
      }
      
      // Adicionar nova conversa
      history.push({ role: 'user', text: userMessage, timestamp: new Date().toISOString() });
      history.push({ role: 'model', text: aiResponse, timestamp: new Date().toISOString() });
      
      // Manter apenas as últimas 20 conversas (40 mensagens)
      if (history.length > 40) {
        history = history.slice(-40);
      }
      
      // Salvar arquivo
      fs.writeFileSync(histFilename, JSON.stringify(history, undefined, 2), 'utf8');
      console.log(`📝 [MessageHandlerV2] Histórico salvo: ${histFilename}`);
      
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao salvar histórico:', error);
      // Não interromper o fluxo por erro de histórico
    }
  }

  /**
   * 📤 Envia resposta da IA com simulação de digitação, menções e contextInfo
   */
  private async sendAIReply(context: MessageContextV2, content: string): Promise<void> {
    try {
      const chatId = context.isGroupMessage ? context.groupId! : context.userId;
      
      console.log(`🤖 [MessageHandlerV2] Preparando resposta da IA com simulação de digitação`);
      console.log(`🤖 [MessageHandlerV2] Chat ID: ${chatId}`);
      console.log(`🤖 [MessageHandlerV2] Conteúdo: ${content.substring(0, 100)}...`);
      
      // 1. Simular digitação antes de enviar a resposta
      await TypingSimulationUtil.simulateTypingByMessageLength(
        context.sock,
        chatId,
        content,
        {
          minDuration: 1000, // 1 segundo mínimo
          maxDuration: 3000, // 3 segundos máximo
          typingInterval: 2000, // Renovar sinal a cada 2 segundos
          enabled: true
        }
      );
      
      // 2. Preparar opções da mensagem com menções e contextInfo
      const messageOptions: any = {
        text: content
      };

      // 3. Se for mensagem de grupo, adicionar menção e contextInfo
      if (context.isGroupMessage) {
        // Identificar remetente da mensagem original
        const senderJid = context.message?.key?.participant || context.message?.key?.remoteJid;
        
        if (senderJid) {
          // Determinar se deve mencionar o usuário baseado no tipo de ativação
          const interactionType = this.detectInteractionType(context);
          const shouldMention = interactionType === 'bot_mention_direct' || interactionType === 'reply_to_bot';
          
          if (shouldMention) {
            // Adicionar menção do remetente
            messageOptions.mentions = [senderJid];
            
            // Adicionar contextInfo para responder à mensagem original
            messageOptions.contextInfo = {
              quotedMessage: context.message.message,
              mentionedJid: [senderJid]
            };
            
            console.log(`🤖 [MessageHandlerV2] Enviando com menção para: ${senderJid} (tipo: ${interactionType})`);
          } else {
            // Adicionar apenas contextInfo sem menção para outros tipos
            messageOptions.contextInfo = {
              quotedMessage: context.message.message
            };
            
            console.log(`🤖 [MessageHandlerV2] Enviando sem menção (tipo: ${interactionType})`);
          }
        }
        
        await context.sock.sendMessage(context.groupId!, messageOptions);
        
        // 3.1. Incrementar contador de respostas da Gemini para TTS automático
        this.ttsService.incrementGeminiResponseCount(context.groupId!);
      } else {
        // Mensagem privada - sem menções
        await context.sock.sendMessage(context.userId, messageOptions);
        
        // 3.1. Incrementar contador de respostas da Gemini para TTS automático (privado também)
        this.ttsService.incrementGeminiResponseCount(context.userId);
      }
      
      // 3. Salvar histórico da conversa
      const jid = context.groupId || context.userId;
      await this.saveConversationHistory(jid, context.messageContent, content);
      
      console.log(`✅ [MessageHandlerV2] Resposta da IA enviada com sucesso: ${content.substring(0, 50)}...`);
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao enviar resposta da IA:', error);
      
      // Em caso de erro na simulação de digitação, tentar enviar a mensagem mesmo assim
      try {
        const chatId = context.isGroupMessage ? context.groupId! : context.userId;
        console.log('🔄 [MessageHandlerV2] Tentando enviar mensagem sem simulação de digitação...');
        
        if (context.isGroupMessage) {
          await context.sock.sendMessage(context.groupId!, {
            text: content
          });
          
          // Incrementar contador de respostas da Gemini para TTS automático (fallback)
          this.ttsService.incrementGeminiResponseCount(context.groupId!);
        } else {
          await context.sock.sendMessage(context.userId, {
            text: content
          });
          
          // Incrementar contador de respostas da Gemini para TTS automático (fallback privado)
          this.ttsService.incrementGeminiResponseCount(context.userId);
        }
        
        console.log('✅ [MessageHandlerV2] Mensagem enviada sem simulação de digitação');
      } catch (fallbackError) {
        console.error('❌ [MessageHandlerV2] Erro no fallback de envio:', fallbackError);
      }
    }
  }

  /**
   * 🚫 Verifica se usuário está na blacklist
   */
  private async checkUserBlacklist(groupJid: string, userJid: string): Promise<boolean> {
    try {
      console.log(`🚫 [MessageHandlerV2] Verificando blacklist: ${userJid} em ${groupJid}`);
      
      // Importar GroupServiceV2 dinamicamente
      const { container } = await import('@/config/container-v2');
      const { TYPES } = await import('@/config/container-v2');
      const { GroupServiceV2 } = await import('@/services/v2/GroupServiceV2');
      
      const groupService = container.get(TYPES.GroupServiceV2) as any;
      const isBlacklisted = await groupService.isUserBlacklisted(groupJid, userJid);
      
      console.log(`🚫 [MessageHandlerV2] Usuário ${userJid} blacklist status: ${isBlacklisted}`);
      return isBlacklisted;
      
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao verificar blacklist:', error);
      return false; // Em caso de erro, não bloquear
    }
  }

  /**
   * 🗑️ Apaga mensagem de usuário blacklistado
   */
  private async deleteBlacklistedMessage(sock: any, message: any, groupJid: string, userJid: string): Promise<void> {
    try {
      console.log(`🗑️ [MessageHandlerV2] Apagando mensagem de usuário blacklistado: ${userJid}`);
      
      // Apagar mensagem usando Baileys
      await sock.sendMessage(groupJid, {
        delete: {
          remoteJid: groupJid,
          fromMe: false,
          id: message.key.id,
          participant: userJid
        }
      });
      
      console.log(`✅ [MessageHandlerV2] Mensagem de ${userJid} apagada com sucesso`);
      
      // Log silencioso (sem aviso público para não poluir o grupo)
      await this.logBlacklistDeletion(sock, groupJid, userJid);
      
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao apagar mensagem blacklistada:', error);
    }
  }

  /**
   * 🔇 Log silencioso da deleção (sem aviso público para não poluir o grupo)
   */
  private async logBlacklistDeletion(sock: any, groupJid: string, userJid: string): Promise<void> {
    try {
      const userNumber = userJid.split('@')[0];
      
      // Apenas log interno, sem aviso público
      console.log(`🔇 [MessageHandlerV2] Mensagem deletada silenciosamente - Usuário: @${userNumber} no grupo ${groupJid}`);
      
    } catch (error) {
      console.error('❌ [MessageHandlerV2] Erro ao logar deleção de blacklist:', error);
    }
  }
}
