/**
 * 🚀 SISTEMA DE FILAS DE COMANDOS - OTIMIZAÇÃO DE PERFORMANCE
 * 
 * Sistema de processamento paralelo de comandos para maximizar throughput
 * e garantir que todos os comandos sejam atendidos rapidamente.
 */

import { injectable } from 'inversify';
import { WASocket, proto } from '@whiskeysockets/baileys';
import Logger from '@/utils/Logger';

export interface QueuedCommand {
  id: string;
  sock: WASocket;
  message: proto.IWebMessageInfo;
  priority: number;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
}

export interface QueueStats {
  totalProcessed: number;
  totalFailed: number;
  averageProcessingTime: number;
  queueLength: number;
  activeWorkers: number;
  throughput: number; // comandos por minuto
}

@injectable()
export class CommandQueue {
  private readonly logger = Logger;
  
  // Filas por prioridade
  private highPriorityQueue: QueuedCommand[] = [];
  private normalPriorityQueue: QueuedCommand[] = [];
  private lowPriorityQueue: QueuedCommand[] = [];
  
  // Workers ativos
  private activeWorkers = 0;
  private maxWorkers = 30; // Máximo de comandos processando simultaneamente (8+5+8+6+3)
  
  // Estatísticas
  private stats: QueueStats = {
    totalProcessed: 0,
    totalFailed: 0,
    averageProcessingTime: 0,
    queueLength: 0,
    activeWorkers: 0,
    throughput: 0
  };
  
  // Cache de tempos de processamento
  private processingTimes: number[] = [];
  private lastThroughputUpdate = Date.now();
  
  // Callback para processar comandos
  private commandProcessor?: (sock: WASocket, message: proto.IWebMessageInfo) => Promise<boolean>;
  
  constructor() {
    this.startQueueProcessor();
    this.startStatsUpdater();
  }
  
  /**
   * 🎯 Define o processador de comandos
   */
  public setCommandProcessor(processor: (sock: WASocket, message: proto.IWebMessageInfo) => Promise<boolean>): void {
    this.commandProcessor = processor;
  }
  
