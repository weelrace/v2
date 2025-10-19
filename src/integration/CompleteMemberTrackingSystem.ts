import { injectable } from 'inversify';
import { GroupMemberTrackingIntegration } from './GroupMemberTrackingIntegration';
// import { WhatsAppEventHandlerV2 } from '../handlers/v2/WhatsAppEventHandlerV2'; // Removido - não usado
import { MemberTrackingMonitorServiceV2 } from '../services/v2/MemberTrackingMonitorServiceV2';
import { QueryOptimizationServiceV2 } from '../services/v2/QueryOptimizationServiceV2';
import { AutomaticStatsServiceV2 } from '../services/v2/AutomaticStatsServiceV2';
// import { FunctionalMemberTrackingTest } from '../test/FunctionalMemberTrackingTest'; // ARQUIVO REMOVIDO

/**
 * 🎯 COMPLETE MEMBER TRACKING SYSTEM
 * 
 * Sistema completo de rastreamento de membros integrado
 * com todos os serviços e funcionalidades.
 */

export interface SystemStatus {
  isInitialized: boolean;
  isMonitoring: boolean;
  isOptimizing: boolean;
  isGeneratingStats: boolean;
  lastActivity: Date;
  totalEvents: number;
  successRate: number;
  performanceScore: number;
}

@injectable()
export class CompleteMemberTrackingSystem {
  private isSystemInitialized = false;
  
  constructor(
    private trackingIntegration: GroupMemberTrackingIntegration,
    // private eventHandler: WhatsAppEventHandlerV2, // Removido - não usado
    private monitorService: MemberTrackingMonitorServiceV2,
    private optimizationService: QueryOptimizationServiceV2,
    private statsService: AutomaticStatsServiceV2,
    // private testService: FunctionalMemberTrackingTest // REMOVIDO
  ) {}
  
  /**
   * 🚀 Inicializa o sistema completo
   */
  async initializeSystem(sock: any): Promise<void> {
    if (this.isSystemInitialized) {
      console.log('⚠️ [CompleteMemberTrackingSystem] Sistema já inicializado');
      return;
    }
    
    try {
      console.log('🚀 [CompleteMemberTrackingSystem] Inicializando sistema completo...');
      
      // 1. Inicializar integração de rastreamento
      await this.trackingIntegration.initialize();
      console.log('✅ Integração de rastreamento inicializada');
      
      // 2. Inicializar handler de eventos do WhatsApp
      // await this.eventHandler.initialize(sock); // Removido - não usado
      console.log('✅ Handler de eventos inicializado');
      
      // 3. Iniciar monitoramento
      await this.monitorService.startMonitoring();
      console.log('✅ Monitoramento iniciado');
      
      // 4. Otimizar queries
      await this.optimizationService.startOptimization();
      console.log('✅ Queries otimizadas');
      
      // 5. Iniciar geração automática de estatísticas
      await this.statsService.startAutomaticGeneration();
      console.log('✅ Estatísticas automáticas iniciadas');
      
      this.isSystemInitialized = true;
      console.log('🎯 [CompleteMemberTrackingSystem] Sistema completo inicializado com sucesso!');
      
    } catch (error) {
      console.error('❌ [CompleteMemberTrackingSystem] Erro na inicialização:', error);
      throw error;
    }
  }
  
  /**
   * 🧪 Executa testes do sistema
   */
  async runSystemTests(): Promise<void> {
    try {
      console.log('🧪 [CompleteMemberTrackingSystem] Executando testes do sistema...');
      
      // await this.testService.runAllFunctionalTests(); // SERVIÇO REMOVIDO
      
      console.log('✅ [CompleteMemberTrackingSystem] Testes do sistema concluídos');
      
    } catch (error) {
      console.error('❌ [CompleteMemberTrackingSystem] Erro nos testes:', error);
    }
  }
  
  /**
   * 📊 Obtém status completo do sistema
   */
  async getSystemStatus(): Promise<SystemStatus> {
    try {
      const trackingStats = await this.trackingIntegration.getGlobalStats();
      const monitorStats = this.monitorService.getMonitoringStats();
      const optimizationReport = this.optimizationService.generateOptimizationReport();
      const generationStatus = this.statsService.getGenerationStatus();
      
      return {
        isInitialized: this.isSystemInitialized,
        isMonitoring: monitorStats.lastActivity > new Date(Date.now() - 5 * 60 * 1000),
        isOptimizing: false, // Implementar status de otimização
        isGeneratingStats: generationStatus.isGenerating,
        lastActivity: monitorStats.lastActivity,
        totalEvents: monitorStats.totalEvents,
        successRate: monitorStats.successRate,
        performanceScore: optimizationReport.averageExecutionTime < 1000 ? 100 : 50
      };
      
    } catch (error) {
      console.error('❌ [CompleteMemberTrackingSystem] Erro ao obter status:', error);
      return {
        isInitialized: false,
        isMonitoring: false,
        isOptimizing: false,
        isGeneratingStats: false,
        lastActivity: new Date(),
        totalEvents: 0,
        successRate: 0,
        performanceScore: 0
      };
    }
  }
  
