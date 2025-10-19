import { injectable } from 'inversify';
import { GroupMemberHistoryServiceV2 } from '../services/v2/GroupMemberHistoryServiceV2';
import { ReentryDetectionServiceV2 } from '../services/v2/ReentryDetectionServiceV2';
import { EnhancedGroupHandlerV2 } from '../handlers/v2/EnhancedGroupHandlerV2';
import { GroupMemberV2 } from '../database/models/v2/GroupMemberV2Schema';
import { GroupMemberHistoryV2 } from '../database/models/v2/GroupMemberHistoryV2Schema';

/**
 * 🔗 GROUP MEMBER TRACKING INTEGRATION
 * 
 * Integração completa do sistema de rastreamento de membros
 * com todos os serviços e funcionalidades.
 */

export interface GroupMemberTrackingConfig {
  enableReentryDetection: boolean;
  enableSuspiciousPatternDetection: boolean;
  enableActivityReporting: boolean;
  enableHistoryCleanup: boolean;
  historyRetentionDays: number;
  suspiciousReentryThreshold: number;
  rapidReentryThresholdHours: number;
}

@injectable()
export class GroupMemberTrackingIntegration {
  private config: GroupMemberTrackingConfig;
  
  constructor(
    private historyService: GroupMemberHistoryServiceV2,
    private reentryService: ReentryDetectionServiceV2,
    private groupHandler: EnhancedGroupHandlerV2
  ) {
    this.config = {
      enableReentryDetection: true,
      enableSuspiciousPatternDetection: true,
      enableActivityReporting: true,
      enableHistoryCleanup: true,
      historyRetentionDays: 365,
      suspiciousReentryThreshold: 5,
      rapidReentryThresholdHours: 24
    };
  }
  
  /**
   * 🔧 Configura o sistema
   */
  configure(config: Partial<GroupMemberTrackingConfig>): void {
    this.config = { ...this.config, ...config };
    console.log('🔧 [GroupMemberTrackingIntegration] Configuração atualizada:', this.config);
  }
  
  /**
   * 🔄 Processa evento de grupo com análise completa
   */
  async processGroupEventWithAnalysis(event: {
    type: 'member_joined' | 'member_left' | 'member_removed' | 'member_added';
    groupId: string;
    participantId: string;
    participantName?: string;
    performedBy?: string;
    reason?: string;
    timestamp: Date;
  }): Promise<{
    processed: boolean;
    analysis?: any;
    recommendations?: string[];
    riskLevel?: 'low' | 'medium' | 'high';
  }> {
    try {
      console.log(`🔄 [GroupMemberTrackingIntegration] Processando evento: ${event.type} - ${event.participantId} em ${event.groupId}`);
      
      // Processar evento básico
      await this.groupHandler.processGroupEvent(event);
      
      let analysis = null;
      let recommendations: string[] = [];
      let riskLevel: 'low' | 'medium' | 'high' = 'low';
      
      // Análise adicional se habilitada
      if (this.config.enableReentryDetection && (event.type === 'member_joined' || event.type === 'member_added')) {
        analysis = await this.reentryService.analyzeReentry(event.groupId, event.participantId);
        recommendations = analysis.recommendations;
        riskLevel = analysis.riskLevel;
        
        console.log(`📊 [GroupMemberTrackingIntegration] Análise de reentrada:`, {
          isReentry: analysis.isReentry,
          pattern: analysis.reentryPattern,
          riskLevel: analysis.riskLevel
        });
      }
      
      // Detecção de padrões suspeitos se habilitada
      if (this.config.enableSuspiciousPatternDetection) {
        const suspiciousPatterns = await this.reentryService.detectSuspiciousPatterns(event.groupId);
        
        if (suspiciousPatterns.frequentReentries.length > 0) {
          console.log(`⚠️ [GroupMemberTrackingIntegration] Padrões suspeitos detectados:`, suspiciousPatterns);
        }
      }
      
      return {
        processed: true,
        analysis,
        recommendations,
        riskLevel
      };
      
    } catch (error) {
      console.error('❌ [GroupMemberTrackingIntegration] Erro ao processar evento:', error);
      return {
        processed: false
      };
    }
  }
  