  /**
   * 📥 Adiciona comando à fila
   */
  public enqueueCommand(
    sock: WASocket, 
    message: proto.IWebMessageInfo, 
    priority: 'high' | 'normal' | 'low' = 'normal'
  ): string {
    const commandId = `cmd_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const queuedCommand: QueuedCommand = {
      id: commandId,
      sock,
      message,
      priority: priority === 'high' ? 1 : priority === 'normal' ? 2 : 3,
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries: 3
    };
    
    // Adicionar à fila apropriada
    switch (priority) {
      case 'high':
        this.highPriorityQueue.push(queuedCommand);
        break;
      case 'normal':
        this.normalPriorityQueue.push(queuedCommand);
        break;
      case 'low':
        this.lowPriorityQueue.push(queuedCommand);
        break;
    }
    
    this.updateQueueLength();
    
    this.logger.debug('📥 [CommandQueue] Comando adicionado à fila', {
      commandId,
      priority,
      queueLength: this.getTotalQueueLength()
    });
    
    return commandId;
  }
  
  /**
   * 🔄 Processa filas continuamente
   */
  private startQueueProcessor(): void {
    setInterval(() => {
      this.processQueues();
    }, 50); // Processa a cada 50ms para máxima responsividade
  }
  
  /**
   * ⚡ Processa comandos das filas
   */
  private async processQueues(): Promise<void> {
    // Não processar se já temos muitos workers ativos
    if (this.activeWorkers >= this.maxWorkers) {
      return;
    }
    
    // Buscar próximo comando (prioridade: high > normal > low)
    const nextCommand = this.getNextCommand();
    if (!nextCommand || !this.commandProcessor) {
      return;
    }
    
    // Processar comando em paralelo
    this.processCommand(nextCommand);
  }
  
  /**
   * 🎯 Obtém próximo comando da fila
   */
  private getNextCommand(): QueuedCommand | null {
    // Prioridade: high > normal > low
    if (this.highPriorityQueue.length > 0) {
      return this.highPriorityQueue.shift() || null;
    }
    
    if (this.normalPriorityQueue.length > 0) {
      return this.normalPriorityQueue.shift() || null;
    }
    
    if (this.lowPriorityQueue.length > 0) {
      return this.lowPriorityQueue.shift() || null;
    }
    
    return null;
  }
  
  /**
   * 🚀 Processa um comando individual
   */
  private async processCommand(command: QueuedCommand): Promise<void> {
    this.activeWorkers++;
    const startTime = Date.now();
    
    try {
      this.logger.debug('🚀 [CommandQueue] Processando comando', {
        commandId: command.id,
        priority: command.priority,
        activeWorkers: this.activeWorkers
      });
      
      // Processar comando
      const success = await this.commandProcessor!(command.sock, command.message);
      
      const processingTime = Date.now() - startTime;
      this.recordProcessingTime(processingTime);
      
      if (success) {
        this.stats.totalProcessed++;
        this.logger.debug('✅ [CommandQueue] Comando processado com sucesso', {
          commandId: command.id,
          processingTime
        });
      } else {
        this.stats.totalFailed++;
        this.logger.warn('❌ [CommandQueue] Comando falhou', {
          commandId: command.id,
          processingTime
        });
      }
      
    } catch (error) {
      this.stats.totalFailed++;
      this.logger.error('💥 [CommandQueue] Erro ao processar comando', {
        commandId: command.id,
        error: error instanceof Error ? error.message : String(error)
      });
      
      // Tentar novamente se não excedeu max retries
      if (command.retryCount < command.maxRetries) {
        command.retryCount++;
        this.enqueueCommand(command.sock, command.message, 'low'); // Re-queue com prioridade baixa
      }
      
    } finally {
      this.activeWorkers--;
      this.updateQueueLength();
    }
  }
  
  /**
   * 📊 Registra tempo de processamento
   */
  private recordProcessingTime(time: number): void {
    this.processingTimes.push(time);
    
    // Manter apenas os últimos 100 tempos
    if (this.processingTimes.length > 100) {
      this.processingTimes.shift();
    }
    
    // Calcular média
    this.stats.averageProcessingTime = this.processingTimes.reduce((a, b) => a + b, 0) / this.processingTimes.length;
  }
  
  /**
   * 📈 Atualiza estatísticas periodicamente
   */
  private startStatsUpdater(): void {
    setInterval(() => {
      this.updateStats();
    }, 10000); // A cada 10 segundos
  }
  
  /**
   * 📊 Atualiza estatísticas
   */
  private updateStats(): void {
    const now = Date.now();
    const timeDiff = (now - this.lastThroughputUpdate) / 1000 / 60; // minutos
    
    if (timeDiff > 0) {
      this.stats.throughput = this.stats.totalProcessed / timeDiff;
      this.lastThroughputUpdate = now;
    }
    
    this.stats.activeWorkers = this.activeWorkers;
    this.updateQueueLength();
  }
  
  /**
   * 📏 Atualiza comprimento da fila
   */
  private updateQueueLength(): void {
    this.stats.queueLength = this.getTotalQueueLength();
  }
  
  /**
   * 📏 Obtém comprimento total das filas
   */
  private getTotalQueueLength(): number {
    return this.highPriorityQueue.length + 
           this.normalPriorityQueue.length + 
           this.lowPriorityQueue.length;
  }
  
  /**
   * 📊 Obtém estatísticas da fila
   */
  public getStats(): QueueStats {
    return { ...this.stats };
  }
  
  /**
   * 🧹 Limpa filas antigas (comandos com mais de 5 minutos)
   */
  public cleanupOldCommands(): void {
    const fiveMinutesAgo = Date.now() - (5 * 60 * 1000);
    
    this.highPriorityQueue = this.highPriorityQueue.filter(cmd => cmd.timestamp > fiveMinutesAgo);
    this.normalPriorityQueue = this.normalPriorityQueue.filter(cmd => cmd.timestamp > fiveMinutesAgo);
    this.lowPriorityQueue = this.lowPriorityQueue.filter(cmd => cmd.timestamp > fiveMinutesAgo);
    
    this.updateQueueLength();
  }
  
  /**
   * 🛑 Para o processamento da fila
   */
  public stop(): void {
    this.highPriorityQueue = [];
    this.normalPriorityQueue = [];
    this.lowPriorityQueue = [];
    this.activeWorkers = 0;
  }
}
