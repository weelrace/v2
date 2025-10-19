/**
 * 📊 SISTEMA DE MONITORAMENTO - VERSÃO REFATORADA
 * 
 * Monitora o sistema em tempo real, coletando métricas de performance,
 * alertas de falhas e estatísticas de uso dos comandos.
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MongoClient } from 'mongodb';

export interface SystemMetrics {
  timestamp: Date;
  totalCommands: number;
  successfulCommands: number;
  failedCommands: number;
  validationFailures: number;
  recoveryAttempts: number;
  averageResponseTime: number;
  activeGroups: number;
  activeUsers: number;
  memoryUsage: number;
  cpuUsage: number;
}

export interface AlertConfig {
  maxValidationFailures: number;
  maxResponseTime: number;
  maxMemoryUsage: number;
  maxCpuUsage: number;
  maxRecoveryAttempts: number;
}

export interface Alert {
  id: string;
  type: 'validation' | 'performance' | 'recovery' | 'system';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  timestamp: Date;
  resolved: boolean;
  metadata: any;
}

@injectable()
export class SystemMonitor {
  private metrics: SystemMetrics[] = [];
  private alerts: Alert[] = [];
  private alertConfig: AlertConfig;
  private isMonitoring: boolean = false;
  private monitoringInterval: NodeJS.Timeout | null = null;

  constructor(
    @inject(TYPES.MongoClient) private mongoClient: MongoClient
  ) {
    this.alertConfig = {
      maxValidationFailures: 10,
      maxResponseTime: 5000,
      maxMemoryUsage: 80,
      maxCpuUsage: 80,
      maxRecoveryAttempts: 5
    };
  }

  /**
   * Inicia o monitoramento do sistema
   */
  public async startMonitoring(): Promise<void> {
    if (this.isMonitoring) {
      console.log('⚠️ [SystemMonitor] Monitoramento já está ativo');
      return;
    }

    console.log('🚀 [SystemMonitor] Iniciando monitoramento do sistema...');
    this.isMonitoring = true;

    // Coletar métricas a cada 30 segundos
    this.monitoringInterval = setInterval(async () => {
      await this.collectMetrics();
      await this.checkAlerts();
      await this.saveMetrics();
    }, 30000);

    console.log('✅ [SystemMonitor] Monitoramento iniciado com sucesso');
  }

  /**
   * Para o monitoramento do sistema
   */
  public stopMonitoring(): void {
    if (!this.isMonitoring) {
      console.log('⚠️ [SystemMonitor] Monitoramento não está ativo');
      return;
    }

    console.log('🛑 [SystemMonitor] Parando monitoramento do sistema...');
    this.isMonitoring = false;

    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }

    console.log('✅ [SystemMonitor] Monitoramento parado com sucesso');
  }

  /**
   * Coleta métricas do sistema
   */
  private async collectMetrics(): Promise<void> {
    try {
      const db = this.mongoClient.db('amandav2');
      
      // Coletar estatísticas de comandos
      const commandStats = await db.collection('commandlogs_v2').aggregate([
        {
          $match: {
            timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            successful: { $sum: { $cond: [{ $eq: ['$success', true] }, 1, 0] } },
            failed: { $sum: { $cond: [{ $eq: ['$success', false] }, 1, 0] } }
          }
        }
      ]).toArray();

      // Coletar falhas de validação
      const validationFailures = await db.collection('validation_logs').countDocuments({
        timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
      });

      // Coletar tentativas de recuperação
      const recoveryAttempts = await db.collection('validation_logs').countDocuments({
        type: 'recovery_success',
        timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
      });

      // Coletar grupos ativos
      const activeGroups = await db.collection('groups_v2').countDocuments({
        lastSync: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      });

      // Coletar usuários ativos
      const activeUsers = await db.collection('members_v2').countDocuments({
        lastSeen: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      });

      // Coletar métricas do sistema
      const memoryUsage = process.memoryUsage();
      const cpuUsage = process.cpuUsage();

      const metrics: SystemMetrics = {
        timestamp: new Date(),
        totalCommands: commandStats[0]?.total || 0,
        successfulCommands: commandStats[0]?.successful || 0,
        failedCommands: commandStats[0]?.failed || 0,
        validationFailures,
        recoveryAttempts,
        averageResponseTime: await this.calculateAverageResponseTime(),
        activeGroups,
        activeUsers,
        memoryUsage: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
        cpuUsage: Math.round(cpuUsage.user / 1000000) // Convert to percentage
      };

      this.metrics.push(metrics);

      // Manter apenas as últimas 100 métricas em memória
      if (this.metrics.length > 100) {
        this.metrics = this.metrics.slice(-100);
      }

      console.log(`📊 [SystemMonitor] Métricas coletadas: ${metrics.totalCommands} comandos, ${metrics.validationFailures} falhas de validação`);

    } catch (error) {
      console.error('❌ [SystemMonitor] Erro ao coletar métricas:', error);
    }
  }

  /**
   * Calcula o tempo médio de resposta
   */
  private async calculateAverageResponseTime(): Promise<number> {
    try {
      const db = this.mongoClient.db('amandav2');
      
      const avgResponseTime = await db.collection('commandlogs_v2').aggregate([
        {
          $match: {
            timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
            responseTime: { $exists: true }
          }
        },
        {
          $group: {
            _id: null,
            average: { $avg: '$responseTime' }
          }
        }
      ]).toArray();

      return Math.round(avgResponseTime[0]?.average || 0);
    } catch (error) {
      console.error('❌ [SystemMonitor] Erro ao calcular tempo médio de resposta:', error);
      return 0;
    }
  }

  /**
   * Verifica alertas baseados nas métricas
   */
  private async checkAlerts(): Promise<void> {
    if (this.metrics.length === 0) return;

    const latestMetrics = this.metrics[this.metrics.length - 1];

    // Verificar falhas de validação
    if (latestMetrics.validationFailures > this.alertConfig.maxValidationFailures) {
      await this.createAlert({
        type: 'validation',
        severity: 'high',
        message: `Muitas falhas de validação: ${latestMetrics.validationFailures}`,
        metadata: { validationFailures: latestMetrics.validationFailures }
      });
    }

    // Verificar tempo de resposta
    if (latestMetrics.averageResponseTime > this.alertConfig.maxResponseTime) {
      await this.createAlert({
        type: 'performance',
        severity: 'medium',
        message: `Tempo de resposta alto: ${latestMetrics.averageResponseTime}ms`,
        metadata: { responseTime: latestMetrics.averageResponseTime }
      });
    }

    // Verificar uso de memória
    if (latestMetrics.memoryUsage > this.alertConfig.maxMemoryUsage) {
      await this.createAlert({
        type: 'system',
        severity: 'high',
        message: `Uso de memória alto: ${latestMetrics.memoryUsage}MB`,
        metadata: { memoryUsage: latestMetrics.memoryUsage }
      });
    }

    // Verificar tentativas de recuperação
    if (latestMetrics.recoveryAttempts > this.alertConfig.maxRecoveryAttempts) {
      await this.createAlert({
        type: 'recovery',
        severity: 'medium',
        message: `Muitas tentativas de recuperação: ${latestMetrics.recoveryAttempts}`,
        metadata: { recoveryAttempts: latestMetrics.recoveryAttempts }
      });
    }
  }

  /**
   * Cria um novo alerta
   */
  private async createAlert(alertData: Omit<Alert, 'id' | 'timestamp' | 'resolved'>): Promise<void> {
    const alert: Alert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      resolved: false,
      ...alertData
    };

    this.alerts.push(alert);

    // Salvar alerta no banco de dados
    try {
      const db = this.mongoClient.db('amandav2');
      await db.collection('system_alerts').insertOne(alert);
    } catch (error) {
      console.error('❌ [SystemMonitor] Erro ao salvar alerta:', error);
    }

    // Log do alerta
    const severityEmoji = {
      low: '🟡',
      medium: '🟠',
      high: '🔴',
      critical: '🚨'
    };

    console.log(`${severityEmoji[alert.severity]} [SystemMonitor] ALERTA ${alert.severity.toUpperCase()}: ${alert.message}`);
  }

  /**
   * Salva métricas no banco de dados
   */
  private async saveMetrics(): Promise<void> {
    if (this.metrics.length === 0) return;

    try {
      const db = this.mongoClient.db('amandav2');
      const latestMetrics = this.metrics[this.metrics.length - 1];

      await db.collection('system_metrics').insertOne(latestMetrics);
      console.log('💾 [SystemMonitor] Métricas salvas no banco de dados');

    } catch (error) {
      console.error('❌ [SystemMonitor] Erro ao salvar métricas:', error);
    }
  }

  /**
   * Obtém métricas recentes
   */
  public getRecentMetrics(hours: number = 24): SystemMetrics[] {
    const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000);
    return this.metrics.filter(metric => metric.timestamp >= cutoffTime);
  }

  /**
   * Obtém alertas ativos
   */
  public getActiveAlerts(): Alert[] {
    return this.alerts.filter(alert => !alert.resolved);
  }

  /**
   * Resolve um alerta
   */
  public async resolveAlert(alertId: string): Promise<boolean> {
    const alert = this.alerts.find(a => a.id === alertId);
    if (!alert) return false;

    alert.resolved = true;

    try {
      const db = this.mongoClient.db('amandav2');
      await db.collection('system_alerts').updateOne(
        { id: alertId },
        { $set: { resolved: true, resolvedAt: new Date() } }
      );

      console.log(`✅ [SystemMonitor] Alerta ${alertId} resolvido`);
      return true;
    } catch (error) {
      console.error('❌ [SystemMonitor] Erro ao resolver alerta:', error);
      return false;
    }
  }

  /**
   * Obtém estatísticas do sistema
   */
  public getSystemStats(): {
    isMonitoring: boolean;
    totalMetrics: number;
    activeAlerts: number;
    latestMetrics: SystemMetrics | null;
  } {
    return {
      isMonitoring: this.isMonitoring,
      totalMetrics: this.metrics.length,
      activeAlerts: this.getActiveAlerts().length,
      latestMetrics: this.metrics.length > 0 ? this.metrics[this.metrics.length - 1] : null
    };
  }
}
