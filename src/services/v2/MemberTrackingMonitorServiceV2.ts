import { injectable } from 'inversify';
import { GroupMemberTrackingIntegration } from '../../integration/GroupMemberTrackingIntegration';
import { GroupMemberHistoryServiceV2 } from './GroupMemberHistoryServiceV2';
import { ReentryDetectionServiceV2 } from './ReentryDetectionServiceV2';

/**
 * 📊 MEMBER TRACKING MONITOR SERVICE V2
 * 
 * Serviço de monitoramento contínuo para detectar falhas
 * no salvamento de dados e inconsistências.
 */

export interface MonitoringAlert {
  type: 'error' | 'warning' | 'info';
  message: string;
  timestamp: Date;
  groupId?: string;
  userId?: string;
  metadata?: any;
}

export interface MonitoringStats {
  totalEvents: number;
  successfulEvents: number;
  failedEvents: number;
  successRate: number;
  averageProcessingTime: number;
  lastActivity: Date;
  alertsCount: number;
}

@injectable()
export class MemberTrackingMonitorServiceV2 {
  private alerts: MonitoringAlert[] = [];
  private stats: MonitoringStats = {
    totalEvents: 0,
    successfulEvents: 0,
    failedEvents: 0,
    successRate: 0,
    averageProcessingTime: 0,
    lastActivity: new Date(),
    alertsCount: 0
  };
  
  private isMonitoring = false;
  private monitoringInterval: NodeJS.Timeout | null = null;
  
  constructor(
    private trackingIntegration: GroupMemberTrackingIntegration,
    private historyService: GroupMemberHistoryServiceV2,
    private reentryService: ReentryDetectionServiceV2
  ) {}
  
  /**
   * 🔄 Inicia monitoramento
   */
  async startMonitoring(): Promise<void> {
    if (this.isMonitoring) {
      console.log('⚠️ [MemberTrackingMonitorServiceV2] Monitoramento já ativo');
      return;
    }
    
    try {
      console.log('🔄 [MemberTrackingMonitorServiceV2] Iniciando monitoramento...');
      
      this.isMonitoring = true;
      
      // Configurar monitoramento a cada 5 minutos
      this.monitoringInterval = setInterval(async () => {
        await this.performMonitoringCheck();
      }, 5 * 60 * 1000);
      
      console.log('✅ [MemberTrackingMonitorServiceV2] Monitoramento iniciado');
      
    } catch (error) {
      console.error('❌ [MemberTrackingMonitorServiceV2] Erro ao iniciar monitoramento:', error);
      throw error;
    }
  }
  
  /**
   * 🛑 Para monitoramento
   */
  async stopMonitoring(): Promise<void> {
    if (!this.isMonitoring) {
      console.log('⚠️ [MemberTrackingMonitorServiceV2] Monitoramento não está ativo');
      return;
    }
    
    try {
      console.log('🛑 [MemberTrackingMonitorServiceV2] Parando monitoramento...');
      
      this.isMonitoring = false;
      
      if (this.monitoringInterval) {
        clearInterval(this.monitoringInterval);
        this.monitoringInterval = null;
      }
      
      console.log('✅ [MemberTrackingMonitorServiceV2] Monitoramento parado');
      
    } catch (error) {
      console.error('❌ [MemberTrackingMonitorServiceV2] Erro ao parar monitoramento:', error);
    }
  }
  
  /**
   * 🔍 Executa verificação de monitoramento
   */
  private async performMonitoringCheck(): Promise<void> {
    try {
      console.log('🔍 [MemberTrackingMonitorServiceV2] Executando verificação de monitoramento...');
      
      // Verificar integridade dos dados
      await this.checkDataIntegrity();
      
      // Verificar performance
      await this.checkPerformance();
      
      // Verificar alertas
      await this.checkAlerts();
      
      // Atualizar estatísticas
      this.updateStats();
      
      console.log('✅ [MemberTrackingMonitorServiceV2] Verificação de monitoramento concluída');
      
    } catch (error) {
      console.error('❌ [MemberTrackingMonitorServiceV2] Erro na verificação:', error);
      this.addAlert('error', 'Erro na verificação de monitoramento', { error: (error as Error).message });
    }
  }
  
