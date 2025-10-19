/**
 * 📊 PERFORMANCE MONITOR
 * 
 * Serviço para monitoramento de performance do sistema.
 */

import { injectable } from 'inversify';

@injectable()
export class PerformanceMonitor {
  private metrics: Map<string, any> = new Map();

  constructor() {}

  /**
   * 📊 Registra métrica
   */
  recordMetric(name: string, value: number, metadata?: any): void {
    this.metrics.set(name, {
      value,
      timestamp: Date.now(),
      metadata
    });
  }

  /**
   * 📈 Obtém métrica
   */
  getMetric(name: string): any {
    return this.metrics.get(name);
  }

  /**
   * 📊 Registra performance de operação
   */
  logPerformance(operation: string, durationMs: number, sessionId?: string): void {
    this.recordMetric(operation, durationMs, { sessionId });
  }

  /**
   * 📊 Obtém todas as métricas
   */
  getAllMetrics(): Map<string, any> {
    return this.metrics;
  }

  /**
   * 🧹 Limpa métricas antigas
   */
  cleanupOldMetrics(maxAge: number = 3600000): void { // 1 hora
    const now = Date.now();
    for (const [name, metric] of this.metrics.entries()) {
      if (now - metric.timestamp > maxAge) {
        this.metrics.delete(name);
      }
    }
  }

  /**
   * 📊 Obtém estatísticas de performance
   */
  getPerformanceStats(): any {
    return {
      totalMetrics: this.metrics.size,
      timestamp: Date.now()
    };
  }

  /**
   * ⏱️ Registra tempo de execução de uma operação
   * @param operationName Nome da operação
   * @param startTime Tempo de início em nanosegundos
   */
  recordExecutionTime(operationName: string, startTime: bigint): void {
    const endTime = process.hrtime.bigint();
    const executionTime = Number(endTime - startTime) / 1_000_000; // Converter para milissegundos
    this.recordMetric(operationName, executionTime);
  }
}
