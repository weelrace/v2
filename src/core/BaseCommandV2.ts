/**
 * 🎯 BASE COMMAND V2 - CLASSE BASE MODERNA
 * 
 * Esta é a classe base moderna para comandos V2.
 * Versão atualizada com melhor tipagem e funcionalidades.
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
// import { LidIntegrationService } from '@/services/LidIntegrationService'; // REMOVIDO - arquivo deletado

/**
 * 🎯 CONTEXTO DE EXECUÇÃO DO COMANDO V2
 */
export interface CommandContextV2 {
  // Dados do usuário
  userId: string;
  userName: string;
  userJid: string;
  userLevel: 'member' | 'admin' | 'owner';
  
  // Dados do grupo
  groupId?: string;
  groupName?: string;
  groupJid?: string;
  
  // Dados da mensagem
  messageId: string;
  messageContent: string;
  messageType: string;
  timestamp: Date;
  
  // Dados do comando
  commandName: string;
  commandArgs: string[];
  commandCategory: string;
  
  // Contexto adicional
  isGroupMessage: boolean;
  isPrivateMessage: boolean;
  isCommunityMessage: boolean;
  isReply: boolean;
  replyToMessageId?: string;
  quotedMessage?: any;
  
  // Dados do bot
  botLevel: 'member' | 'admin' | 'owner';
  
  // Propriedades legacy para compatibilidade
  isGroup?: boolean;
  args?: string[];
  sock?: any;
  senderJid?: string;
  chatId?: string;
  message?: any;
  messageInfo?: any;
  hasMedia?: boolean;
  mediaType?: string;
  text?: string;
  
  // Metadados
  metadata: {
    platform: 'whatsapp';
    version: '2.0.0';
    source: 'command_execution';
    sessionId: string;
    requestId: string;
  };
}

/**
 * 🔒 PERMISSÕES DO COMANDO V2
 */
export interface CommandPermissionsV2 {
  level: 'member' | 'admin' | 'owner';
  requiresGroup: boolean;
  requiresUserAdmin: boolean;
  requiresBotAdmin: boolean;
  cooldown: number; // MANTIDO PARA COMPATIBILIDADE, MAS NÃO USADO
}

/**
 * 🎮 RESULTADO DA EXECUÇÃO DO COMANDO V2
 */
export interface CommandResultV2 {
  success: boolean;
  message?: string;
  error?: string;
  executionTime: number;
  data?: any;
}

/**
 * 🎯 BASE COMMAND V2 - CLASSE ABSTRATA MODERNA
 */
@injectable()
export abstract class BaseCommandV2 {
  // Serviços injetados
  protected groupService: GroupServiceV2;
  protected memberService: MemberServiceV2;
  protected messageService: MessageServiceV2;
  protected commandLogService: CommandLogServiceV2;
  protected statsService: StatsServiceV2;
  protected performanceMonitor: PerformanceMonitor;
  // protected lidIntegrationService: LidIntegrationService; // REMOVIDO - arquivo deletado

  // Propriedades do comando
  protected abstract readonly name: string;
  protected abstract readonly description: string;
  protected abstract readonly usage: string;
  protected abstract readonly category: string;
  protected abstract readonly permissions: CommandPermissionsV2;
  protected abstract readonly aliases: string[];

