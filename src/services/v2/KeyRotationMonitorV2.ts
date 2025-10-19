import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { KeyRotationManagerV2 } from './KeyRotationManagerV2';
import { GenerativeAICallerV2 } from './GenerativeAICallerV2';

/**
 * 📊 KEY ROTATION MONITOR V2
 * 
 * Sistema de monitoramento e alertas para rotação de chaves:
 * - Métricas em tempo real
 * - Alertas automáticos
 * - Dashboard de status
 * - Logs estruturados
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface MonitorConfig {
  alertThresholds: {
    blockedKeysPercentage: number;
    quotaExceededRate: number;
    averageResponseTime: number;
    failureRate: number;
  };
  alertChannels: string[];
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  metricsInterval: number;
}

export interface AlertData {
  type: 'blocked_keys' | 'quota_exceeded' | 'high_response_time' | 'high_failure_rate';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  data: any;
  timestamp: Date;
}

@injectable()
export class KeyRotationMonitorV2 {
  private readonly config: MonitorConfig;
  private readonly alerts: AlertData[] = [];
  private monitoringInterval: NodeJS.Timeout | null = null;

  constructor(
    @inject(TYPES.KeyRotationManagerV2) private keyManager: KeyRotationManagerV2,
    @inject(TYPES.GenerativeAICallerV2) private generativeCaller: GenerativeAICallerV2
  ) {
    this.config = this.initializeConfig();
    this.startMonitoring();
  }

  /**
   * ⚙️ Inicializa configuração
   */
  private initializeConfig(): MonitorConfig {
    return {
      alertThresholds: {
        blockedKeysPercentage: parseFloat(process.env.ALERT_BLOCKED_KEYS_PERCENTAGE || '80'),
        quotaExceededRate: parseFloat(process.env.ALERT_QUOTA_EXCEEDED_RATE || '50'),
        averageResponseTime: parseFloat(process.env.ALERT_AVERAGE_RESPONSE_TIME || '5000'),
        failureRate: parseFloat(process.env.ALERT_FAILURE_RATE || '30')
      },
      alertChannels: (process.env.ALERT_CHANNELS || 'console').split(','),
      logLevel: (process.env.MONITOR_LOG_LEVEL || 'info') as any,
      metricsInterval: parseInt(process.env.MONITOR_METRICS_INTERVAL || '30000') // 30s
    };
  }

  /**
   * 📊 Inicia monitoramento
   */
  private startMonitoring(): void {
    console.log('📊 [KeyRotationMonitorV2] Iniciando monitoramento...');
    
    this.monitoringInterval = setInterval(async () => {
      await this.checkMetrics();
    }, this.config.metricsInterval);
  }

  /**
   * 📊 Verifica métricas e gera alertas
   */
  private async checkMetrics(): Promise<void> {
    try {
      const stats = await this.generativeCaller.getStats();
      const keyStatus = await this.keyManager.getKeysStatus();
      
      // Verificar chaves bloqueadas
      await this.checkBlockedKeys(keyStatus, stats);
      
      // Verificar taxa de quota exceeded
      await this.checkQuotaExceededRate(stats);
      
      // Verificar tempo de resposta
      await this.checkResponseTime(stats);
      
      // Verificar taxa de falha
      await this.checkFailureRate(stats);
      
      // Log de métricas
      this.logMetrics(stats);
      
    } catch (error) {
      console.error('❌ [KeyRotationMonitorV2] Erro ao verificar métricas:', error);
    }
  }

  /**
   * 🚫 Verifica chaves bloqueadas
   */
  private async checkBlockedKeys(keyStatus: any[], stats: any): Promise<void> {
    const totalKeys = keyStatus.length;
    const blockedKeys = keyStatus.filter(k => k.isBlocked).length;
    const blockedPercentage = (blockedKeys / totalKeys) * 100;
    
    if (blockedPercentage >= this.config.alertThresholds.blockedKeysPercentage) {
      const alert: AlertData = {
        type: 'blocked_keys',
        severity: blockedPercentage >= 90 ? 'critical' : 'high',
        message: `${blockedKeys}/${totalKeys} chaves bloqueadas (${blockedPercentage.toFixed(1)}%)`,
        data: { blockedKeys, totalKeys, blockedPercentage },
        timestamp: new Date()
      };
      
      await this.sendAlert(alert);
    }
  }

  /**
   * 📈 Verifica taxa de quota exceeded
   */
  private async checkQuotaExceededRate(stats: any): Promise<void> {
    const totalRequests = stats.metrics.totalRequests;
    const quotaExceeded = stats.metrics.quotaExceededRequests;
    
    if (totalRequests > 0) {
      const quotaRate = (quotaExceeded / totalRequests) * 100;
      
      if (quotaRate >= this.config.alertThresholds.quotaExceededRate) {
        const alert: AlertData = {
          type: 'quota_exceeded',
          severity: quotaRate >= 80 ? 'critical' : 'high',
          message: `Taxa de quota exceeded: ${quotaRate.toFixed(1)}% (${quotaExceeded}/${totalRequests})`,
          data: { quotaRate, quotaExceeded, totalRequests },
          timestamp: new Date()
        };
        
        await this.sendAlert(alert);
      }
    }
  }

  /**
   * ⏱️ Verifica tempo de resposta
   */
  private async checkResponseTime(stats: any): Promise<void> {
    const avgResponseTime = stats.metrics.averageResponseTime;
    
    if (avgResponseTime >= this.config.alertThresholds.averageResponseTime) {
      const alert: AlertData = {
        type: 'high_response_time',
        severity: avgResponseTime >= 10000 ? 'high' : 'medium',
        message: `Tempo de resposta alto: ${avgResponseTime.toFixed(0)}ms`,
        data: { avgResponseTime, threshold: this.config.alertThresholds.averageResponseTime },
        timestamp: new Date()
      };
      
      await this.sendAlert(alert);
    }
  }

  /**
   * ❌ Verifica taxa de falha
   */
  private async checkFailureRate(stats: any): Promise<void> {
    const totalRequests = stats.metrics.totalRequests;
    const failedRequests = stats.metrics.failedRequests;
    
    if (totalRequests > 0) {
      const failureRate = (failedRequests / totalRequests) * 100;
      
      if (failureRate >= this.config.alertThresholds.failureRate) {
        const alert: AlertData = {
          type: 'high_failure_rate',
          severity: failureRate >= 50 ? 'critical' : 'high',
          message: `Taxa de falha alta: ${failureRate.toFixed(1)}% (${failedRequests}/${totalRequests})`,
          data: { failureRate, failedRequests, totalRequests },
          timestamp: new Date()
        };
        
        await this.sendAlert(alert);
      }
    }
  }

  /**
   * 📢 Envia alerta
   */
  private async sendAlert(alert: AlertData): Promise<void> {
    this.alerts.push(alert);
    
    // Enviar para canais configurados
    for (const channel of this.config.alertChannels) {
      switch (channel) {
        case 'console':
          this.sendConsoleAlert(alert);
          break;
        case 'log':
          this.sendLogAlert(alert);
          break;
        // Adicionar outros canais conforme necessário
      }
    }
  }

  /**
   * 🖥️ Envia alerta para console
   */
  private sendConsoleAlert(alert: AlertData): void {
    const emoji = this.getSeverityEmoji(alert.severity);
    console.log(`${emoji} [ALERTA] ${alert.message}`);
    console.log(`📊 Dados:`, alert.data);
  }

  /**
   * 📝 Envia alerta para log
   */
  private sendLogAlert(alert: AlertData): void {
    const logEntry = {
      timestamp: alert.timestamp.toISOString(),
      type: 'key_rotation_alert',
      severity: alert.severity,
      alertType: alert.type,
      message: alert.message,
      data: alert.data
    };
    
    console.log(JSON.stringify(logEntry));
  }

  /**
   * 📊 Log de métricas
   */
  private logMetrics(stats: any): void {
    if (this.config.logLevel === 'debug') {
      console.log('📊 [KeyRotationMonitorV2] Métricas:', {
        totalRequests: stats.metrics.totalRequests,
        successfulRequests: stats.metrics.successfulRequests,
        failedRequests: stats.metrics.failedRequests,
        quotaExceededRequests: stats.metrics.quotaExceededRequests,
        blockedKeys: stats.metrics.blockedKeys,
        availableKeys: stats.metrics.availableKeys,
        averageResponseTime: stats.metrics.averageResponseTime
      });
    }
  }

  /**
   * 🎯 Obtém emoji de severidade
   */
  private getSeverityEmoji(severity: string): string {
    const emojis = {
      low: '🟢',
      medium: '🟡',
      high: '🟠',
      critical: '🔴'
    };
    return emojis[severity as keyof typeof emojis] || '⚪';
  }

  /**
   * 📊 Obtém estatísticas do monitoramento
   */
  public getMonitoringStats(): any {
    const now = Date.now();
    const last24h = now - (24 * 60 * 60 * 1000);
    
    const recentAlerts = this.alerts.filter(a => a.timestamp.getTime() > last24h);
    const alertsByType = recentAlerts.reduce((acc, alert) => {
      acc[alert.type] = (acc[alert.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const alertsBySeverity = recentAlerts.reduce((acc, alert) => {
      acc[alert.severity] = (acc[alert.severity] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return {
      totalAlerts: this.alerts.length,
      recentAlerts: recentAlerts.length,
      alertsByType,
      alertsBySeverity,
      config: this.config,
      isMonitoring: this.monitoringInterval !== null
    };
  }

  /**
   * 🧹 Limpa alertas antigos
   */
  public clearOldAlerts(olderThanHours: number = 24): void {
    const cutoff = Date.now() - (olderThanHours * 60 * 60 * 1000);
    const initialLength = this.alerts.length;
    
    this.alerts.splice(0, this.alerts.findIndex(a => a.timestamp.getTime() > cutoff));
    
    const removed = initialLength - this.alerts.length;
    if (removed > 0) {
      console.log(`🧹 [KeyRotationMonitorV2] Removidos ${removed} alertas antigos`);
    }
  }

  /**
   * 🛑 Para monitoramento
   */
  public stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
      console.log('🛑 [KeyRotationMonitorV2] Monitoramento parado');
    }
  }

  /**
   * 🔄 Reinicia monitoramento
   */
  public restartMonitoring(): void {
    this.stopMonitoring();
    this.startMonitoring();
    console.log('🔄 [KeyRotationMonitorV2] Monitoramento reiniciado');
  }
}