  /**
   * 📊 Obtém relatório completo do grupo
   */
  async getGroupReport(groupId: string, startDate?: Date, endDate?: Date): Promise<{
    basicStats: any;
    reentryStats: any;
    suspiciousPatterns: any;
    activityReport: any;
    recommendations: string[];
  }> {
    try {
      console.log(`📊 [GroupMemberTrackingIntegration] Gerando relatório para grupo: ${groupId}`);
      
      // Estatísticas básicas
      const basicStats = await this.groupHandler.getGroupStats(groupId);
      
      // Estatísticas de reentrada
      const reentryStats = await this.reentryService.getGroupReentryStats(groupId);
      
      // Padrões suspeitos
      const suspiciousPatterns = await this.reentryService.detectSuspiciousPatterns(groupId);
      
      // Relatório de atividade
      const activityReport = await this.groupHandler.getActivityReport(
        groupId, 
        startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 dias atrás
        endDate || new Date()
      );
      
      // Gerar recomendações
      const recommendations = this.generateRecommendations(basicStats, reentryStats, suspiciousPatterns);
      
      return {
        basicStats,
        reentryStats,
        suspiciousPatterns,
        activityReport,
        recommendations
      };
      
    } catch (error) {
      console.error('❌ [GroupMemberTrackingIntegration] Erro ao gerar relatório:', error);
      return {
        basicStats: null,
        reentryStats: null,
        suspiciousPatterns: null,
        activityReport: null,
        recommendations: []
      };
    }
  }
  
  /**
   * 🔍 Verifica se usuário já foi do grupo
   */
  async hasUserBeenInGroup(groupId: string, userId: string): Promise<boolean> {
    try {
      return await this.historyService.hasUserBeenInGroup(groupId, userId);
    } catch (error) {
      console.error('❌ [GroupMemberTrackingIntegration] Erro ao verificar histórico:', error);
      return false;
    }
  }
  
  /**
   * 📚 Obtém histórico completo do usuário
   */
  async getUserHistory(groupId: string, userId: string): Promise<{
    groupHistory: any[];
    userHistory: any[];
    analysis: any;
  }> {
    try {
      const groupHistory = await this.historyService.getUserGroupHistory(groupId, userId);
      const userHistory = await this.historyService.getUserHistory(userId);
      const analysis = await this.reentryService.analyzeReentry(groupId, userId);
      
      return {
        groupHistory,
        userHistory,
        analysis
      };
    } catch (error) {
      console.error('❌ [GroupMemberTrackingIntegration] Erro ao obter histórico:', error);
      return {
        groupHistory: [],
        userHistory: [],
        analysis: null
      };
    }
  }
  
