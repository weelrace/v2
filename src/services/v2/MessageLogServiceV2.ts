import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MessageContextV2 } from '@/core/v2/MessageHandlerV2';

/**
 * 📝 MESSAGE LOG SERVICE V2
 * 
 * Serviço para log e persistência de informações de mensagens.
 * Salva dados importantes para auditoria e estatísticas.
 * 
 * @author Wellington
 * @version 2.0.0
 */

export interface MessageLogEntry {
  id: string;
  messageId: string;
  timestamp: Date;
  
  // Dados do usuário
  userId: string;
  userName: string;
  userJid: string;
  userLevel: string;
  
  // Dados do grupo/conversa
  isGroupMessage: boolean;
  isCommunityMessage: boolean;
  groupId?: string;
  groupName?: string;
  chatId: string;
  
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
  
  // Metadados
  processingTime?: number;
  success: boolean;
  error?: string;
}

@injectable()
export class MessageLogServiceV2 {
  private messageLogs: MessageLogEntry[] = [];
  private readonly MAX_LOGS = 1000; // Manter apenas os últimos 1000 logs em memória

  constructor() {}

  /**
   * 📝 Registra uma mensagem processada
   */
  async logMessage(context: MessageContextV2, success: boolean, processingTime?: number, error?: string): Promise<void> {
    try {
      const logEntry: MessageLogEntry = {
        id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        messageId: context.messageId,
        timestamp: context.timestamp,
        
        // Dados do usuário
        userId: context.userId,
        userName: context.userName,
        userJid: context.userJid,
        userLevel: context.userLevel,
        
        // Dados do grupo/conversa
        isGroupMessage: context.isGroupMessage,
        isCommunityMessage: context.isCommunityMessage,
        groupId: context.groupId,
        groupName: context.groupName,
        chatId: context.to,
        
        // Dados da mensagem
        messageType: context.messageType,
        messageContent: context.messageContent,
        hasMedia: context.hasMedia,
        mediaType: context.mediaType,
        
        // Dados do comando
        isCommand: context.isCommand,
        commandName: context.commandName,
        commandArgs: context.commandArgs,
        commandCategory: context.commandCategory,
        
        // Metadados
        processingTime,
        success,
        error
      };

      // Adicionar ao log
      this.messageLogs.push(logEntry);

      // Manter apenas os logs mais recentes
      if (this.messageLogs.length > this.MAX_LOGS) {
        this.messageLogs = this.messageLogs.slice(-this.MAX_LOGS);
      }

      console.log('📝 [MessageLogServiceV2] ===========================================');
      console.log('📝 [MessageLogServiceV2] 📋 MENSAGEM REGISTRADA');
      console.log('📝 [MessageLogServiceV2] ===========================================');
      console.log('📝 [MessageLogServiceV2] 🆔 ID:', logEntry.id);
      console.log('📝 [MessageLogServiceV2] 👤 USUÁRIO:', logEntry.userName, `(${logEntry.userId})`);
      let locationInfo = '';
      if (logEntry.isGroupMessage) {
        locationInfo = `GRUPO: ${logEntry.groupName || 'Nome não disponível'}`;
      } else if (logEntry.isCommunityMessage) {
        locationInfo = `COMUNIDADE: ${logEntry.groupName || 'Nome não disponível'}`;
      } else {
        locationInfo = 'CONVERSA PRIVADA';
      }
      console.log('📝 [MessageLogServiceV2] 📍 LOCAL:', locationInfo);
      console.log('📝 [MessageLogServiceV2] ⚙️ COMANDO:', logEntry.isCommand ? logEntry.commandName : 'NÃO');
      console.log('📝 [MessageLogServiceV2] ✅ SUCESSO:', success ? 'SIM' : 'NÃO');
      console.log('📝 [MessageLogServiceV2] ⏱️ TEMPO:', processingTime ? `${processingTime}ms` : 'N/A');
      console.log('📝 [MessageLogServiceV2] ===========================================');

    } catch (error) {
      console.error('❌ [MessageLogServiceV2] Erro ao registrar mensagem:', error);
    }
  }

  /**
   * 📊 Obtém estatísticas dos logs
   */
  getStats(): {
    totalMessages: number;
    totalCommands: number;
    successfulCommands: number;
    failedCommands: number;
    groupMessages: number;
    privateMessages: number;
    averageProcessingTime: number;
  } {
    const totalMessages = this.messageLogs.length;
    const commandLogs = this.messageLogs.filter(log => log.isCommand);
    const totalCommands = commandLogs.length;
    const successfulCommands = commandLogs.filter(log => log.success).length;
    const failedCommands = totalCommands - successfulCommands;
    const groupMessages = this.messageLogs.filter(log => log.isGroupMessage).length;
    const privateMessages = totalMessages - groupMessages;
    
    const processingTimes = this.messageLogs.filter(log => log.processingTime).map(log => log.processingTime!);
    const averageProcessingTime = processingTimes.length > 0 
      ? processingTimes.reduce((sum, time) => sum + time, 0) / processingTimes.length 
      : 0;

    return {
      totalMessages,
      totalCommands,
      successfulCommands,
      failedCommands,
      groupMessages,
      privateMessages,
      averageProcessingTime: Math.round(averageProcessingTime)
    };
  }

  /**
   * 📋 Obtém logs recentes
   */
  getRecentLogs(limit: number = 10): MessageLogEntry[] {
    return this.messageLogs.slice(-limit).reverse();
  }

  /**
   * 🔍 Busca logs por critérios
   */
  searchLogs(criteria: {
    userId?: string;
    groupId?: string;
    commandName?: string;
    isCommand?: boolean;
    success?: boolean;
    startDate?: Date;
    endDate?: Date;
  }): MessageLogEntry[] {
    return this.messageLogs.filter(log => {
      if (criteria.userId && log.userId !== criteria.userId) return false;
      if (criteria.groupId && log.groupId !== criteria.groupId) return false;
      if (criteria.commandName && log.commandName !== criteria.commandName) return false;
      if (criteria.isCommand !== undefined && log.isCommand !== criteria.isCommand) return false;
      if (criteria.success !== undefined && log.success !== criteria.success) return false;
      if (criteria.startDate && log.timestamp < criteria.startDate) return false;
      if (criteria.endDate && log.timestamp > criteria.endDate) return false;
      return true;
    });
  }
}
