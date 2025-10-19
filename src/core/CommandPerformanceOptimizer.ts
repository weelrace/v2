/**
 * 🚀 OTIMIZADOR DE PERFORMANCE DE COMANDOS
 * 
 * Sistema que monitora e otimiza automaticamente a performance
 * dos comandos em tempo real.
 */

import { injectable } from 'inversify';
import Logger from '@/utils/Logger';

export interface PerformanceMetrics {
  commandName: string;
  averageExecutionTime: number;
  successRate: number;
  totalExecutions: number;
  lastExecution: number;
  bottlenecks: string[];
  optimizations: string[];
}

export interface OptimizationRule {
  name: string;
  condition: (metrics: PerformanceMetrics) => boolean;
  action: (metrics: PerformanceMetrics) => string;
  priority: number;
}

@injectable()
export class CommandPerformanceOptimizer {
  private readonly logger = Logger;
  
  // Métricas por comando
  private metrics = new Map<string, PerformanceMetrics>();
  
  // Histórico de execuções
  private executionHistory = new Map<string, Array<{
    timestamp: number;
    executionTime: number;
    success: boolean;
    error?: string;
  }>>();
  
  // Regras de otimização
  private optimizationRules: OptimizationRule[] = [];
  
  // Configurações
  private readonly config = {
    maxHistorySize: 100,
    slowCommandThreshold: 2000, // 2 segundos
    errorRateThreshold: 0.1, // 10%
    optimizationCheckInterval: 30000, // 30 segundos
    performanceReportInterval: 300000 // 5 minutos
  };
  
  constructor() {
    this.setupOptimizationRules();
    this.startPerformanceMonitoring();
  }
  
  /**
   * 📊 Registra execução de comando
   */
  public recordCommandExecution(
    commandName: string, 
    executionTime: number, 
    success: boolean, 
    error?: string
  ): void {
    const timestamp = Date.now();
    
    // Inicializar histórico se não existir
    if (!this.executionHistory.has(commandName)) {
      this.executionHistory.set(commandName, []);
    }
    
    const history = this.executionHistory.get(commandName)!;
    
    // Adicionar execução ao histórico
    history.push({
      timestamp,
      executionTime,
      success,
      error
    });
    
    // Manter apenas as últimas execuções
    if (history.length > this.config.maxHistorySize) {
      history.shift();
    }
    
    // Atualizar métricas
    this.updateMetrics(commandName);
    
    // Verificar se precisa de otimização
    this.checkOptimizationNeeded(commandName);
  }
  
  /**
   * 📈 Atualiza métricas do comando
   */
  private updateMetrics(commandName: string): void {
    const history = this.executionHistory.get(commandName);
    if (!history || history.length === 0) return;
    
    const recentHistory = history.slice(-20); // Últimas 20 execuções
    const totalExecutions = history.length;
    const successfulExecutions = history.filter(h => h.success).length;
    const averageExecutionTime = history.reduce((sum, h) => sum + h.executionTime, 0) / history.length;
    const lastExecution = history[history.length - 1].timestamp;
    
    const metrics: PerformanceMetrics = {
      commandName,
      averageExecutionTime,
      successRate: successfulExecutions / totalExecutions,
      totalExecutions,
      lastExecution,
      bottlenecks: this.identifyBottlenecks(commandName, history),
      optimizations: []
    };
    
    this.metrics.set(commandName, metrics);
  }
  