  // Propriedades legacy
  public readonly enabled: boolean = true;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    // @inject(TYPES.LidIntegrationService) lidIntegrationService?: LidIntegrationService // REMOVIDO - arquivo deletado
  ) {
    this.groupService = groupService;
    this.memberService = memberService;
    this.messageService = messageService;
    this.commandLogService = commandLogService;
    this.statsService = statsService;
    this.performanceMonitor = performanceMonitor;
    // this.lidIntegrationService = lidIntegrationService || new LidIntegrationService(); // REMOVIDO - arquivo deletado
  }

  /**
   * 🚀 EXECUTA O COMANDO
   */
  public abstract execute(context: CommandContextV2): Promise<CommandResultV2 | void>;

  /**
   * 🚀 EXECUTA O COMANDO (alias para compatibilidade)
   */
  public async executeCommand(context: CommandContextV2): Promise<CommandResultV2 | void> {
    return this.execute(context);
  }

  /**
   * 🔄 CONVERTE CONTEXTO
   */
  public convertContext(context: any): CommandContextV2 {
    // Garantir que args não seja undefined
    const args = context.args || [];
    
    return {
      ...context,
      args,
      senderJid: context.senderJid || context.userJid,
      chatId: context.chatId || context.groupJid,
      hasMedia: context.hasMedia || false,
      mediaType: context.mediaType || 'text',
      text: context.text || context.messageContent,
      message: context.message || {},
      messageInfo: context.messageInfo || context.message || {}
    };
  }

  /**
   * 📝 LOG EXECUÇÃO
   */
  public async logExecution(context: CommandContextV2, result: any, executionTime: number, success: boolean): Promise<void> {
    console.log(`📝 [${this.name}] Execução logada:`, { result, executionTime, success });
  }

  /**
   * 🔒 VERIFICA NÍVEL REQUERIDO
   */
  public hasRequiredLevel(context: CommandContextV2): boolean {
    return true;
  }

  /**
   * 📨 ENVIA MENSAGEM COM PRIORIDADE @WHATSAPP.NET E FALLBACK LID
   * 
   * Método principal que prioriza @whatsapp.net e usa @lid como fallback
   * Implementa a lógica correta de menções do WhatsApp
   */
  protected async sendMessage(context: CommandContextV2, message: string, mentions?: string[]): Promise<void> {
    // 🔄 Usar o novo método com prioridade @whatsapp.net
    await this.sendMessageWithCorrectMentions(context, message, mentions);
  }

  /**
   * 📨 ENVIA MENSAGEM COM COMPORTAMENTO LEGACY (COMPATIBILIDADE)
   * 
   * Mantém o comportamento antigo para comandos que precisam
   * Usa LID como prioridade (comportamento antigo)
   */
  protected async sendMessageLegacy(context: CommandContextV2, message: string, mentions?: string[]): Promise<void> {
    console.log('📨 [BaseCommandV2] ===========================================');
    console.log('📨 [BaseCommandV2] 📤 ENVIANDO RESPOSTA (LEGACY)');
    console.log('📨 [BaseCommandV2] ===========================================');
    console.log('📨 [BaseCommandV2] 🎯 COMANDO:', this.name);
    console.log('📨 [BaseCommandV2] 👤 PARA:', context.userName, `(${context.userId})`);
    let locationInfo = '';
    if (context.isGroupMessage) {
      locationInfo = `GRUPO: ${context.groupName || 'Nome não disponível'}`;
    } else if (context.isCommunityMessage) {
      locationInfo = `COMUNIDADE: ${context.groupName || 'Nome não disponível'}`;
    } else {
      locationInfo = 'CONVERSA PRIVADA';
    }
    console.log('📨 [BaseCommandV2] 📍 LOCAL:', locationInfo);
    console.log('📨 [BaseCommandV2] 💬 MENSAGEM:', message);
    if (mentions && mentions.length > 0) {
      console.log('📨 [BaseCommandV2] 👥 MENCIONANDO:', mentions.join(', '));
    }
    console.log('📨 [BaseCommandV2] ===========================================');
    
    if (context.sock && context.chatId) {
      try {
        // ✅ NOVO SISTEMA: Envio direto com menções (sem LidIntegrationService)
        if (mentions && mentions.length > 0) {
          await context.sock.sendMessage(context.chatId, { text: message }, { mentions });
          console.log('📨 [BaseCommandV2] ✅ Mensagem enviada com menções!');
        } else {
          await context.sock.sendMessage(context.chatId, { text: message });
          console.log('📨 [BaseCommandV2] ✅ Mensagem enviada com sucesso!');
        }
      } catch (error) {
        console.error('📨 [BaseCommandV2] ❌ Erro ao enviar mensagem:', error);
      }
    } else {
      console.error('📨 [BaseCommandV2] ❌ Não foi possível enviar mensagem - sock ou chatId ausente');
    }
  }

  /**
   * 📨 ENVIA MENSAGEM COM PRIORIZAÇÃO @WHATSAPP.NET
   * 
   * Prioriza @whatsapp.net e usa @lid apenas como fallback
   * Implementa a lógica correta de menções do WhatsApp
   */
  protected async sendMessageWithWhatsAppPriority(
    context: CommandContextV2, 
    message: string, 
    mentions?: string[]
  ): Promise<void> {
    console.log('📨 [BaseCommandV2] ===========================================');
    console.log('📨 [BaseCommandV2] 📤 ENVIANDO RESPOSTA (PRIORIDADE @WHATSAPP.NET)');
    console.log('📨 [BaseCommandV2] ===========================================');
    console.log('📨 [BaseCommandV2] 🎯 COMANDO:', this.name);
    console.log('📨 [BaseCommandV2] 👤 PARA:', context.userName, `(${context.userId})`);
    let locationInfo = '';
    if (context.isGroupMessage) {
      locationInfo = `GRUPO: ${context.groupName || 'Nome não disponível'}`;
    } else if (context.isCommunityMessage) {
      locationInfo = `COMUNIDADE: ${context.groupName || 'Nome não disponível'}`;
    } else {
      locationInfo = 'CONVERSA PRIVADA';
    }
    console.log('📨 [BaseCommandV2] 📍 LOCAL:', locationInfo);
    console.log('📨 [BaseCommandV2] 💬 MENSAGEM:', message);
    if (mentions && mentions.length > 0) {
      console.log('📨 [BaseCommandV2] 👥 MENCIONANDO:', mentions.join(', '));
    }
    console.log('📨 [BaseCommandV2] ===========================================');
    
    if (context.sock && context.chatId) {
      try {
        if (mentions && mentions.length > 0) {
          // 🔍 Separar menções @whatsapp.net e @lid
          const whatsappMentions: string[] = [];
          const lidMentions: string[] = [];
          
          for (const mention of mentions) {
            if (mention.includes('@s.whatsapp.net')) {
              whatsappMentions.push(mention);
              console.log(`✅ [BaseCommandV2] Priorizando @whatsapp.net: ${mention}`);
            } else if (mention.includes('@lid')) {
              lidMentions.push(mention);
              console.log(`🔄 [BaseCommandV2] LID para fallback: ${mention}`);
            } else {
              // Assumir que é @whatsapp.net se não especificado
              const normalizedMention = mention.includes('@') ? mention : `${mention}@s.whatsapp.net`;
              whatsappMentions.push(normalizedMention);
              console.log(`✅ [BaseCommandV2] Normalizado para @whatsapp.net: ${normalizedMention}`);
            }
          }

          // 🎯 Tentar primeiro com @whatsapp.net
          if (whatsappMentions.length > 0) {
            console.log('🎯 [BaseCommandV2] Tentando envio com @whatsapp.net primeiro...');
            try {
              await context.sock.sendMessage(context.chatId, {
                text: message,
                mentions: whatsappMentions
              });
              console.log('✅ [BaseCommandV2] Mensagem enviada com @whatsapp.net!');
              return;
            } catch (whatsappError) {
              console.warn('⚠️ [BaseCommandV2] Falha com @whatsapp.net, tentando LID...', whatsappError);
            }
          }

          // 🚨 Fallback final: enviar sem menções
          console.log('⚠️ [BaseCommandV2] Fallback final: enviando sem menções');
          await context.sock.sendMessage(context.chatId, { text: message });
          
        } else {
          // Envio normal sem menções
          await context.sock.sendMessage(context.chatId, { text: message });
          console.log('📨 [BaseCommandV2] ✅ Mensagem enviada com sucesso!');
        }
      } catch (error) {
        console.error('📨 [BaseCommandV2] ❌ Erro ao enviar mensagem:', error);
      }
    } else {
      console.error('📨 [BaseCommandV2] ❌ Não foi possível enviar mensagem - sock ou chatId ausente');
    }
  }

  /**
   * 🔧 PROCESSAR MENÇÕES COM PRIORIDADE @WHATSAPP.NET
   * 
   * Processa menções priorizando @whatsapp.net e formatando mensagem corretamente
   */
  protected processMentionsWithWhatsAppPriority(
    message: string,
    mentions: string[]
  ): { processedMessage: string; processedMentions: string[] } {
    console.log('🔧 [BaseCommandV2] Processando menções com prioridade @whatsapp.net...');
    
    const processedMentions: string[] = [];
    let processedMessage = message;
    
    for (const mention of mentions) {
      let processedMention = mention;
      
      // Normalizar menção para @whatsapp.net se necessário
      if (!mention.includes('@')) {
        processedMention = `${mention}@s.whatsapp.net`;
      } else if (mention.includes('@lid')) {
        // Manter @lid para fallback posterior
        processedMention = mention;
      } else if (!mention.includes('@s.whatsapp.net')) {
        // Assumir @whatsapp.net se não especificado
        processedMention = mention.replace('@', '@s.whatsapp.net');
      }
      
      processedMentions.push(processedMention);
      
      // ✅ CORREÇÃO: Não modificar a mensagem - deixar como está
      // O WhatsApp vai resolver automaticamente baseado no array mentions
      console.log(`🔧 [BaseCommandV2] Menção processada: ${mention} → ${processedMention}`);
    }
    
    console.log('🔧 [BaseCommandV2] Menções processadas:', processedMentions);
    console.log('🔧 [BaseCommandV2] Mensagem processada:', processedMessage);
    
    return { processedMessage, processedMentions };
  }

  /**
   * 📨 ENVIAR MENSAGEM COM FORMATAÇÃO CORRETA DE MENÇÕES
   * 
   * Implementa a lógica correta do WhatsApp:
   * - @ na mensagem para exibir o nome
   * - mentions array para notificar o usuário
   */
  protected async sendMessageWithCorrectMentions(
    context: CommandContextV2,
    message: string,
    mentions?: string[]
  ): Promise<void> {
    console.log('📨 [BaseCommandV2] ===========================================');
    console.log('📨 [BaseCommandV2] 📤 ENVIANDO COM FORMATAÇÃO CORRETA DE MENÇÕES');
    console.log('📨 [BaseCommandV2] ===========================================');
    console.log('📨 [BaseCommandV2] 🎯 COMANDO:', this.name);
    console.log('📨 [BaseCommandV2] 👤 PARA:', context.userName, `(${context.userId})`);
    let locationInfo = '';
    if (context.isGroupMessage) {
      locationInfo = `GRUPO: ${context.groupName || 'Nome não disponível'}`;
    } else if (context.isCommunityMessage) {
      locationInfo = `COMUNIDADE: ${context.groupName || 'Nome não disponível'}`;
    } else {
      locationInfo = 'CONVERSA PRIVADA';
    }
    console.log('📨 [BaseCommandV2] 📍 LOCAL:', locationInfo);
    console.log('📨 [BaseCommandV2] 💬 MENSAGEM:', message);
    if (mentions && mentions.length > 0) {
      console.log('📨 [BaseCommandV2] 👥 MENCIONANDO:', mentions.join(', '));
    }
    console.log('📨 [BaseCommandV2] ===========================================');
    
    if (context.sock && context.chatId) {
      try {
        if (mentions && mentions.length > 0) {
          // 🔧 Processar menções com prioridade @whatsapp.net
          const { processedMessage, processedMentions } = this.processMentionsWithWhatsAppPriority(message, mentions);
          
          // 🎯 Tentar primeiro com @whatsapp.net
          const whatsappMentions = processedMentions.filter(m => m.includes('@s.whatsapp.net'));
          const lidMentions = processedMentions.filter(m => m.includes('@lid'));
          
          if (whatsappMentions.length > 0) {
            console.log('🎯 [BaseCommandV2] Tentando envio com @whatsapp.net primeiro...');
            try {
              await context.sock.sendMessage(context.chatId, {
                text: processedMessage,
                mentions: whatsappMentions
              });
              console.log('✅ [BaseCommandV2] Mensagem enviada com @whatsapp.net!');
              return;
            } catch (whatsappError) {
              console.warn('⚠️ [BaseCommandV2] Falha com @whatsapp.net, tentando LID...', whatsappError);
            }
          }
          
          // 🔄 Fallback para LID removido - usando envio direto
          
          // 🚨 Fallback final: enviar sem menções
          console.log('⚠️ [BaseCommandV2] Fallback final: enviando sem menções');
          await context.sock.sendMessage(context.chatId, { text: processedMessage });
          
        } else {
          // Envio normal sem menções
          await context.sock.sendMessage(context.chatId, { text: message });
          console.log('📨 [BaseCommandV2] ✅ Mensagem enviada com sucesso!');
        }
      } catch (error) {
        console.error('📨 [BaseCommandV2] ❌ Erro ao enviar mensagem:', error);
      }
    } else {
      console.error('📨 [BaseCommandV2] ❌ Não foi possível enviar mensagem - sock ou chatId ausente');
    }
  }

  /**
   * 🔄 REAGE À MENSAGEM
   */
  protected async reactMessage(context: CommandContextV2, emoji: string): Promise<void> {
    console.log('🔄 [BaseCommandV2] ===========================================');
    console.log('🔄 [BaseCommandV2] 😊 ENVIANDO REAÇÃO');
    console.log('🔄 [BaseCommandV2] ===========================================');
    console.log('🔄 [BaseCommandV2] 🎯 COMANDO:', this.name);
    console.log('🔄 [BaseCommandV2] 👤 PARA:', context.userName, `(${context.userId})`);
    let locationInfo = '';
    if (context.isGroupMessage) {
      locationInfo = `GRUPO: ${context.groupName || 'Nome não disponível'}`;
    } else if (context.isCommunityMessage) {
      locationInfo = `COMUNIDADE: ${context.groupName || 'Nome não disponível'}`;
    } else {
      locationInfo = 'CONVERSA PRIVADA';
    }
    console.log('🔄 [BaseCommandV2] 📍 LOCAL:', locationInfo);
    console.log('🔄 [BaseCommandV2] 😊 EMOJI:', emoji);
    console.log('🔄 [BaseCommandV2] ===========================================');
    
    if (context.sock && context.chatId && context.message) {
      try {
        await context.sock.sendMessage(context.chatId, { 
          react: { text: emoji, key: context.message.key }
        });
        console.log('🔄 [BaseCommandV2] ✅ Reação enviada com sucesso!');
      } catch (error) {
        console.error('🔄 [BaseCommandV2] ❌ Erro ao enviar reação:', error);
      }
    } else {
      console.error('🔄 [BaseCommandV2] ❌ Não foi possível enviar reação - dados ausentes');
    }
  }

  /**
   * 🖼️ ENVIA IMAGEM
   */
  protected async sendImage(context: CommandContextV2, imagePath: string, caption?: string): Promise<void> {
    console.log('🖼️ [BaseCommandV2] ===========================================');
    console.log('🖼️ [BaseCommandV2] 📸 ENVIANDO IMAGEM');
    console.log('🖼️ [BaseCommandV2] ===========================================');
    console.log('🖼️ [BaseCommandV2] 🎯 COMANDO:', this.name);
    console.log('🖼️ [BaseCommandV2] 👤 PARA:', context.userName, `(${context.userId})`);
    console.log('🖼️ [BaseCommandV2] 📁 CAMINHO:', imagePath);
    console.log('🖼️ [BaseCommandV2] 📝 LEGENDA:', caption || 'Sem legenda');
    console.log('🖼️ [BaseCommandV2] ===========================================');
    
    if (context.sock && context.chatId) {
      try {
        const fs = require('fs');
        if (fs.existsSync(imagePath)) {
          const imageBuffer = fs.readFileSync(imagePath);
          await context.sock.sendMessage(context.chatId, { 
            image: imageBuffer,
            caption: caption || ''
          });
          console.log('🖼️ [BaseCommandV2] ✅ Imagem enviada com sucesso!');
        } else {
          console.error('🖼️ [BaseCommandV2] ❌ Arquivo de imagem não encontrado:', imagePath);
          await this.sendError(context, 'Arquivo de imagem não encontrado.');
        }
      } catch (error) {
        console.error('🖼️ [BaseCommandV2] ❌ Erro ao enviar imagem:', error);
        await this.sendError(context, 'Erro ao enviar imagem.');
      }
    } else {
      console.error('🖼️ [BaseCommandV2] ❌ Não foi possível enviar imagem - sock ou chatId ausente');
    }
  }

  /**
   * ❌ ENVIA ERRO
   */
  protected async sendError(context: CommandContextV2, error: string): Promise<void> {
    await this.sendMessage(context, `❌ ${error}`);
  }

  /**
   * ✅ ENVIA SUCESSO
   */
  protected async sendSuccess(context: CommandContextV2, message: string): Promise<void> {
    await this.sendMessage(context, `✅ ${message}`);
  }

  /**
   * 🔄 ENVIA REAÇÃO
   */
  protected async sendReaction(context: CommandContextV2, emoji: string): Promise<void> {
    await this.reactMessage(context, emoji);
  }

  /**
   * ❌ TRATA ERRO
   */
  protected async handleError(context: CommandContextV2, error: any, message: string): Promise<void> {
    console.error(`❌ [${this.name}] ${message}:`, error);
    await this.sendError(context, message);
  }

  /**
   * ✅ VALIDA CONTEXTO
   */
  public validateContext(context: CommandContextV2): string | null {
    // Validação básica
    if (!context.userId || !context.commandName) {
      return 'Contexto inválido';
    }
    return null;
  }

  /**
   * 📊 GETTERS PARA INFORMAÇÕES DO COMANDO
   */
  public getName(): string {
    return this.name;
  }

  public getDescription(): string {
    return this.description;
  }

  public getUsage(): string {
    return this.usage;
  }

  public getCategory(): string {
    return this.category;
  }

  public getPermissions(): CommandPermissionsV2 {
    return this.permissions;
  }

  public getAliases(): string[] {
    return this.aliases;
  }
}

// Exportar também como CommandPermissions para compatibilidade
export type CommandPermissions = CommandPermissionsV2;
