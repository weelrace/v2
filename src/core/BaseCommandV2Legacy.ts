/**
 * 🎯 BASE COMMAND V2 LEGACY
 * 
 * Classe base para comandos V2 que ainda usam a estrutura antiga de permissões.
 * Esta classe é um adaptador para compatibilidade.
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { convertOldPermissions } from './CommandPermissionAdapter';

/**
 * 🎯 CONTEXTO DE EXECUÇÃO DO COMANDO (Legacy)
 */
export interface CommandContextLegacy {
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
export interface CommandPermissionsLegacy {
  level: 'member' | 'admin' | 'owner';
  requiresGroup: boolean;
  requiresUserAdmin: boolean;
  requiresBotAdmin: boolean;
  cooldown: number;
}

/**
 * 🎯 COMANDO BASE V2 LEGACY - CLASSE ABSTRATA
 * 
 * Todos os comandos V2 legacy devem herdar desta classe para garantir
 * compatibilidade com a estrutura antiga.
 */
@injectable()
export abstract class BaseCommandV2Legacy {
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
  protected abstract readonly permissions: CommandPermissionsLegacy;
  protected abstract readonly aliases: string[];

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
  public async execute(context: CommandContextLegacy): Promise<any> {
    const startTime = Date.now();
    
    try {
      // Converter contexto legacy para novo formato
      const newContext = this.convertContext(context);
      
      // Executar comando
      const result = await this.executeCommand(newContext);
      
      // Log da execução
      await this.logExecution(newContext, result, Date.now() - startTime, true);
      
      return {
        success: true,
        message: result.message || result,
        executionTime: Date.now() - startTime,
        data: result.data
      };

    } catch (error) {
      const executionTime = Date.now() - startTime;
      
      // Log do erro
      console.error(`❌ [${this.name}] Erro na execução:`, error);
      
      return {
        success: false,
        error: (error as Error).message,
        executionTime
      };
    }
  }

  /**
   * 🎯 EXECUTA O COMANDO ESPECÍFICO
   * 
   * Método abstrato que deve ser implementado por cada comando.
   */
  protected abstract executeCommand(context: CommandContextLegacy): Promise<{
    message?: string;
    data?: any;
    cacheHit?: boolean;
    databaseQueries?: number;
    apiCalls?: number;
  }>;

  /**
   * 🔄 Converte contexto legacy para novo formato
   */
  private convertContext(context: CommandContextLegacy): any {
    return {
      ...context,
      // Adicionar propriedades necessárias
      enabled: true
    };
  }

  /**
   * 📝 Log da execução
   */
  private async logExecution(context: CommandContextLegacy, result: any, executionTime: number, success: boolean): Promise<void> {
    try {
      await this.commandLogService.createLog({
        command: this.name,
        invoker: context.userId,
        groupId: context.groupId,
        args: context.commandArgs,
        success,
        executionTime,
        timestamp: new Date(),
        category: this.category
      });
    } catch (error) {
      console.error('❌ [BaseCommandV2Legacy] Erro ao logar execução:', error);
    }
  }

  /**
   * 📨 ENVIA MENSAGEM
   */
  protected async sendMessage(context: CommandContextLegacy, message: string): Promise<void> {
    console.log(`📨 [${this.name}] Enviando mensagem: ${message}`);
  }

  /**
   * 🔧 MÉTODOS AUXILIARES
   */

  protected hasRequiredLevel(userLevel: string, requiredLevel: string): boolean {
    const levels = { member: 1, admin: 2, owner: 3 };
    return levels[userLevel as keyof typeof levels] >= levels[requiredLevel as keyof typeof levels];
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

  public getPermissions(): CommandPermissionsLegacy {
    return this.permissions;
  }

  public getAliases(): string[] {
    return this.aliases;
  }
}