  /**
   * 🔍 Identifica gargalos
   */
  private identifyBottlenecks(commandName: string, history: Array<any>): string[] {
    const bottlenecks: string[] = [];
    
    // Verificar tempo de execução
    const slowExecutions = history.filter(h => h.executionTime > this.config.slowCommandThreshold);
    if (slowExecutions.length > history.length * 0.2) {
      bottlenecks.push('execution_time');
    }
    
    // Verificar taxa de erro
    const failedExecutions = history.filter(h => !h.success);
    if (failedExecutions.length > history.length * this.config.errorRateThreshold) {
      bottlenecks.push('error_rate');
    }
    
    // Verificar inconsistência de performance
    const executionTimes = history.map(h => h.executionTime);
    const variance = this.calculateVariance(executionTimes);
    const mean = executionTimes.reduce((a, b) => a + b, 0) / executionTimes.length;
    const coefficientOfVariation = Math.sqrt(variance) / mean;
    
    if (coefficientOfVariation > 0.5) {
      bottlenecks.push('performance_inconsistency');
    }
    
    return bottlenecks;
  }
  
  /**
   * 🧮 Calcula variância
   */
  private calculateVariance(numbers: number[]): number {
    const mean = numbers.reduce((a, b) => a + b, 0) / numbers.length;
    const squaredDiffs = numbers.map(n => Math.pow(n - mean, 2));
    return squaredDiffs.reduce((a, b) => a + b, 0) / numbers.length;
  }
  
  /**
   * ⚡ Verifica se comando precisa de otimização
   */
  private checkOptimizationNeeded(commandName: string): void {
    const metrics = this.metrics.get(commandName);
    if (!metrics) return;
    
    // Aplicar regras de otimização
    for (const rule of this.optimizationRules) {
      if (rule.condition(metrics)) {
        const optimization = rule.action(metrics);
        if (!metrics.optimizations.includes(optimization)) {
          metrics.optimizations.push(optimization);
          this.logger.warn('⚡ [PerformanceOptimizer] Otimização sugerida', {
            command: commandName,
            optimization,
            metrics: {
              avgTime: metrics.averageExecutionTime,
              successRate: metrics.successRate,
              bottlenecks: metrics.bottlenecks
            }
          });
        }
      }
    }
  }
  
  /**
   * 🔧 Configura regras de otimização
   */
  private setupOptimizationRules(): void {
    this.optimizationRules = [
      {
        name: 'slow_execution',
        condition: (metrics) => metrics.averageExecutionTime > this.config.slowCommandThreshold,
        action: (metrics) => `Comando lento (${metrics.averageExecutionTime.toFixed(0)}ms) - considere cache ou otimização`,
        priority: 1
      },
      {
        name: 'high_error_rate',
        condition: (metrics) => metrics.successRate < (1 - this.config.errorRateThreshold),
        action: (metrics) => `Alta taxa de erro (${(metrics.successRate * 100).toFixed(1)}%) - verifique validações`,
        priority: 2
      },
      {
        name: 'performance_inconsistency',
        condition: (metrics) => metrics.bottlenecks.includes('performance_inconsistency'),
        action: (metrics) => 'Performance inconsistente - considere refatoração',
        priority: 3
      },
      {
        name: 'frequent_usage',
        condition: (metrics) => metrics.totalExecutions > 100 && metrics.averageExecutionTime > 1000,
        action: (metrics) => 'Comando muito usado e lento - priorize otimização',
        priority: 1
      }
    ];
  }
  
  /**
   * 📊 Obtém métricas de um comando
   */
  public getCommandMetrics(commandName: string): PerformanceMetrics | null {
    return this.metrics.get(commandName) || null;
  }
  
  /**
   * 📈 Obtém métricas de todos os comandos
   */
  public getAllMetrics(): PerformanceMetrics[] {
    return Array.from(this.metrics.values());
  }
  
  /**
   * 🏆 Obtém comandos mais lentos
   */
  public getSlowestCommands(limit: number = 10): PerformanceMetrics[] {
    return this.getAllMetrics()
      .filter(m => m.totalExecutions >= 5) // Pelo menos 5 execuções
      .sort((a, b) => b.averageExecutionTime - a.averageExecutionTime)
      .slice(0, limit);
  }
  
