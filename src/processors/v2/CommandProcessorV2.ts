/**
 * ⚙️ COMMAND PROCESSOR V2 - PROCESSADOR DE COMANDOS
 * 
 * Processador especializado para comandos com prefixo !.
 * Versão V2 com melhor performance, validação e funcionalidades.
 * 
 * @author Wellington
 * @version 2.0.0
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { CommandManagerV2 } from '@/core/v2/CommandManagerV2';
// import { PermissionManagerV2 } from '@/core/v2/PermissionManagerV2'; // TODO: Implementar
// import { CooldownManagerV2 } from '@/core/v2/CooldownManagerV2'; // TODO: Implementar
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { MessageContextV2 } from '@/core/v2/MessageHandlerV2';
import { CommandContextV2 } from '@/core/BaseCommandV2';

/**
 * 📊 ESTATÍSTICAS DE COMANDO
 */
interface CommandStats {
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  averageExecutionTime: number;
  lastExecution: Date;
  errorRate: number;
}

@injectable()
export class CommandProcessorV2 {
  private commandStats: Map<string, CommandStats> = new Map();
  private executionHistory: Array<{
    commandName: string;
    userId: string;
    groupId?: string;
    success: boolean;
    executionTime: number;
    timestamp: Date;
  }> = [];

