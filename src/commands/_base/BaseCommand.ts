/**
 * 🎯 BASE COMMAND - CLASSE BASE PARA COMANDOS
 * 
 * Esta é uma classe base para compatibilidade com comandos V2 legacy.
 * Mantém a estrutura antiga de permissões e contexto.
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🎯 CONTEXTO DE EXECUÇÃO DO COMANDO (Legacy)
 */
export interface CommandContext {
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
  isReply: boolean;
  replyToMessageId?: string;
  
  // Dados do bot
  botLevel: 'member' | 'admin' | 'owner';
  
  // Propriedades legacy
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
 * 🔒 PERMISSÕES DO COMANDO (Legacy)
 */
export interface CommandPermissions {
  level: 'member' | 'admin' | 'owner';
  requiresGroup: boolean;
  requiresUserAdmin: boolean;
  requiresBotAdmin: boolean;
  cooldown: number;
}

/**
 * 🎮 RESULTADO DA EXECUÇÃO DO COMANDO (Legacy)
 */
export interface CommandResult {
  success: boolean;
  message?: string;
  error?: string;
  executionTime: number;
  data?: any;
}

/**
 * 🎯 BASE COMMAND - CLASSE ABSTRATA LEGACY
 */
@injectable()
export abstract class BaseCommand {
  // Serviços injetados
  protected groupService: GroupServiceV2;
  protected memberService: MemberServiceV2;
  protected messageService: MessageServiceV2;
  protected commandLogService: CommandLogServiceV2;
  protected statsService: StatsServiceV2;
  protected performanceMonitor: PerformanceMonitor;

  // Propriedades do comando
  protected abstract readonly name: string;
  protected abstract readonly description: string;
  protected abstract readonly usage: string;
  protected abstract readonly category: string;
  protected abstract readonly permissions: CommandPermissions;
  protected abstract readonly aliases: string[];

  // Propriedades legacy
  public readonly enabled: boolean = true;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor
  ) {
    this.groupService = groupService;
    this.memberService = memberService;
    this.messageService = messageService;
    this.commandLogService = commandLogService;
    this.statsService = statsService;
    this.performanceMonitor = performanceMonitor;
  }

        /**
         * 🚀 EXECUTA O COMANDO
         */
        public abstract execute(context: CommandContext): Promise<CommandResult | void>;

        /**
         * 🚀 EXECUTA O COMANDO (alias para compatibilidade)
         */
        public async executeCommand(context: CommandContext): Promise<CommandResult | void> {
            return this.execute(context);
        }

        /**
         * 🔄 CONVERTE CONTEXTO (placeholder)
         */
        public convertContext(context: any): CommandContext {
            return context;
        }

        /**
         * 📝 LOG EXECUÇÃO (placeholder)
         */
        public async logExecution(context: CommandContext, result: any, executionTime: number, success: boolean): Promise<void> {
            console.log(`📝 [${this.name}] Execução logada:`, { result, executionTime, success });
        }

        /**
         * 🔒 VERIFICA NÍVEL REQUERIDO (placeholder)
         */
        public hasRequiredLevel(context: CommandContext): boolean {
            return true;
        }

  /**
   * 📨 ENVIA MENSAGEM
   */
  protected async sendMessage(context: CommandContext, message: string): Promise<void> {
    console.log(`📨 [${this.name}] Enviando mensagem: ${message}`);
  }

  /**
   * 🔄 REAGE À MENSAGEM
   */
  protected async reactMessage(context: CommandContext, emoji: string): Promise<void> {
    console.log(`🔄 [${this.name}] Reagindo com: ${emoji}`);
  }

  /**
   * ❌ ENVIA ERRO
   */
  protected async sendError(context: CommandContext, error: string): Promise<void> {
    await this.sendMessage(context, `❌ ${error}`);
  }

  /**
   * ✅ ENVIA SUCESSO
   */
  protected async sendSuccess(context: CommandContext, message: string): Promise<void> {
    await this.sendMessage(context, `✅ ${message}`);
  }

  /**
   * 🔄 ENVIA REAÇÃO
   */
  protected async sendReaction(context: CommandContext, emoji: string): Promise<void> {
    await this.reactMessage(context, emoji);
  }

  /**
   * ❌ TRATA ERRO
   */
  protected async handleError(context: CommandContext, error: any, message: string): Promise<void> {
    console.error(`❌ [${this.name}] ${message}:`, error);
  }

  /**
   * ✅ VALIDA CONTEXTO
   */
  public validateContext(context: CommandContext): string | null {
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

  public getPermissions(): CommandPermissions {
    return this.permissions;
  }

  public getAliases(): string[] {
    return this.aliases;
  }
}
