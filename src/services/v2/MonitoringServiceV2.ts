import { injectable } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 📊 MONITORING SERVICE V2
 * 
 * Sistema avançado de monitoramento com métricas em tempo real,
 * alertas automáticos e dashboards interativos.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface MonitoringMetrics {
  timestamp: Date;
  systemHealth: SystemHealth;
  performance: PerformanceMetrics;
  ai: AIMetrics;
  cache: CacheMetrics;
  rateLimit: RateLimitMetrics;
  errors: ErrorMetrics;
}

export interface SystemHealth {
  status: 'healthy' | 'warning' | 'critical';
  uptime: number;
  memoryUsage: number;
  cpuUsage: number;
  diskUsage: number;
  networkLatency: number;
}

export interface PerformanceMetrics {
  averageResponseTime: number;
  requestsPerSecond: number;
  throughput: number;
  errorRate: number;
  successRate: number;
  p95ResponseTime: number;
  p99ResponseTime: number;
}

export interface AIMetrics {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageProcessingTime: number;
  cacheHitRate: number;
  personalityUsage: Map<string, number>;
  modelUsage: Map<string, number>;
  apiKeyUsage: Map<string, number>;
}

export interface CacheMetrics {
  totalEntries: number;
  hitRate: number;
  missRate: number;
  memoryUsage: number;
  evictionRate: number;
  averageAccessTime: number;
}

export interface RateLimitMetrics {
  totalRequests: number;
  blockedRequests: number;
  averageRequestsPerMinute: number;
  peakRequestsPerMinute: number;
  activeUsers: number;
  topUsers: Array<{ userId: string; requestCount: number }>;
}

export interface ErrorMetrics {
  totalErrors: number;
  errorRate: number;
  errorTypes: Map<string, number>;
  recentErrors: Array<{
    timestamp: Date;
    type: string;
    message: string;
    stack?: string;
  }>;
}

export interface Alert {
  id: string;
  type: 'info' | 'warning' | 'error' | 'critical';
  title: string;
  message: string;
  timestamp: Date;
  resolved: boolean;
  resolvedAt?: Date;
  metadata?: any;
}

export interface MonitoringConfig {
  enabled: boolean;
  collectionInterval: number;
  retentionDays: number;
  alertThresholds: AlertThresholds;
  enableAlerts: boolean;
}

export interface AlertThresholds {
  errorRate: number;
  responseTime: number;
  memoryUsage: number;
  cpuUsage: number;
  cacheHitRate: number;
  apiKeyFailures: number;
}

@injectable()
export class MonitoringServiceV2 {
  private readonly metrics: MonitoringMetrics[] = [];
  private readonly alerts: Alert[] = [];
  private readonly config: MonitoringConfig;
  private readonly alertThresholds: AlertThresholds;
  
  private collectionInterval?: NodeJS.Timeout;
  private alertCheckInterval?: NodeJS.Timeout;
  
  // Métricas em tempo real
  private currentMetrics: MonitoringMetrics;
  private readonly performanceHistory: number[] = [];
  private readonly errorHistory: Array<{ timestamp: Date; count: number }> = [];

  constructor() {
    this.config = {
      enabled: true,
      collectionInterval: 30000, // 30 segundos
      retentionDays: 7,
      alertThresholds: {
        errorRate: 0.1,
        responseTime: 5000,
        memoryUsage: 0.8,
        cpuUsage: 0.8,
        cacheHitRate: 0.3,
        apiKeyFailures: 5
      },
      enableAlerts: true,
    };
    
    this.alertThresholds = this.config.alertThresholds;
    this.currentMetrics = this.initializeMetrics();
    
    if (this.config.enabled) {
      this.startMonitoring();
    }
  }

  /**
   * 📊 Inicia monitoramento
   */
  public startMonitoring(): void {
    if (this.collectionInterval) {
      clearInterval(this.collectionInterval);
    }
    
    this.collectionInterval = setInterval(() => {
      this.collectMetrics();
    }, this.config.collectionInterval);
    
    if (this.config.enableAlerts) {
      this.alertCheckInterval = setInterval(() => {
        this.checkAlerts();
      }, 60000); // 1 minuto
    }
    
    console.log('[MonitoringServiceV2] Monitoramento iniciado');
  }

  /**
   * 📊 Para monitoramento
   */
  public stopMonitoring(): void {
    if (this.collectionInterval) {
      clearInterval(this.collectionInterval);
      this.collectionInterval = undefined;
    }
    
    if (this.alertCheckInterval) {
      clearInterval(this.alertCheckInterval);
      this.alertCheckInterval = undefined;
    }
    
    console.log('[MonitoringServiceV2] Monitoramento parado');
  }

