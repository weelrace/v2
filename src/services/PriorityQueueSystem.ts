/**
 * 🎯 SISTEMA DE FILAS DE PRIORIDADE AVANÇADO
 * 
 * Sistema inteligente de classificação e processamento de mensagens por prioridade:
 * - Prioridade Máxima: Comandos de administração
 * - Prioridade Média: Comandos de usuários
 * - Prioridade Baixa: Mensagens normais
 * - Scheduler inteligente com rate limiting
 */

import { injectable } from 'inversify';
import { WASocket, proto } from '@whiskeysockets/baileys';
import Logger from '@/utils/Logger';

export interface PrioritizedMessage {
  id: string;
  message: proto.IWebMessageInfo;
  priority: MessagePriority;
  timestamp: number;
  userId: string;
  groupId?: string;
  commandType?: string;
  processingTime?: number;
  retryCount: number;
  maxRetries: number;
}

export enum MessagePriority {
  CRITICAL = 0,    // Comandos de admin críticos
  HIGH = 1,        // Comandos de admin normais
  NORMAL = 2,      // Comandos de usuários
  LOW = 3,         // Mensagens normais
  BACKGROUND = 4   // Processamento em background
}

export interface QueueStats {
  totalProcessed: number;
  totalFailed: number;
  averageProcessingTime: number;
  queueLengths: {
    critical: number;
    high: number;
    normal: number;
    low: number;
    background: number;
  };
  throughput: number; // mensagens por minuto
  errorRate: number;
}

export interface PriorityConfig {
  maxConcurrentCritical: number;
  maxConcurrentHigh: number;
  maxConcurrentNormal: number;
  maxConcurrentLow: number;
  maxConcurrentBackground: number;
  criticalTimeout: number;    // ms
  highTimeout: number;        // ms
  normalTimeout: number;      // ms
  lowTimeout: number;         // ms
  backgroundTimeout: number;  // ms
}

@injectable()
export class PriorityQueueSystem {
  private readonly logger = Logger;
  
  // Filas por prioridade
  private criticalQueue: PrioritizedMessage[] = [];
  private highQueue: PrioritizedMessage[] = [];
  private normalQueue: PrioritizedMessage[] = [];
  private lowQueue: PrioritizedMessage[] = [];
  private backgroundQueue: PrioritizedMessage[] = [];
  
  // Workers ativos por prioridade
  private activeWorkers = {
    critical: 0,
    high: 0,
    normal: 0,
    low: 0,
    background: 0
  };
  
  // ✅ CONFIGURAÇÃO DE WORKERS OTIMIZADA - 50 WORKERS TOTAL
  private config: PriorityConfig = {
    maxConcurrentCritical: 12,    // ✅ CRÍTICA: 8 → 12 workers
    maxConcurrentHigh: 8,          // ✅ ALTA: 5 → 8 workers  
    maxConcurrentNormal: 15,       // ✅ NORMAL: 8 → 15 workers
    maxConcurrentLow: 10,          // ✅ BAIXA: 6 → 10 workers
    maxConcurrentBackground: 5,    // ✅ BACKGROUND: 3 → 5 workers
    // ✅ TIMEOUTS OTIMIZADOS - MAIS RÁPIDOS
    criticalTimeout: 3000,         // ✅ CRÍTICA: 5s → 3s (mais rápido)
    highTimeout: 10000,            // ✅ ALTA: 10s - OK
    normalTimeout: 10000,          // ✅ NORMAL: 15s → 10s (mais rápido)
    lowTimeout: 30000,             // ✅ BAIXA: 30s - OK
    backgroundTimeout: 30000       // ✅ BACKGROUND: 60s → 30s (mais rápido)
  };
  
  // Estatísticas
  private stats: QueueStats = {
    totalProcessed: 0,
    totalFailed: 0,
    averageProcessingTime: 0,
    queueLengths: {
      critical: 0,
      high: 0,
      normal: 0,
      low: 0,
      background: 0
    },
    throughput: 0,
    errorRate: 0
  };
  
  // Processamento
  private processingTimes: number[] = [];
  private lastThroughputUpdate = Date.now();
  private isProcessing = false;
  
  // Callback para processar mensagens
  private messageProcessor?: (message: proto.IWebMessageInfo, priority: MessagePriority) => Promise<boolean>;
  
  constructor() {
    this.startQueueProcessor();
    this.startStatsUpdater();
    this.logger.info('🎯 [PriorityQueue] Sistema de filas de prioridade inicializado');
  }
  