  /**
   * 🔍 Verifica integridade dos dados
   */
  private async checkDataIntegrity(): Promise<void> {
    try {
      // Verificar se há dados órfãos
      const orphanedData = await this.findOrphanedData();
      if (orphanedData.length > 0) {
        this.addAlert('warning', `Dados órfãos encontrados: ${orphanedData.length}`, { orphanedData });
      }
      
      // Verificar consistência entre coleções
      const inconsistencies = await this.findDataInconsistencies();
      if (inconsistencies.length > 0) {
        this.addAlert('warning', `Inconsistências encontradas: ${inconsistencies.length}`, { inconsistencies });
      }
      
      // Verificar dados duplicados
      const duplicates = await this.findDuplicateData();
      if (duplicates.length > 0) {
        this.addAlert('warning', `Dados duplicados encontrados: ${duplicates.length}`, { duplicates });
      }
      
    } catch (error) {
      console.error('❌ [MemberTrackingMonitorServiceV2] Erro na verificação de integridade:', error);
      this.addAlert('error', 'Erro na verificação de integridade', { error: (error as Error).message });
    }
  }
  
  /**
   * ⚡ Verifica performance
   */
  private async checkPerformance(): Promise<void> {
    try {
      const startTime = Date.now();
      
      // Teste de performance - consulta simples
      await this.trackingIntegration.getGlobalStats();
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Atualizar estatísticas de performance
      this.stats.averageProcessingTime = (this.stats.averageProcessingTime + duration) / 2;
      
      // Alertar se performance estiver ruim
      if (duration > 5000) {
        this.addAlert('warning', `Performance degradada: ${duration}ms`, { duration });
      }
      
    } catch (error) {
      console.error('❌ [MemberTrackingMonitorServiceV2] Erro na verificação de performance:', error);
      this.addAlert('error', 'Erro na verificação de performance', { error: (error as Error).message });
    }
  }
  
  /**
   * 🚨 Verifica alertas
   */
  private async checkAlerts(): Promise<void> {
    try {
      // Verificar se há muitos alertas
      if (this.alerts.length > 100) {
        this.addAlert('warning', 'Muitos alertas acumulados', { alertCount: this.alerts.length });
      }
      
      // Verificar se há alertas críticos recentes
      const recentCriticalAlerts = this.alerts.filter(alert => 
        alert.type === 'error' && 
        (Date.now() - alert.timestamp.getTime()) < 24 * 60 * 60 * 1000 // Últimas 24 horas
      );
      
      if (recentCriticalAlerts.length > 10) {
        this.addAlert('error', 'Muitos alertas críticos recentes', { 
          criticalAlerts: recentCriticalAlerts.length 
        });
      }
      
    } catch (error) {
      console.error('❌ [MemberTrackingMonitorServiceV2] Erro na verificação de alertas:', error);
    }
  }
  
  /**
   * 🔍 Encontra dados órfãos
   */
  private async findOrphanedData(): Promise<any[]> {
    try {
      // Implementar lógica para encontrar dados órfãos
      // Por enquanto, retornar array vazio
      return [];
    } catch (error) {
      console.error('❌ [MemberTrackingMonitorServiceV2] Erro ao encontrar dados órfãos:', error);
      return [];
    }
  }
  
  /**
   * 🔍 Encontra inconsistências de dados
   */
  private async findDataInconsistencies(): Promise<any[]> {
    try {
      // Implementar lógica para encontrar inconsistências
      // Por enquanto, retornar array vazio
      return [];
    } catch (error) {
      console.error('❌ [MemberTrackingMonitorServiceV2] Erro ao encontrar inconsistências:', error);
      return [];
    }
  }
  