  constructor(
    @inject(TYPES.CommandManagerV2) private commandManager: CommandManagerV2,
    // @inject(TYPES.PermissionManagerV2) private permissionManager: PermissionManagerV2, // TODO: Implementar
    // @inject(TYPES.CooldownManagerV2) private cooldownManager: CooldownManagerV2, // TODO: Implementar
    @inject(TYPES.CommandLogServiceV2) private commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) private statsService: StatsServiceV2
  ) {}

  /**
   * 🔄 Converte MessageContextV2 para CommandContextV2
   */
  private convertToCommandContext(context: MessageContextV2): CommandContextV2 {
    return {
      // Dados do usuário
      userId: context.userId,
      userName: context.userName,
      userJid: context.userJid,
      userLevel: context.userLevel,

      // Dados do grupo
      groupId: context.groupId,
      groupName: context.groupName,
      groupJid: context.groupId,

      // Dados da mensagem
      messageId: context.messageId,
      messageContent: context.messageContent,
      messageType: context.messageType,
      timestamp: context.timestamp,

      // Dados do comando
      commandName: context.commandName || '',
      commandArgs: context.commandArgs || [],
      commandCategory: context.commandCategory || '',

      // Contexto adicional
      isGroupMessage: context.isGroupMessage,
      isPrivateMessage: context.isPrivateMessage,
      isCommunityMessage: context.isCommunityMessage,
      isReply: context.isReply,
      replyToMessageId: context.replyToMessageId,

      // Dados do bot
      botLevel: context.botLevel,

      // Propriedades legacy para compatibilidade
      isGroup: context.isGroupMessage,
      args: context.commandArgs || [],
      sock: context.sock,
      senderJid: context.from,
      chatId: context.to,
      message: context.message,
      messageInfo: context.message,
      hasMedia: context.hasMedia,
      mediaType: context.mediaType,
      text: context.messageContent,

      // Metadados
      metadata: {
        platform: context.metadata.platform,
        version: context.metadata.version,
        source: 'command_execution',
        sessionId: context.metadata.sessionId,
        requestId: context.metadata.requestId
      }
    };
  }

  /**
   * ⚙️ Processa comando
   */
  async processCommand(context: MessageContextV2): Promise<void> {
    // Converter MessageContextV2 para CommandContextV2
    const commandContext = this.convertToCommandContext(context);
    const startTime = Date.now();
    
    try {
      const { commandName, userId, groupId, userName, isGroupMessage, groupName } = commandContext;

      console.log('⚙️ [CommandProcessorV2] ===========================================');
      console.log('⚙️ [CommandProcessorV2] 🎯 EXECUTANDO COMANDO');
      console.log('⚙️ [CommandProcessorV2] ===========================================');
      console.log('⚙️ [CommandProcessorV2] 🎯 COMANDO:', commandName);
      console.log('⚙️ [CommandProcessorV2] 👤 USUÁRIO:', userName, `(${userId})`);
      let locationInfo = '';
      if (isGroupMessage) {
        locationInfo = `GRUPO: ${groupName || 'Nome não disponível'}`;
      } else if (commandContext.isCommunityMessage) {
        locationInfo = `COMUNIDADE: ${groupName || 'Nome não disponível'}`;
      } else {
        locationInfo = 'CONVERSA PRIVADA';
      }
      console.log('⚙️ [CommandProcessorV2] 📍 LOCAL:', locationInfo);
      console.log('⚙️ [CommandProcessorV2] ⏰ TIMESTAMP:', new Date().toISOString());
      console.log('⚙️ [CommandProcessorV2] ===========================================');

      // 1. Buscar comando
      console.log(`🔍 [CommandProcessorV2] Buscando comando: "${commandName}"`);
      const command = this.commandManager.getCommand(commandName!);
      console.log(`🔍 [CommandProcessorV2] Comando encontrado:`, !!command);
      if (command) {
        console.log(`🔍 [CommandProcessorV2] Nome do comando:`, command.name || 'Sem nome');
        console.log(`🔍 [CommandProcessorV2] Aliases do comando:`, command.aliases || 'Sem aliases');
      }
      
      if (!command) {
        console.log(`❌ [CommandProcessorV2] Comando "${commandName}" não encontrado!`);
        await this.handleUnknownCommand(commandContext);
        return;
      }

      // 2. Verificar permissões
      const hasPermission = this.checkCommandPermissions(command, commandContext);
      if (!hasPermission) {
        await this.handlePermissionDenied(commandContext);
        return;
      }

      // 3. Verificar cooldown - DESABILITADO PARA EXECUÇÃO LIVRE
      // 🚀 COOLDOWN COMPLETAMENTE REMOVIDO - COMANDOS PODEM SER EXECUTADOS LIVREMENTE
      const canExecute = true; // Sempre permitir execução
      console.log('🚀 [CommandProcessorV2] ⚡ EXECUÇÃO LIVRE ATIVADA - SEM COOLDOWN');

      // 4. Executar comando
      console.log('⚙️ [CommandProcessorV2] 🚀 Iniciando execução do comando...');
      const success = await this.executeCommand(command, commandContext);
      
      const executionTime = Date.now() - startTime;
      
      console.log('⚙️ [CommandProcessorV2] ===========================================');
      console.log('⚙️ [CommandProcessorV2] ✅ RESULTADO DA EXECUÇÃO');
      console.log('⚙️ [CommandProcessorV2] ===========================================');
      console.log('⚙️ [CommandProcessorV2] 🎯 COMANDO:', commandName);
      console.log('⚙️ [CommandProcessorV2] ✅ SUCESSO:', success ? 'SIM' : 'NÃO');
      console.log('⚙️ [CommandProcessorV2] ⏱️ TEMPO:', executionTime + 'ms');
      console.log('⚙️ [CommandProcessorV2] ===========================================');

      // 5. Registrar uso
      // await this.registerCommandUsage(command, commandContext, success, Date.now() - startTime); // TODO: Corrigir tipos

      // 6. Atualizar estatísticas
      this.updateCommandStats(commandName!, success, Date.now() - startTime);

    } catch (error) {
      console.error('❌ [CommandProcessorV2] Erro ao processar comando:', error);
      // await this.handleCommandError(commandContext, error); // TODO: Corrigir tipos
    }
  }

  /**
   * ⚙️ Executa comando
   */
  private async executeCommand(command: any, context: CommandContextV2): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      console.log(`🚀 [CommandProcessorV2] Executando comando: ${command.name}`);

      // Executar comando
      await command.execute(context);
      
      const executionTime = Date.now() - startTime;
      console.log(`✅ [CommandProcessorV2] Comando ${command.name} executado com sucesso em ${executionTime}ms`);
      
      return true;
      
    } catch (error) {
      const executionTime = Date.now() - startTime;
      console.error(`❌ [CommandProcessorV2] Erro ao executar comando ${command.name} em ${executionTime}ms:`, error);
      
      // Tentar executar handler de erro do comando
      if (command.handleError) {
        try {
          await command.handleError(context, error);
        } catch (errorHandlerError) {
          console.error('❌ [CommandProcessorV2] Erro no handler de erro do comando:', errorHandlerError);
        }
      }
      
      return false;
    }
  }

  /**
   * 🔒 Verifica permissões do comando
   */
  private checkCommandPermissions(command: any, context: CommandContextV2): boolean {
    try {
      // Se o comando não tem permissões definidas, permitir
      if (!command.permissions) {
        return true;
      }

      const { permissions } = command;
      const { userLevel, isGroupMessage, groupId } = context;

      // Verificar nível do usuário
      if (permissions.level === 'admin' && userLevel !== 'admin' && userLevel !== 'owner') {
        console.log(`🔒 [CommandProcessorV2] Nível insuficiente para comando ${command.name}. Requerido: admin, Atual: ${userLevel}`);
        return false;
      }

      if (permissions.level === 'owner' && userLevel !== 'owner') {
        console.log(`🔒 [CommandProcessorV2] Nível insuficiente para comando ${command.name}. Requerido: owner, Atual: ${userLevel}`);
        return false;
      }

      // Verificar se requer grupo
      if (permissions.requiresGroup && !isGroupMessage) {
        console.log(`🔒 [CommandProcessorV2] Comando ${command.name} requer grupo`);
        return false;
      }

      // Verificar se requer admin de grupo (para comandos de grupo)
      if (permissions.requiresUserAdmin && isGroupMessage) {
        if (userLevel !== 'admin' && userLevel !== 'owner') {
          console.log(`🔒 [CommandProcessorV2] Comando ${command.name} requer admin de grupo. Atual: ${userLevel}`);
          return false;
        }
      }

      // Verificar se requer bot admin (para comandos que precisam de permissões do bot)
      if (permissions.requiresBotAdmin && isGroupMessage) {
        // Para comandos que precisam que o bot seja admin, verificamos se o usuário é admin/owner
        // O bot precisa ser admin para executar a ação, mas o usuário também precisa ter permissão
        if (userLevel !== 'admin' && userLevel !== 'owner') {
          console.log(`🔒 [CommandProcessorV2] Comando ${command.name} requer permissões de admin. Atual: ${userLevel}`);
          return false;
        }
      }

      // Log detalhado das verificações de permissão
      console.log(`🔒 [CommandProcessorV2] Verificação de permissões para ${command.name}:`, {
        userLevel,
        requiredLevel: permissions.level,
        isGroupMessage,
        requiresUserAdmin: permissions.requiresUserAdmin,
        requiresBotAdmin: permissions.requiresBotAdmin,
        hasPermission: true
      });

      return true;

    } catch (error) {
      console.error('❌ [CommandProcessorV2] Erro ao verificar permissões:', error);
      return false;
    }
  }

  /**
   * ❓ Trata comando desconhecido
   */
  private async handleUnknownCommand(context: CommandContextV2): Promise<void> {
    try {
      const { commandName, isGroupMessage } = context;

      console.log(`❓ [CommandProcessorV2] Comando desconhecido: ${commandName}`);

      // Enviar mensagem de comando não encontrado
      const message = isGroupMessage 
        ? `❓ *Comando não encontrado*\n\nO comando \`!${commandName}\` não existe.\n\nDigite \`!menu\` para ver todos os comandos disponíveis.`
        : `❓ *Comando não encontrado*\n\nO comando \`!${commandName}\` não existe.\n\nDigite \`!menu\` para ver todos os comandos disponíveis.`;

      // Enviar mensagem
      if (context.sock && context.chatId) {
        await context.sock.sendMessage(context.chatId, { text: message });
        console.log(`📨 [CommandProcessorV2] Mensagem enviada: ${message}`);
      } else {
        console.log(`⚠️ [CommandProcessorV2] Não foi possível enviar mensagem - sock ou chatId ausente`);
      }

    } catch (error) {
      console.error('❌ [CommandProcessorV2] Erro ao tratar comando desconhecido:', error);
    }
  }

  /**
   * 🚫 Trata permissão negada
   */
  private async handlePermissionDenied(context: CommandContextV2): Promise<void> {
    try {
      const { commandName, userLevel, isGroupMessage } = context;

      console.log(`🚫 [CommandProcessorV2] Permissão negada para comando: ${commandName}`);

      const message = isGroupMessage
        ? `🚫 *Permissão negada*\n\nVocê não tem permissão para usar o comando \`!${commandName}\`.\n\nSeu nível: \`${userLevel}\`\n\nEntre em contato com um administrador se acredita que isso é um erro.`
        : `🚫 *Permissão negada*\n\nVocê não tem permissão para usar o comando \`!${commandName}\`.\n\nSeu nível: \`${userLevel}\``;

      // Enviar mensagem
      if (context.sock && context.chatId) {
        await context.sock.sendMessage(context.chatId, { text: message });
        console.log(`📨 [CommandProcessorV2] Mensagem enviada: ${message}`);
      } else {
        console.log(`⚠️ [CommandProcessorV2] Não foi possível enviar mensagem - sock ou chatId ausente`);
      }

    } catch (error) {
      console.error('❌ [CommandProcessorV2] Erro ao tratar permissão negada:', error);
    }
  }

  /**
   * ⏰ Trata cooldown ativo
   */
  private async handleCooldownActive(context: CommandContextV2): Promise<void> {
    try {
      const { commandName } = context;

      console.log(`⏰ [CommandProcessorV2] Cooldown ativo para comando: ${commandName}`);

      const message = `⏰ *Cooldown ativo*\n\nO comando \`!${commandName}\` está em cooldown.\n\nAguarde alguns segundos antes de tentar novamente.`;

      // Enviar mensagem (implementar envio)
      console.log(`📨 [CommandProcessorV2] Enviando mensagem: ${message}`);

    } catch (error) {
      console.error('❌ [CommandProcessorV2] Erro ao tratar cooldown ativo:', error);
    }
  }

  /**
   * ❌ Trata erro de comando
   */
  private async handleCommandError(context: MessageContextV2, error: any): Promise<void> {
    try {
      const { commandName, isGroupMessage } = context;

      console.error(`❌ [CommandProcessorV2] Erro no comando ${commandName}:`, error);

      const message = isGroupMessage
        ? `❌ *Erro interno*\n\nOcorreu um erro ao executar o comando \`!${commandName}\`.\n\nTente novamente em alguns instantes.`
        : `❌ *Erro interno*\n\nOcorreu um erro ao executar o comando \`!${commandName}\`.\n\nTente novamente em alguns instantes.`;

      // Enviar mensagem (implementar envio)
      console.log(`📨 [CommandProcessorV2] Enviando mensagem: ${message}`);

    } catch (errorHandler) {
      console.error('❌ [CommandProcessorV2] Erro no handler de erro:', errorHandler);
    }
  }

  /**
   * 📝 Registra uso do comando
   */
  private async registerCommandUsage(
    command: any, 
    context: MessageContextV2, 
    success: boolean, 
    executionTime: number
  ): Promise<void> {
    try {
      const { commandName, userId, groupId, commandArgs } = context;

      // Registrar no log de comandos
      await this.commandLogService.logCommand({
        commandName,
        userId,
        groupId,
        commandArgs: commandArgs || [],
        success,
        executionTime,
        timestamp: new Date()
      });

      // Registrar no histórico de execução
      this.executionHistory.push({
        commandName: commandName!,
        userId,
        groupId,
        success,
        executionTime,
        timestamp: new Date()
      });

      // Manter apenas os últimos 1000 registros
      if (this.executionHistory.length > 1000) {
        this.executionHistory = this.executionHistory.slice(-1000);
      }

      // Atualizar estatísticas
      await this.statsService.updateCommandStats(commandName!, success, executionTime);

    } catch (error) {
      console.error('❌ [CommandProcessorV2] Erro ao registrar uso do comando:', error);
    }
  }

  /**
   * 📊 Atualiza estatísticas do comando
   */
  private updateCommandStats(commandName: string, success: boolean, executionTime: number): void {
    try {
      const stats = this.commandStats.get(commandName) || {
        totalExecutions: 0,
        successfulExecutions: 0,
        failedExecutions: 0,
        averageExecutionTime: 0,
        lastExecution: new Date(),
        errorRate: 0
      };

      stats.totalExecutions++;
      if (success) {
        stats.successfulExecutions++;
      } else {
        stats.failedExecutions++;
      }

      // Calcular tempo médio de execução
      stats.averageExecutionTime = 
        (stats.averageExecutionTime * (stats.totalExecutions - 1) + executionTime) / stats.totalExecutions;

      stats.lastExecution = new Date();
      stats.errorRate = (stats.failedExecutions / stats.totalExecutions) * 100;

      this.commandStats.set(commandName, stats);

    } catch (error) {
      console.error('❌ [CommandProcessorV2] Erro ao atualizar estatísticas:', error);
    }
  }

  /**
   * 📊 Obtém estatísticas de comando
   */
  getCommandStats(commandName?: string): CommandStats | Map<string, CommandStats> {
    if (commandName) {
      return this.commandStats.get(commandName) || {
        totalExecutions: 0,
        successfulExecutions: 0,
        failedExecutions: 0,
        averageExecutionTime: 0,
        lastExecution: new Date(),
        errorRate: 0
      };
    }
    return this.commandStats;
  }

  /**
   * 📈 Obtém histórico de execução
   */
  getExecutionHistory(limit: number = 100): Array<{
    commandName: string;
    userId: string;
    groupId?: string;
    success: boolean;
    executionTime: number;
    timestamp: Date;
  }> {
    return this.executionHistory.slice(-limit);
  }

  /**
   * 🔄 Limpa estatísticas
   */
  clearStats(): void {
    this.commandStats.clear();
    this.executionHistory = [];
    console.log('🔄 [CommandProcessorV2] Estatísticas limpas');
  }
}