  /**
   * 📝 Adiciona mensagem à fila apropriada
   */
  public async enqueueMessage(
    message: proto.IWebMessageInfo,
    userId: string,
    groupId?: string
  ): Promise<string> {
    try {
      // Classificar prioridade da mensagem
      const priority = this.classifyMessagePriority(message, userId, groupId);
      
      // Criar mensagem priorizada
      const prioritizedMessage: PrioritizedMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        message,
        priority,
        timestamp: Date.now(),
        userId,
        groupId,
        commandType: this.extractCommandType(message),
        retryCount: 0,
        maxRetries: this.getMaxRetries(priority)
      };
      
      // Adicionar à fila apropriada
      this.addToQueue(prioritizedMessage);
      
      this.logger.debug(`📝 [PriorityQueue] Mensagem enfileirada: ${prioritizedMessage.id} (${MessagePriority[priority]})`);
      
      return prioritizedMessage.id;
      
    } catch (error) {
      this.logger.error('❌ [PriorityQueue] Erro ao enfileirar mensagem:', error as any);
      throw error;
    }
  }
  
  /**
   * 🎯 Classifica prioridade da mensagem
   */
  private classifyMessagePriority(
    message: proto.IWebMessageInfo,
    userId: string,
    groupId?: string
  ): MessagePriority {
    const messageText = message.message?.conversation || 
                       message.message?.extendedTextMessage?.text || '';
    
    // Comandos críticos de administração
    if (this.isCriticalAdminCommand(messageText, userId)) {
      return MessagePriority.CRITICAL;
    }
    
    // Comandos de administração
    if (this.isAdminCommand(messageText, userId)) {
      return MessagePriority.HIGH;
    }
    
    // Comandos de usuários
    if (this.isUserCommand(messageText)) {
      return MessagePriority.NORMAL;
    }
    
    // Mensagens normais
    if (this.isNormalMessage(messageText)) {
      return MessagePriority.LOW;
    }
    
    // Processamento em background (análise, logs, etc.)
    return MessagePriority.BACKGROUND;
  }
  
  /**
   * 🔥 Verifica se é comando crítico de admin
   */
  private isCriticalAdminCommand(messageText: string, userId: string): boolean {
    const criticalCommands = [
      '!restart', '!stop', '!shutdown', '!emergency',
      '!ban', '!unban', '!kick', '!promote', '!demote'
    ];
    
    const isCritical = criticalCommands.some(cmd => 
      messageText.toLowerCase().startsWith(cmd.toLowerCase())
    );
    
    return isCritical && this.isAdminUser(userId);
  }
  
  /**
   * 👑 Verifica se é comando de admin
   */
  private isAdminCommand(messageText: string, userId: string): boolean {
    const adminCommands = [
      '!admin', '!config', '!settings', '!users', '!groups',
      '!stats', '!logs', '!backup', '!restore', '!update'
    ];
    
    const isAdmin = adminCommands.some(cmd => 
      messageText.toLowerCase().startsWith(cmd.toLowerCase())
    );
    
    return isAdmin && this.isAdminUser(userId);
  }
  
  /**
   * 👤 Verifica se é comando de usuário
   */
  private isUserCommand(messageText: string): boolean {
    const userCommands = [
      '!help', '!ping', '!info', '!weather', '!joke',
      '!music', '!game', '!quote', '!translate', '!calc'
    ];
    
    return userCommands.some(cmd => 
      messageText.toLowerCase().startsWith(cmd.toLowerCase())
    );
  }
  
  /**
   * 💬 Verifica se é mensagem normal
   */
  private isNormalMessage(messageText: string): boolean {
    return messageText.length > 0 && !messageText.startsWith('!');
  }
  
  /**
   * 👑 Verifica se usuário é admin (implementar lógica real)
   */
  private isAdminUser(userId: string): boolean {
    // Implementar lógica real de verificação de admin
    // Por enquanto, exemplo simples
    const adminUsers = [
      '5511999999999@s.whatsapp.net', // Substitua pelos IDs reais dos admins
      '5511888888888@s.whatsapp.net'
    ];
    
    return adminUsers.includes(userId);
  }
  
  /**
   * 📋 Extrai tipo do comando
   */
  private extractCommandType(message: proto.IWebMessageInfo): string {
    const messageText = message.message?.conversation || 
                       message.message?.extendedTextMessage?.text || '';
    
    if (messageText.startsWith('!')) {
      const command = messageText.split(' ')[0].substring(1);
      return command.toLowerCase();
    }
    
    return 'message';
  }
  
  /**
   * 🔄 Obtém máximo de tentativas baseado na prioridade
   */
  private getMaxRetries(priority: MessagePriority): number {
    switch (priority) {
      case MessagePriority.CRITICAL: return 5;
      case MessagePriority.HIGH: return 3;
      case MessagePriority.NORMAL: return 2;
      case MessagePriority.LOW: return 1;
      case MessagePriority.BACKGROUND: return 1;
      default: return 1;
    }
  }
  
  /**
   * 📥 Adiciona mensagem à fila apropriada
   */
  private addToQueue(message: PrioritizedMessage): void {
    switch (message.priority) {
      case MessagePriority.CRITICAL:
        this.criticalQueue.push(message);
        this.stats.queueLengths.critical++;
        break;
      case MessagePriority.HIGH:
        this.highQueue.push(message);
        this.stats.queueLengths.high++;
        break;
      case MessagePriority.NORMAL:
        this.normalQueue.push(message);
        this.stats.queueLengths.normal++;
        break;
      case MessagePriority.LOW:
        this.lowQueue.push(message);
        this.stats.queueLengths.low++;
        break;
      case MessagePriority.BACKGROUND:
        this.backgroundQueue.push(message);
        this.stats.queueLengths.background++;
        break;
    }
  }
  
  /**
   * 🎯 Define processador de mensagens
   */
  public setMessageProcessor(
    processor: (message: proto.IWebMessageInfo, priority: MessagePriority) => Promise<boolean>
  ): void {
    this.messageProcessor = processor;
    this.logger.info('🎯 [PriorityQueue] Processador de mensagens definido');
  }
  
  /**
   * ⚙️ Inicia processador de filas
   */
  private startQueueProcessor(): void {
    setInterval(() => {
      this.processQueues();
    }, 100); // Processa a cada 100ms para máxima responsividade
    
    this.logger.info('⚙️ [PriorityQueue] Processador de filas iniciado');
  }
  
  /**
   * 🔄 Processa todas as filas por prioridade
   */
  private async processQueues(): Promise<void> {
    if (this.isProcessing) return;
    
    this.isProcessing = true;
    
    try {
      // Processar filas em ordem de prioridade
      await this.processQueue(this.criticalQueue, MessagePriority.CRITICAL, 'critical');
      await this.processQueue(this.highQueue, MessagePriority.HIGH, 'high');
      await this.processQueue(this.normalQueue, MessagePriority.NORMAL, 'normal');
      await this.processQueue(this.lowQueue, MessagePriority.LOW, 'low');
      await this.processQueue(this.backgroundQueue, MessagePriority.BACKGROUND, 'background');
      
    } catch (error) {
      this.logger.error('❌ [PriorityQueue] Erro no processamento das filas:', error as any);
    } finally {
      this.isProcessing = false;
    }
  }
  
  /**
   * 🔄 Processa uma fila específica
   */
  private async processQueue(
    queue: PrioritizedMessage[],
    priority: MessagePriority,
    queueName: string
  ): Promise<void> {
    const maxConcurrent = this.getMaxConcurrent(queueName);
    
    // Verificar se pode processar mais mensagens
    if (this.activeWorkers[queueName as keyof typeof this.activeWorkers] >= maxConcurrent) {
      return;
    }
    
    // Processar mensagens disponíveis
    while (queue.length > 0 && 
           this.activeWorkers[queueName as keyof typeof this.activeWorkers] < maxConcurrent) {
      
      const message = queue.shift();
      if (!message) break;
      
      // Atualizar estatísticas
      this.stats.queueLengths[queueName as keyof typeof this.stats.queueLengths]--;
      
      // Processar mensagem
      this.processMessage(message, priority, queueName);
    }
  }
  
  /**
   * 🔄 Obtém máximo de concorrência para uma fila
   */
  private getMaxConcurrent(queueName: string): number {
    switch (queueName) {
      case 'critical': return this.config.maxConcurrentCritical;
      case 'high': return this.config.maxConcurrentHigh;
      case 'normal': return this.config.maxConcurrentNormal;
      case 'low': return this.config.maxConcurrentLow;
      case 'background': return this.config.maxConcurrentBackground;
      default: return 1;
    }
  }
  
  /**
   * ⚡ Processa uma mensagem individual
   */
  private async processMessage(
    message: PrioritizedMessage,
    priority: MessagePriority,
    queueName: string
  ): Promise<void> {
    const startTime = Date.now();
    
    // Incrementar worker ativo
    this.activeWorkers[queueName as keyof typeof this.activeWorkers]++;
    
    try {
      if (!this.messageProcessor) {
        this.logger.warn('⚠️ [PriorityQueue] Processador de mensagens não definido');
        return;
      }
      
      // Definir timeout baseado na prioridade
      const timeout = this.getTimeout(priority);
      
      // Processar com timeout
      const success = await Promise.race([
        this.messageProcessor(message.message, priority),
        new Promise<boolean>((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), timeout)
        )
      ]);
      
      if (success) {
        this.stats.totalProcessed++;
        this.logger.debug(`✅ [PriorityQueue] Mensagem processada: ${message.id} (${MessagePriority[priority]})`);
      } else {
        this.stats.totalFailed++;
        this.logger.warn(`⚠️ [PriorityQueue] Falha no processamento: ${message.id}`);
      }
      
      // Atualizar tempo de processamento
      const processingTime = Date.now() - startTime;
      message.processingTime = processingTime;
      this.processingTimes.push(processingTime);
      
      // Manter apenas últimos 1000 tempos
      if (this.processingTimes.length > 1000) {
        this.processingTimes.shift();
      }
      
    } catch (error) {
      this.stats.totalFailed++;
      this.logger.error(`❌ [PriorityQueue] Erro ao processar mensagem ${message.id}:`, error as any);
      
      // Tentar novamente se não excedeu máximo de tentativas
      if (message.retryCount < message.maxRetries) {
        message.retryCount++;
        this.addToQueue(message); // Reenfileirar
        this.logger.info(`🔄 [PriorityQueue] Reenfileirando mensagem ${message.id} (tentativa ${message.retryCount})`);
      }
      
    } finally {
      // Decrementar worker ativo
      this.activeWorkers[queueName as keyof typeof this.activeWorkers]--;
    }
  }
  
  /**
   * ⏱️ Obtém timeout baseado na prioridade
   */
  private getTimeout(priority: MessagePriority): number {
    switch (priority) {
      case MessagePriority.CRITICAL: return this.config.criticalTimeout;
      case MessagePriority.HIGH: return this.config.highTimeout;
      case MessagePriority.NORMAL: return this.config.normalTimeout;
      case MessagePriority.LOW: return this.config.lowTimeout;
      case MessagePriority.BACKGROUND: return this.config.backgroundTimeout;
      default: return 15000;
    }
  }
  
  /**
   * 📊 Atualizador de estatísticas
   */
  private startStatsUpdater(): void {
    setInterval(() => {
      this.updateStats();
    }, 30000); // A cada 30 segundos
  }
  
  /**
   * 📊 Atualiza estatísticas
   */
  private updateStats(): void {
    try {
      // Calcular throughput
      const now = Date.now();
      const timeDiff = (now - this.lastThroughputUpdate) / 1000 / 60; // minutos
      
      if (timeDiff >= 1) {
        this.stats.throughput = this.stats.totalProcessed / timeDiff;
        this.lastThroughputUpdate = now;
      }
      
      // Calcular tempo médio de processamento
      if (this.processingTimes.length > 0) {
        this.stats.averageProcessingTime = 
          this.processingTimes.reduce((a, b) => a + b, 0) / this.processingTimes.length;
      }
      
      // Calcular taxa de erro
      const totalAttempts = this.stats.totalProcessed + this.stats.totalFailed;
      if (totalAttempts > 0) {
        this.stats.errorRate = this.stats.totalFailed / totalAttempts;
      }
      
    } catch (error) {
      this.logger.error('❌ [PriorityQueue] Erro ao atualizar estatísticas:', error as any);
    }
  }
  
  /**
   * 📊 Obtém estatísticas atuais
   */
  public getStats(): QueueStats {
    return { ...this.stats };
  }
  
  /**
   * ⚙️ Configura limites de concorrência
   */
  public setConfig(config: Partial<PriorityConfig>): void {
    this.config = { ...this.config, ...config };
    this.logger.info('⚙️ [PriorityQueue] Configuração atualizada');
  }
  
  /**
   * 🛑 Para o sistema de filas
   */
  public stop(): void {
    this.isProcessing = false;
    this.logger.info('🛑 [PriorityQueue] Sistema de filas parado');
  }
}