  /**
   * 🔍 Encontra dados duplicados
   */
  private async findDuplicateData(): Promise<any[]> {
    try {
      // Implementar lógica para encontrar dados duplicados
      // Por enquanto, retornar array vazio
      return [];
    } catch (error) {
      console.error('❌ [MemberTrackingMonitorServiceV2] Erro ao encontrar duplicados:', error);
      return [];
    }
  }
  
  /**
   * 📊 Atualiza estatísticas
   */
  private updateStats(): void {
    this.stats.lastActivity = new Date();
    this.stats.alertsCount = this.alerts.length;
    
    if (this.stats.totalEvents > 0) {
      this.stats.successRate = (this.stats.successfulEvents / this.stats.totalEvents) * 100;
    }
  }
  
  /**
   * 🚨 Adiciona alerta
   */
  addAlert(type: 'error' | 'warning' | 'info', message: string, metadata?: any): void {
    const alert: MonitoringAlert = {
      type,
      message,
      timestamp: new Date(),
      metadata
    };
    
    this.alerts.push(alert);
    
    // Manter apenas os últimos 1000 alertas
    if (this.alerts.length > 1000) {
      this.alerts = this.alerts.slice(-1000);
    }
    
    // Log do alerta
    const logMessage = `[${type.toUpperCase()}] ${message}`;
    if (type === 'error') {
      console.error(`🚨 [MemberTrackingMonitorServiceV2] ${logMessage}`);
    } else if (type === 'warning') {
      console.warn(`⚠️ [MemberTrackingMonitorServiceV2] ${logMessage}`);
    } else {
      console.log(`ℹ️ [MemberTrackingMonitorServiceV2] ${logMessage}`);
    }
  }
  
  /**
   * 📊 Obtém estatísticas de monitoramento
   */
  getMonitoringStats(): MonitoringStats {
    return { ...this.stats };
  }
  
  /**
   * 🚨 Obtém alertas
   */
  getAlerts(limit: number = 100): MonitoringAlert[] {
    return this.alerts.slice(-limit);
  }
  
  /**
   * 🚨 Obtém alertas por tipo
   */
  getAlertsByType(type: 'error' | 'warning' | 'info', limit: number = 100): MonitoringAlert[] {
    return this.alerts
      .filter(alert => alert.type === type)
      .slice(-limit);
  }
  
  /**
   * 🧹 Limpa alertas antigos
   */
  clearOldAlerts(daysToKeep: number = 7): void {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    
    this.alerts = this.alerts.filter(alert => alert.timestamp > cutoffDate);
    
    console.log(`🧹 [MemberTrackingMonitorServiceV2] Alertas antigos removidos (${daysToKeep} dias)`);
  }
  
  /**
   * 📊 Gera relatório de monitoramento
   */
  generateMonitoringReport(): {
    stats: MonitoringStats;
    alerts: MonitoringAlert[];
    recommendations: string[];
  } {
    const recommendations: string[] = [];
    
    // Recomendações baseadas em estatísticas
    if (this.stats.successRate < 95) {
      recommendations.push('Taxa de sucesso baixa - verificar logs de erro');
    }
    
    if (this.stats.averageProcessingTime > 3000) {
      recommendations.push('Performance degradada - otimizar consultas');
    }
    
    if (this.stats.alertsCount > 50) {
      recommendations.push('Muitos alertas - investigar problemas sistêmicos');
    }
    
    const recentErrors = this.getAlertsByType('error', 10);
    if (recentErrors.length > 5) {
      recommendations.push('Muitos erros recentes - verificar configuração');
    }
    
    return {
      stats: this.getMonitoringStats(),
      alerts: this.getAlerts(50),
      recommendations
    };
  }
  
  /**
   * 📈 Registra evento processado
   */
  recordEvent(success: boolean, processingTime: number): void {
    this.stats.totalEvents++;
    
    if (success) {
      this.stats.successfulEvents++;
    } else {
      this.stats.failedEvents++;
    }
    
    // Atualizar tempo médio de processamento
    this.stats.averageProcessingTime = (this.stats.averageProcessingTime + processingTime) / 2;
    
    this.stats.lastActivity = new Date();
  }
}