  /**
   * 🧹 Limpa dados antigos
   */
  async cleanupOldData(): Promise<{
    historyCleaned: number;
    membersCleaned: number;
  }> {
    try {
      if (!this.config.enableHistoryCleanup) {
        console.log('🧹 [GroupMemberTrackingIntegration] Limpeza de dados desabilitada');
        return { historyCleaned: 0, membersCleaned: 0 };
      }
      
      console.log(`🧹 [GroupMemberTrackingIntegration] Limpando dados antigos (${this.config.historyRetentionDays} dias)`);
      
      // Limpar histórico antigo
      const historyCleaned = await this.historyService.cleanOldHistory(this.config.historyRetentionDays);
      
      // Limpar membros inativos antigos
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.config.historyRetentionDays);
      
      const membersCleaned = await GroupMemberV2.deleteMany({
        isActive: false,
        leftAt: { $lt: cutoffDate }
      });
      
      console.log(`🧹 [GroupMemberTrackingIntegration] Limpeza concluída: ${historyCleaned} histórico, ${membersCleaned.deletedCount} membros`);
      
      return {
        historyCleaned,
        membersCleaned: membersCleaned.deletedCount
      };
      
    } catch (error) {
      console.error('❌ [GroupMemberTrackingIntegration] Erro na limpeza:', error);
      return { historyCleaned: 0, membersCleaned: 0 };
    }
  }
  
  /**
   * 📈 Obtém estatísticas globais
   */
  async getGlobalStats(): Promise<{
    totalGroups: number;
    totalMembers: number;
    totalHistoryEntries: number;
    totalReentries: number;
    suspiciousUsers: number;
  }> {
    try {
      const totalGroups = (await GroupMemberV2.distinct('groupId')).length;
      const totalMembers = await GroupMemberV2.countDocuments();
      const totalHistoryEntries = await GroupMemberHistoryV2.countDocuments();
      
      const reentryStats = await GroupMemberHistoryV2.aggregate([
        { $match: { 'context.isReentry': true } },
        { $group: { _id: null, count: { $sum: 1 } } }
      ]);
      
      const suspiciousPatterns = await this.reentryService.detectSuspiciousPatterns('global');
      const suspiciousUsers = suspiciousPatterns.frequentReentries.length + 
                             suspiciousPatterns.rapidReentries.length;
      
      return {
        totalGroups,
        totalMembers,
        totalHistoryEntries,
        totalReentries: reentryStats[0]?.count || 0,
        suspiciousUsers
      };
      
    } catch (error) {
      console.error('❌ [GroupMemberTrackingIntegration] Erro ao obter estatísticas globais:', error);
      return {
        totalGroups: 0,
        totalMembers: 0,
        totalHistoryEntries: 0,
        totalReentries: 0,
        suspiciousUsers: 0
      };
    }
  }
  
  /**
   * 💡 Gera recomendações baseadas nos dados
   */
  private generateRecommendations(basicStats: any, reentryStats: any, suspiciousPatterns: any): string[] {
    const recommendations: string[] = [];
    
    // Recomendações baseadas em estatísticas básicas
    if (basicStats && basicStats.totalReentries > 10) {
      recommendations.push('Grupo com muitas reentradas - considere revisar as regras');
    }
    
    // Recomendações baseadas em padrões suspeitos
    if (suspiciousPatterns.frequentReentries.length > 0) {
      recommendations.push('Usuários com reentradas frequentes detectados - monitorar comportamento');
    }
    
    if (suspiciousPatterns.rapidReentries.length > 0) {
      recommendations.push('Reentradas rápidas detectadas - verificar se há problemas técnicos');
    }
    
    if (suspiciousPatterns.removedAndReturned.length > 0) {
      recommendations.push('Usuários removidos que voltaram - revisar processo de moderação');
    }
    
    // Recomendações baseadas em estatísticas de reentrada
    if (reentryStats && reentryStats.averageReentriesPerUser > 3) {
      recommendations.push('Média de reentradas alta - analisar motivos de saída');
    }
    
    if (reentryStats && reentryStats.reentryPatterns.frequent > 5) {
      recommendations.push('Muitos usuários com padrão de reentrada frequente - investigar causas');
    }
    
    return recommendations;
  }
  
  /**
   * 🔄 Inicializa o sistema
   */
  async initialize(): Promise<void> {
    try {
      console.log('🔄 [GroupMemberTrackingIntegration] Inicializando sistema de rastreamento...');
      
      // Verificar conexão com banco de dados
      await GroupMemberV2.findOne();
      await GroupMemberHistoryV2.findOne();
      
      console.log('✅ [GroupMemberTrackingIntegration] Sistema inicializado com sucesso');
      
    } catch (error) {
      console.error('❌ [GroupMemberTrackingIntegration] Erro na inicialização:', error);
      throw error;
    }
  }
  
  /**
   * 🛑 Para o sistema
   */
  async shutdown(): Promise<void> {
    try {
      console.log('🛑 [GroupMemberTrackingIntegration] Parando sistema de rastreamento...');
      
      // Aqui você pode adicionar lógica de limpeza se necessário
      
      console.log('✅ [GroupMemberTrackingIntegration] Sistema parado com sucesso');
      
    } catch (error) {
      console.error('❌ [GroupMemberTrackingIntegration] Erro ao parar sistema:', error);
    }
  }
}