  /**
   * ❌ Obtém comandos com maior taxa de erro
   */
  public getCommandsWithErrors(limit: number = 10): PerformanceMetrics[] {
    return this.getAllMetrics()
      .filter(m => m.totalExecutions >= 5)
      .sort((a, b) => a.successRate - b.successRate)
      .slice(0, limit);
  }
  
  /**
   * 📊 Gera relatório de performance
   */
  public generatePerformanceReport(): any {
    const allMetrics = this.getAllMetrics();
    const totalCommands = allMetrics.length;
    const totalExecutions = allMetrics.reduce((sum, m) => sum + m.totalExecutions, 0);
    const averageExecutionTime = allMetrics.reduce((sum, m) => sum + m.averageExecutionTime, 0) / totalCommands;
    const averageSuccessRate = allMetrics.reduce((sum, m) => sum + m.successRate, 0) / totalCommands;
    
    const slowCommands = this.getSlowestCommands(5);
    const errorCommands = this.getCommandsWithErrors(5);
    
    return {
      summary: {
        totalCommands,
        totalExecutions,
        averageExecutionTime: averageExecutionTime.toFixed(2),
        averageSuccessRate: (averageSuccessRate * 100).toFixed(2) + '%'
      },
      slowestCommands: slowCommands.map(m => ({
        command: m.commandName,
        avgTime: m.averageExecutionTime.toFixed(2) + 'ms',
        executions: m.totalExecutions
      })),
      commandsWithErrors: errorCommands.map(m => ({
        command: m.commandName,
        successRate: (m.successRate * 100).toFixed(2) + '%',
        executions: m.totalExecutions
      })),
      optimizations: allMetrics
        .filter(m => m.optimizations.length > 0)
        .map(m => ({
          command: m.commandName,
          optimizations: m.optimizations
        }))
    };
  }
  
  /**
   * 🔄 Inicia monitoramento de performance
   */
  private startPerformanceMonitoring(): void {
    // Verificação periódica de otimizações
    setInterval(() => {
      this.performPeriodicOptimizationCheck();
    }, this.config.optimizationCheckInterval);
    
    // Relatório periódico de performance
    setInterval(() => {
      this.logPerformanceReport();
    }, this.config.performanceReportInterval);
  }
  
  /**
   * 🔍 Verificação periódica de otimizações
   */
  private performPeriodicOptimizationCheck(): void {
    const allMetrics = this.getAllMetrics();
    const commandsNeedingOptimization = allMetrics.filter(m => m.optimizations.length > 0);
    
    if (commandsNeedingOptimization.length > 0) {
      this.logger.warn('⚡ [PerformanceOptimizer] Comandos precisando de otimização', {
        count: commandsNeedingOptimization.length,
        commands: commandsNeedingOptimization.map(m => ({
          name: m.commandName,
          optimizations: m.optimizations.length
        }))
      });
    }
  }
  
  /**
   * 📊 Log do relatório de performance
   */
  private logPerformanceReport(): void {
    const report = this.generatePerformanceReport();
    
    this.logger.info('📊 [PerformanceOptimizer] Relatório de Performance', {
      summary: report.summary,
      slowCommandsCount: report.slowestCommands.length,
      errorCommandsCount: report.commandsWithErrors.length,
      optimizationsCount: report.optimizations.length
    });
  }
  
  /**
   * 🧹 Limpa dados antigos
   */
  public cleanup(): void {
    const oneHourAgo = Date.now() - (60 * 60 * 1000);
    
    // Limpar histórico antigo
    for (const [commandName, history] of this.executionHistory.entries()) {
      const recentHistory = history.filter(h => h.timestamp > oneHourAgo);
      this.executionHistory.set(commandName, recentHistory);
      
      // Remover métricas se não há histórico recente
      if (recentHistory.length === 0) {
        this.metrics.delete(commandName);
        this.executionHistory.delete(commandName);
      }
    }
    
    this.logger.info('🧹 [PerformanceOptimizer] Limpeza de dados antigos executada');
  }
}
