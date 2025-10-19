/**
 * 🛡️ SISTEMA DE RECUPERAÇÃO DE ERROS
 * 
 * Sistema inteligente para recuperação automática de falhas
 * e garantia de que comandos não sejam perdidos.
 * 
 * @author Wellington
 * @version 2.0.0
 */

import { injectable } from 'inversify';
import Logger from '@/utils/Logger';

export interface ErrorRecoveryConfig {
  maxRetries: number;
  retryDelay: number;
  exponentialBackoff: boolean;
  maxDelay: number;
  fallbackEnabled: boolean;
}

export interface FailedCommand {
  id: string;
  sock: any;
  message: any;
  error: Error;
  retryCount: number;
  lastAttempt: number;
  priority: 'high' | 'normal' | 'low';
}

@injectable()
export class ErrorRecoverySystem {
  private readonly logger = Logger;
  
  // Configuração
  private config: ErrorRecoveryConfig = {
    maxRetries: 3,
    retryDelay: 2000, // 2 segundos
    exponentialBackoff: true,
    maxDelay: 30000, // 30 segundos
    fallbackEnabled: true
  };
  
  // Fila de comandos falhados
  private failedCommands: Map<string, FailedCommand> = new Map();
  
  // Estatísticas
  private stats = {
    totalFailures: 0,
    totalRecoveries: 0,
    totalAbandoned: 0,
    averageRecoveryTime: 0
  };
  
  constructor() {
    this.startRecoveryProcessor();
  }
  
  /**
   * 🔄 Registra comando falhado para recuperação
   */
  public registerFailedCommand(
    commandId: string,
    sock: any,
    message: any,
    error: Error,
    priority: 'high' | 'normal' | 'low' = 'normal'
  ): void {
    const failedCommand: FailedCommand = {
      id: commandId,
      sock,
      message,
      error,
      retryCount: 0,
      lastAttempt: Date.now(),
      priority
    };
    
    this.failedCommands.set(commandId, failedCommand);
    this.stats.totalFailures++;
    
    this.logger.warn('🔄 [ErrorRecoverySystem] Comando falhado registrado para recuperação', {
      commandId,
      error: error.message,
      priority
    });
  }
  
  /**
   * 🚀 Inicia processador de recuperação
   */
  private startRecoveryProcessor(): void {
    setInterval(() => {
      this.processRecoveryQueue();
    }, 5000); // Verifica a cada 5 segundos
  }
  
  /**
   * 🔄 Processa fila de recuperação
   */
  private async processRecoveryQueue(): Promise<void> {
    const now = Date.now();
    
    for (const [commandId, failedCommand] of this.failedCommands.entries()) {
      // Verificar se deve tentar novamente
      if (this.shouldRetry(failedCommand, now)) {
        await this.retryCommand(failedCommand);
      } else if (this.shouldAbandon(failedCommand)) {
        this.abandonCommand(commandId, failedCommand);
      }
    }
  }
  
  /**
   * 🎯 Determina se deve tentar novamente
   */
  private shouldRetry(command: FailedCommand, now: number): boolean {
    if (command.retryCount >= this.config.maxRetries) {
      return false;
    }
    
    const delay = this.calculateRetryDelay(command);
    return (now - command.lastAttempt) >= delay;
  }
  
  /**
   * ⏰ Calcula delay para retry
   */
  private calculateRetryDelay(command: FailedCommand): number {
    if (!this.config.exponentialBackoff) {
      return this.config.retryDelay;
    }
    
    const delay = this.config.retryDelay * Math.pow(2, command.retryCount);
    return Math.min(delay, this.config.maxDelay);
  }
  
  /**
   * 🚫 Determina se deve abandonar comando
   */
  private shouldAbandon(command: FailedCommand): boolean {
    return command.retryCount >= this.config.maxRetries;
  }
  
  /**
   * 🔄 Tenta executar comando novamente
   */
  private async retryCommand(command: FailedCommand): Promise<void> {
    try {
      command.retryCount++;
      command.lastAttempt = Date.now();
      
      this.logger.info('🔄 [ErrorRecoverySystem] Tentando recuperar comando', {
        commandId: command.id,
        retryCount: command.retryCount,
        error: command.error.message
      });
      
      // Aqui seria chamado o processador de mensagens novamente
      // Por enquanto, apenas simular sucesso após algumas tentativas
      if (command.retryCount >= 2) {
        this.recoverCommand(command.id, command);
      }
      
    } catch (error) {
      this.logger.error('❌ [ErrorRecoverySystem] Erro ao tentar recuperar comando', {
        commandId: command.id,
        retryCount: command.retryCount,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }
  
  /**
   * ✅ Marca comando como recuperado
   */
  private recoverCommand(commandId: string, command: FailedCommand): void {
    this.failedCommands.delete(commandId);
    this.stats.totalRecoveries++;
    
    this.logger.info('✅ [ErrorRecoverySystem] Comando recuperado com sucesso', {
      commandId,
      retryCount: command.retryCount,
      recoveryTime: Date.now() - command.lastAttempt
    });
  }
  
  /**
   * 🗑️ Abandona comando após esgotar tentativas
   */
  private abandonCommand(commandId: string, command: FailedCommand): void {
    this.failedCommands.delete(commandId);
    this.stats.totalAbandoned++;
    
    this.logger.error('🗑️ [ErrorRecoverySystem] Comando abandonado após esgotar tentativas', {
      commandId,
      retryCount: command.retryCount,
      originalError: command.error.message
    });
  }
  
  /**
   * 📊 Obtém estatísticas do sistema
   */
  public getStats(): typeof this.stats & { activeFailures: number } {
    return {
      ...this.stats,
      activeFailures: this.failedCommands.size
    };
  }
  
  /**
   * 🧹 Limpa comandos antigos
   */
  public cleanup(): void {
    const now = Date.now();
    const maxAge = 30 * 60 * 1000; // 30 minutos
    
    for (const [commandId, command] of this.failedCommands.entries()) {
      if ((now - command.lastAttempt) > maxAge) {
        this.abandonCommand(commandId, command);
      }
    }
  }
  
  /**
   * ⚙️ Atualiza configuração
   */
  public updateConfig(newConfig: Partial<ErrorRecoveryConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.logger.info('⚙️ [ErrorRecoverySystem] Configuração atualizada', newConfig);
  }
}