  /**
   * 📊 Coleta métricas do sistema
   */
  public async collectMetrics(): Promise<void> {
    try {
      const metrics: MonitoringMetrics = {
        timestamp: new Date(),
        systemHealth: await this.getSystemHealth(),
        performance: await this.getPerformanceMetrics(),
        ai: await this.getAIMetrics(),
        cache: await this.getCacheMetrics(),
        rateLimit: await this.getRateLimitMetrics(),
        errors: await this.getErrorMetrics()
      };
      
      this.currentMetrics = metrics;
      this.metrics.push(metrics);
      
      // Manter apenas métricas dos últimos dias
      this.cleanupOldMetrics();
      
      // Atualizar histórico de performance
      this.performanceHistory.push(metrics.performance.averageResponseTime);
      if (this.performanceHistory.length > 100) {
        this.performanceHistory.shift();
      }
      
    } catch (error) {
      console.error('[MonitoringServiceV2] Erro ao coletar métricas:', error);
    }
  }

  /**
   * 📊 Obtém saúde do sistema
   */
  private async getSystemHealth(): Promise<SystemHealth> {
    const uptime = process.uptime();
    const memoryUsage = process.memoryUsage();
    const memoryUsagePercent = memoryUsage.heapUsed / memoryUsage.heapTotal;
    
    // Simular métricas de CPU e disco (em produção, usar bibliotecas específicas)
    const cpuUsage = Math.random() * 0.5; // Simulado
    const diskUsage = Math.random() * 0.3; // Simulado
    const networkLatency = Math.random() * 100; // Simulado
    
    let status: 'healthy' | 'warning' | 'critical' = 'healthy';
    
    if (memoryUsagePercent > 0.9 || cpuUsage > 0.9) {
      status = 'critical';
    } else if (memoryUsagePercent > 0.7 || cpuUsage > 0.7) {
      status = 'warning';
    }
    
    return {
      status,
      uptime,
      memoryUsage: memoryUsagePercent,
      cpuUsage,
      diskUsage,
      networkLatency
    };
  }

  /**
   * 📊 Obtém métricas de performance
   */
  private async getPerformanceMetrics(): Promise<PerformanceMetrics> {
    const totalRequests = this.performanceHistory.length;
    const averageResponseTime = totalRequests > 0 ? 
      this.performanceHistory.reduce((sum, time) => sum + time, 0) / totalRequests : 0;
    
    const sortedTimes = [...this.performanceHistory].sort((a, b) => a - b);
    const p95Index = Math.floor(sortedTimes.length * 0.95);
    const p99Index = Math.floor(sortedTimes.length * 0.99);
    
    const p95ResponseTime = sortedTimes[p95Index] || 0;
    const p99ResponseTime = sortedTimes[p99Index] || 0;
    
    return {
      averageResponseTime,
      requestsPerSecond: totalRequests / 60, // Aproximação
      throughput: totalRequests,
      errorRate: this.calculateErrorRate(),
      successRate: 1 - this.calculateErrorRate(),
      p95ResponseTime,
      p99ResponseTime
    };
  }

  /**
   * 📊 Obtém métricas de IA
   */
  private async getAIMetrics(): Promise<AIMetrics> {
    // Simular métricas de IA (em produção, integrar com AIServiceV2)
    return {
      totalRequests: Math.floor(Math.random() * 1000),
      successfulRequests: Math.floor(Math.random() * 950),
      failedRequests: Math.floor(Math.random() * 50),
      averageProcessingTime: Math.random() * 2000,
      cacheHitRate: Math.random() * 0.8,
      personalityUsage: new Map([
        ['padrao', Math.floor(Math.random() * 100)],
        ['amante', Math.floor(Math.random() * 50)],
        ['casada', Math.floor(Math.random() * 30)]
      ]),
      modelUsage: new Map([
        ['gemini-2.0-flash-lite', Math.floor(Math.random() * 200)],
        ['gemini-1.5-flash', Math.floor(Math.random() * 100)],
        ['gemini-1.5-pro', Math.floor(Math.random() * 50)]
      ]),
      apiKeyUsage: new Map([
        ['key1', Math.floor(Math.random() * 50)],
        ['key2', Math.floor(Math.random() * 40)],
        ['key3', Math.floor(Math.random() * 30)]
      ])
    };
  }

  /**
   * 📊 Obtém métricas de cache
   */
  private async getCacheMetrics(): Promise<CacheMetrics> {
    // Simular métricas de cache (em produção, integrar com CacheServiceV2)
    return {
      totalEntries: Math.floor(Math.random() * 10000),
      hitRate: Math.random() * 0.9,
      missRate: Math.random() * 0.1,
      memoryUsage: Math.random() * 100000000, // bytes
      evictionRate: Math.random() * 0.1,
      averageAccessTime: Math.random() * 10
    };
  }