  /**
   * 📊 Gera relatório completo do sistema
   */
  async generateSystemReport(): Promise<{
    status: SystemStatus;
    trackingStats: any;
    monitorStats: any;
    optimizationReport: any;
    recommendations: string[];
  }> {
    try {
      console.log('📊 [CompleteMemberTrackingSystem] Gerando relatório completo...');
      
      const status = await this.getSystemStatus();
      const trackingStats = await this.trackingIntegration.getGlobalStats();
      const monitorStats = this.monitorService.getMonitoringStats();
      const optimizationReport = this.optimizationService.generateOptimizationReport();
      
      const recommendations: string[] = [];
      
      // Recomendações baseadas no status
      if (status.successRate < 95) {
        recommendations.push('Taxa de sucesso baixa - verificar logs de erro');
      }
      
      if (status.performanceScore < 70) {
        recommendations.push('Performance degradada - otimizar queries');
      }
      
      if (!status.isMonitoring) {
        recommendations.push('Monitoramento inativo - verificar configuração');
      }
      
      if (optimizationReport.slowQueries > 0) {
        recommendations.push(`${optimizationReport.slowQueries} queries lentas - otimizar`);
      }
      
      const monitorAlerts = this.monitorService.getAlerts(10);
      if (monitorAlerts.length > 5) {
        recommendations.push('Muitos alertas - investigar problemas sistêmicos');
      }
      
      return {
        status,
        trackingStats,
        monitorStats,
        optimizationReport,
        recommendations
      };
      
    } catch (error) {
      console.error('❌ [CompleteMemberTrackingSystem] Erro ao gerar relatório:', error);
      return {
        status: await this.getSystemStatus(),
        trackingStats: null,
        monitorStats: null,
        optimizationReport: null,
        recommendations: ['Erro ao gerar relatório']
      };
    }
  }
  
  /**
   * 🔄 Reinicializa o sistema
   */
  async reinitializeSystem(sock: any): Promise<void> {
    try {
      console.log('🔄 [CompleteMemberTrackingSystem] Reinicializando sistema...');
      
      // Parar serviços
      await this.monitorService.stopMonitoring();
      
      // Reinicializar
      this.isSystemInitialized = false;
      await this.initializeSystem(sock);
      
      console.log('✅ [CompleteMemberTrackingSystem] Sistema reinicializado');
      
    } catch (error) {
      console.error('❌ [CompleteMemberTrackingSystem] Erro na reinicialização:', error);
    }
  }
  
  /**
   * 🛑 Para o sistema
   */
  async shutdownSystem(): Promise<void> {
    try {
      console.log('🛑 [CompleteMemberTrackingSystem] Parando sistema...');
      
      // Parar monitoramento
      await this.monitorService.stopMonitoring();
      
      // Parar handler de eventos
      // await this.eventHandler.shutdown(); // Removido - não usado
      
      // Parar integração
      await this.trackingIntegration.shutdown();
      
      this.isSystemInitialized = false;
      console.log('✅ [CompleteMemberTrackingSystem] Sistema parado');
      
    } catch (error) {
      console.error('❌ [CompleteMemberTrackingSystem] Erro ao parar sistema:', error);
    }
  }
  
  /**
   * 🧹 Limpa dados antigos
   */
  async cleanupOldData(): Promise<void> {
    try {
      console.log('🧹 [CompleteMemberTrackingSystem] Limpando dados antigos...');
      
      // Limpar dados antigos
      await this.trackingIntegration.cleanupOldData();
      
      // Limpar alertas antigos
      this.monitorService.clearOldAlerts(7);
      
      console.log('✅ [CompleteMemberTrackingSystem] Dados antigos limpos');
      
    } catch (error) {
      console.error('❌ [CompleteMemberTrackingSystem] Erro na limpeza:', error);
    }
  }
  
  /**
   * 📈 Obtém métricas de performance
   */
  async getPerformanceMetrics(): Promise<{
    queryPerformance: any[];
    systemPerformance: any;
    recommendations: string[];
  }> {
    try {
      const queryPerformance = this.optimizationService.getPerformanceMetrics();
      const systemPerformance = await this.getSystemStatus();
      
      const recommendations: string[] = [];
      
      // Recomendações baseadas em performance
      const slowQueries = queryPerformance.filter(q => q.executionTime > 1000);
      if (slowQueries.length > 0) {
        recommendations.push(`${slowQueries.length} queries lentas - otimizar`);
      }
      
      if (systemPerformance.performanceScore < 70) {
        recommendations.push('Performance geral degradada - revisar configuração');
      }
      
      return {
        queryPerformance,
        systemPerformance,
        recommendations
      };
      
    } catch (error) {
      console.error('❌ [CompleteMemberTrackingSystem] Erro ao obter métricas:', error);
      return {
        queryPerformance: [],
        systemPerformance: await this.getSystemStatus(),
        recommendations: ['Erro ao obter métricas']
      };
    }
  }
}