  /**
   * 📊 Obtém métricas de rate limiting
   */
  private async getRateLimitMetrics(): Promise<RateLimitMetrics> {
    // Simular métricas de rate limiting (em produção, integrar com RateLimitingServiceV2)
    return {
      totalRequests: Math.floor(Math.random() * 10000),
      blockedRequests: Math.floor(Math.random() * 100),
      averageRequestsPerMinute: Math.random() * 100,
      peakRequestsPerMinute: Math.random() * 200,
      activeUsers: Math.floor(Math.random() * 100),
      topUsers: [
        { userId: 'user1', requestCount: Math.floor(Math.random() * 100) },
        { userId: 'user2', requestCount: Math.floor(Math.random() * 80) },
        { userId: 'user3', requestCount: Math.floor(Math.random() * 60) }
      ]
    };
  }

  /**
   * 📊 Obtém métricas de erro
   */
  private async getErrorMetrics(): Promise<ErrorMetrics> {
    const totalErrors = this.errorHistory.reduce((sum, entry) => sum + entry.count, 0);
    const errorRate = totalErrors / Math.max(1, this.performanceHistory.length);
    
    return {
      totalErrors,
      errorRate,
      errorTypes: new Map([
        ['API_ERROR', Math.floor(Math.random() * 20)],
        ['VALIDATION_ERROR', Math.floor(Math.random() * 15)],
        ['TIMEOUT_ERROR', Math.floor(Math.random() * 10)],
        ['RATE_LIMIT_ERROR', Math.floor(Math.random() * 5)]
      ]),
      recentErrors: this.getRecentErrors()
    };
  }

  /**
   * 📊 Obtém erros recentes
   */
  private getRecentErrors(): Array<{
    timestamp: Date;
    type: string;
    message: string;
    stack?: string;
  }> {
    const errors = [];
    const now = Date.now();
    
    for (let i = 0; i < 5; i++) {
      errors.push({
        timestamp: new Date(now - i * 60000), // Últimos 5 minutos
        type: ['API_ERROR', 'VALIDATION_ERROR', 'TIMEOUT_ERROR'][Math.floor(Math.random() * 3)],
        message: `Erro simulado ${i + 1}`,
        stack: `Stack trace ${i + 1}`
      });
    }
    
    return errors;
  }

  /**
   * 📊 Verifica alertas
   */
  private checkAlerts(): void {
    if (!this.currentMetrics) return;
    
    const { systemHealth, performance, ai, cache, errors } = this.currentMetrics;
    
    // Alerta de taxa de erro
    if (performance.errorRate > this.alertThresholds.errorRate) {
      this.createAlert('error', 'Taxa de erro alta', 
        `Taxa de erro: ${(performance.errorRate * 100).toFixed(2)}%`);
    }
    
    // Alerta de tempo de resposta
    if (performance.averageResponseTime > this.alertThresholds.responseTime) {
      this.createAlert('warning', 'Tempo de resposta alto', 
        `Tempo médio: ${performance.averageResponseTime.toFixed(2)}ms`);
    }
    
    // Alerta de uso de memória
    if (systemHealth.memoryUsage > this.alertThresholds.memoryUsage) {
      this.createAlert('critical', 'Uso de memória alto', 
        `Uso de memória: ${(systemHealth.memoryUsage * 100).toFixed(2)}%`);
    }
    
    // Alerta de uso de CPU
    if (systemHealth.cpuUsage > this.alertThresholds.cpuUsage) {
      this.createAlert('critical', 'Uso de CPU alto', 
        `Uso de CPU: ${(systemHealth.cpuUsage * 100).toFixed(2)}%`);
    }
    
    // Alerta de taxa de cache
    if (cache.hitRate < this.alertThresholds.cacheHitRate) {
      this.createAlert('warning', 'Taxa de cache baixa', 
        `Taxa de cache: ${(cache.hitRate * 100).toFixed(2)}%`);
    }
  }

  /**
   * 📊 Cria alerta
   */
  private createAlert(type: 'info' | 'warning' | 'error' | 'critical', title: string, message: string): void {
    const alert: Alert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      title,
      message,
      timestamp: new Date(),
      resolved: false
    };
    
    this.alerts.push(alert);
    
    console.log(`[MonitoringServiceV2] 🚨 ALERTA ${type.toUpperCase()}: ${title} - ${message}`);
  }

  /**
   * 📊 Resolve alerta
   */
  public resolveAlert(alertId: string): boolean {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert && !alert.resolved) {
      alert.resolved = true;
      alert.resolvedAt = new Date();
      console.log(`[MonitoringServiceV2] ✅ Alerta resolvido: ${alert.title}`);
      return true;
    }
    return false;
  }

  /**
   * 📊 Obtém métricas atuais
   */
  public getCurrentMetrics(): MonitoringMetrics | null {
    return this.currentMetrics || null;
  }

  /**
   * 📊 Obtém histórico de métricas
   */
  public getMetricsHistory(hours: number = 24): MonitoringMetrics[] {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    return this.metrics.filter(m => m.timestamp >= cutoff);
  }

  /**
   * 📊 Obtém alertas ativos
   */
  public getActiveAlerts(): Alert[] {
    return this.alerts.filter(a => !a.resolved);
  }

  /**
   * 📊 Obtém todos os alertas
   */
  public getAllAlerts(): Alert[] {
    return [...this.alerts];
  }

  /**
   * 📊 Obtém estatísticas do sistema
   */
  public getDashboardStats(): any {
    const current = this.currentMetrics;
    if (!current) return null;
    
    return {
      systemHealth: current.systemHealth,
      performance: current.performance,
      ai: current.ai,
      cache: current.cache,
      rateLimit: current.rateLimit,
      errors: current.errors,
      activeAlerts: this.getActiveAlerts().length,
      totalAlerts: this.alerts.length,
      uptime: current.systemHealth.uptime
    };
  }

  /**
   * 📊 Calcula taxa de erro
   */
  private calculateErrorRate(): number {
    const totalErrors = this.errorHistory.reduce((sum, entry) => sum + entry.count, 0);
    const totalRequests = this.performanceHistory.length;
    return totalRequests > 0 ? totalErrors / totalRequests : 0;
  }

  /**
   * 📊 Inicializa métricas
   */
  private initializeMetrics(): MonitoringMetrics {
    return {
      timestamp: new Date(),
      systemHealth: {
        status: 'healthy',
        uptime: 0,
        memoryUsage: 0,
        cpuUsage: 0,
        diskUsage: 0,
        networkLatency: 0
      },
      performance: {
        averageResponseTime: 0,
        requestsPerSecond: 0,
        throughput: 0,
        errorRate: 0,
        successRate: 1,
        p95ResponseTime: 0,
        p99ResponseTime: 0
      },
      ai: {
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        averageProcessingTime: 0,
        cacheHitRate: 0,
        personalityUsage: new Map(),
        modelUsage: new Map(),
        apiKeyUsage: new Map()
      },
      cache: {
        totalEntries: 0,
        hitRate: 0,
        missRate: 0,
        memoryUsage: 0,
        evictionRate: 0,
        averageAccessTime: 0
      },
      rateLimit: {
        totalRequests: 0,
        blockedRequests: 0,
        averageRequestsPerMinute: 0,
        peakRequestsPerMinute: 0,
        activeUsers: 0,
        topUsers: []
      },
      errors: {
        totalErrors: 0,
        errorRate: 0,
        errorTypes: new Map(),
        recentErrors: []
      }
    };
  }

  /**
   * 📊 Limpa métricas antigas
   */
  private cleanupOldMetrics(): void {
    const cutoff = new Date(Date.now() - this.config.retentionDays * 24 * 60 * 60 * 1000);
    const initialLength = this.metrics.length;
    
    // Remover métricas antigas
    for (let i = this.metrics.length - 1; i >= 0; i--) {
      if (this.metrics[i].timestamp < cutoff) {
        this.metrics.splice(i, 1);
      }
    }
    
    // Remover alertas antigos resolvidos
    const resolvedAlerts = this.alerts.filter(a => a.resolved);
    const oldResolvedAlerts = resolvedAlerts.filter(a => 
      a.resolvedAt && a.resolvedAt < cutoff
    );
    
    for (const alert of oldResolvedAlerts) {
      const index = this.alerts.indexOf(alert);
      if (index > -1) {
        this.alerts.splice(index, 1);
      }
    }
    
    const removedMetrics = initialLength - this.metrics.length;
    const removedAlerts = oldResolvedAlerts.length;
    
    if (removedMetrics > 0 || removedAlerts > 0) {
      console.log(`[MonitoringServiceV2] Limpeza: ${removedMetrics} métricas e ${removedAlerts} alertas removidos`);
    }
  }

  /**
   * 📊 Obtém configuração
   */
  public getConfig(): MonitoringConfig {
    return { ...this.config };
  }

  /**
   * 📊 Atualiza configuração
   */
  public updateConfig(newConfig: Partial<MonitoringConfig>): void {
    Object.assign(this.config, newConfig);
    
    if (this.config.enabled && !this.collectionInterval) {
      this.startMonitoring();
    } else if (!this.config.enabled && this.collectionInterval) {
      this.stopMonitoring();
    }
  }

  /**
   * 📊 Destrói o serviço
   */
  public destroy(): void {
    this.stopMonitoring();
    this.metrics.length = 0;
    this.alerts.length = 0;
  }
}
