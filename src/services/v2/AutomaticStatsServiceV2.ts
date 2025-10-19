import { injectable } from 'inversify';
import { GroupMemberTrackingIntegration } from '../../integration/GroupMemberTrackingIntegration';
import { GroupMemberHistoryServiceV2 } from './GroupMemberHistoryServiceV2';
import { ReentryDetectionServiceV2 } from './ReentryDetectionServiceV2';

/**
 * 📊 AUTOMATIC STATS SERVICE V2
 * 
 * Serviço para gerar estatísticas automáticas de entrada/saída
 * de membros, incluindo métricas diárias e análises de comportamento.
 */

export interface DailyStats {
  date: string;
  groupId: string;
  newMembers: number;
  leftMembers: number;
  removedMembers: number;
  addedMembers: number;
  reentries: number;
  uniqueUsers: number;
  averageTimeInGroup: number;
  mostActiveUsers: { userId: string; actions: number }[];
  peakActivityHour: number;
  mostUsedAction: string;
}

export interface WeeklyStats {
  week: string;
  groupId: string;
  totalEvents: number;
  newMembers: number;
  leftMembers: number;
  removedMembers: number;
  addedMembers: number;
  reentries: number;
  averageDailyEvents: number;
  growthRate: number;
  retentionRate: number;
  churnRate: number;
}

export interface MonthlyStats {
  month: string;
  groupId: string;
  totalEvents: number;
  newMembers: number;
  leftMembers: number;
  removedMembers: number;
  addedMembers: number;
  reentries: number;
  averageWeeklyEvents: number;
  growthRate: number;
  retentionRate: number;
  churnRate: number;
  topReentryUsers: { userId: string; reentries: number }[];
  averageTimeInGroup: number;
}

@injectable()
export class AutomaticStatsServiceV2 {
  private isGenerating = false;
  private lastGeneration: Date | null = null;
  
  constructor(
    private trackingIntegration: GroupMemberTrackingIntegration,
    private historyService: GroupMemberHistoryServiceV2,
    private reentryService: ReentryDetectionServiceV2
  ) {}
  
  /**
   * 🔄 Inicia geração automática de estatísticas
   */
  async startAutomaticGeneration(): Promise<void> {
    if (this.isGenerating) {
      console.log('⚠️ [AutomaticStatsServiceV2] Geração automática já ativa');
      return;
    }
    
    try {
      console.log('🔄 [AutomaticStatsServiceV2] Iniciando geração automática de estatísticas...');
      
      this.isGenerating = true;
      
      // Gerar estatísticas diárias
      await this.generateDailyStats();
      
      // Gerar estatísticas semanais (se for domingo)
      if (new Date().getDay() === 0) {
        await this.generateWeeklyStats();
      }
      
      // Gerar estatísticas mensais (se for dia 1)
      if (new Date().getDate() === 1) {
        await this.generateMonthlyStats();
      }
      
      this.lastGeneration = new Date();
      console.log('✅ [AutomaticStatsServiceV2] Geração automática concluída');
      
    } catch (error) {
      console.error('❌ [AutomaticStatsServiceV2] Erro na geração automática:', error);
    } finally {
      this.isGenerating = false;
    }
  }
  
  /**
   * 📊 Gera estatísticas diárias
   */
  async generateDailyStats(): Promise<DailyStats[]> {
    try {
      console.log('📊 [AutomaticStatsServiceV2] Gerando estatísticas diárias...');
      
      const today = new Date();
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
      
      // Obter todos os grupos
      const groups = await this.getAllGroups();
      const dailyStats: DailyStats[] = [];
      
      for (const groupId of groups) {
        const stats = await this.calculateDailyStatsForGroup(groupId, startOfDay, endOfDay);
        dailyStats.push(stats);
      }
      
      // Salvar estatísticas diárias
      await this.saveDailyStats(dailyStats);
      
      console.log(`✅ [AutomaticStatsServiceV2] Estatísticas diárias geradas para ${dailyStats.length} grupos`);
      
      return dailyStats;
      
    } catch (error) {
      console.error('❌ [AutomaticStatsServiceV2] Erro ao gerar estatísticas diárias:', error);
      return [];
    }
  }
  
  /**
   * 📊 Gera estatísticas semanais
   */
  async generateWeeklyStats(): Promise<WeeklyStats[]> {
    try {
      console.log('📊 [AutomaticStatsServiceV2] Gerando estatísticas semanais...');
      
      const today = new Date();
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      startOfWeek.setHours(0, 0, 0, 0);
      
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 7);
      
      // Obter todos os grupos
      const groups = await this.getAllGroups();
      const weeklyStats: WeeklyStats[] = [];
      
      for (const groupId of groups) {
        const stats = await this.calculateWeeklyStatsForGroup(groupId, startOfWeek, endOfWeek);
        weeklyStats.push(stats);
      }
      
      // Salvar estatísticas semanais
      await this.saveWeeklyStats(weeklyStats);
      
      console.log(`✅ [AutomaticStatsServiceV2] Estatísticas semanais geradas para ${weeklyStats.length} grupos`);
      
      return weeklyStats;
      
    } catch (error) {
      console.error('❌ [AutomaticStatsServiceV2] Erro ao gerar estatísticas semanais:', error);
      return [];
    }
  }
  
  /**
   * 📊 Gera estatísticas mensais
   */
  async generateMonthlyStats(): Promise<MonthlyStats[]> {
    try {
      console.log('📊 [AutomaticStatsServiceV2] Gerando estatísticas mensais...');
      
      const today = new Date();
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
      
      // Obter todos os grupos
      const groups = await this.getAllGroups();
      const monthlyStats: MonthlyStats[] = [];
      
      for (const groupId of groups) {
        const stats = await this.calculateMonthlyStatsForGroup(groupId, startOfMonth, endOfMonth);
        monthlyStats.push(stats);
      }
      
      // Salvar estatísticas mensais
      await this.saveMonthlyStats(monthlyStats);
      
      console.log(`✅ [AutomaticStatsServiceV2] Estatísticas mensais geradas para ${monthlyStats.length} grupos`);
      
      return monthlyStats;
      
    } catch (error) {
      console.error('❌ [AutomaticStatsServiceV2] Erro ao gerar estatísticas mensais:', error);
      return [];
    }
  }
  
  /**
   * 📊 Calcula estatísticas diárias para um grupo
   */
  private async calculateDailyStatsForGroup(groupId: string, startDate: Date, endDate: Date): Promise<DailyStats> {
    try {
      // Obter histórico do grupo para o período
      const history = await this.historyService.getGroupHistory(groupId, 1000);
      const dailyHistory = history.filter(h => 
        h.timestamp >= startDate && h.timestamp < endDate
      );
      
      // Calcular métricas
      const newMembers = dailyHistory.filter(h => h.action === 'joined').length;
      const leftMembers = dailyHistory.filter(h => h.action === 'left').length;
      const removedMembers = dailyHistory.filter(h => h.action === 'removed').length;
      const addedMembers = dailyHistory.filter(h => h.action === 'added').length;
      const reentries = dailyHistory.filter(h => h.context.isReentry).length;
      
      // Usuários únicos
      const uniqueUsers = new Set(dailyHistory.map(h => h.userId)).size;
      
      // Tempo médio no grupo
      const averageTimeInGroup = await this.calculateAverageTimeInGroup(groupId, dailyHistory);
      
      // Usuários mais ativos
      const userActivity = new Map<string, number>();
      dailyHistory.forEach(h => {
        const count = userActivity.get(h.userId) || 0;
        userActivity.set(h.userId, count + 1);
      });
      
      const mostActiveUsers = Array.from(userActivity.entries())
        .map(([userId, actions]) => ({ userId, actions }))
        .sort((a, b) => b.actions - a.actions)
        .slice(0, 5);
      
      // Hora de pico de atividade
      const peakActivityHour = this.calculatePeakActivityHour(dailyHistory);
      
      // Ação mais usada
      const actionCounts = new Map<string, number>();
      dailyHistory.forEach(h => {
        const count = actionCounts.get(h.action) || 0;
        actionCounts.set(h.action, count + 1);
      });
      
      const mostUsedAction = Array.from(actionCounts.entries())
        .sort((a, b) => b[1] - a[1])[0]?.[0] || 'joined';
      
      return {
        date: startDate.toISOString().split('T')[0],
        groupId,
        newMembers,
        leftMembers,
        removedMembers,
        addedMembers,
        reentries,
        uniqueUsers,
        averageTimeInGroup,
        mostActiveUsers,
        peakActivityHour,
        mostUsedAction
      };
      
    } catch (error) {
      console.error(`❌ [AutomaticStatsServiceV2] Erro ao calcular estatísticas diárias para ${groupId}:`, error);
      return {
        date: startDate.toISOString().split('T')[0],
        groupId,
        newMembers: 0,
        leftMembers: 0,
        removedMembers: 0,
        addedMembers: 0,
        reentries: 0,
        uniqueUsers: 0,
        averageTimeInGroup: 0,
        mostActiveUsers: [],
        peakActivityHour: 0,
        mostUsedAction: 'joined'
      };
    }
  }
  
  /**
   * 📊 Calcula estatísticas semanais para um grupo
   */
  private async calculateWeeklyStatsForGroup(groupId: string, startDate: Date, endDate: Date): Promise<WeeklyStats> {
    try {
      // Obter histórico do grupo para o período
      const history = await this.historyService.getGroupHistory(groupId, 1000);
      const weeklyHistory = history.filter(h => 
        h.timestamp >= startDate && h.timestamp < endDate
      );
      
      // Calcular métricas
      const totalEvents = weeklyHistory.length;
      const newMembers = weeklyHistory.filter(h => h.action === 'joined').length;
      const leftMembers = weeklyHistory.filter(h => h.action === 'left').length;
      const removedMembers = weeklyHistory.filter(h => h.action === 'removed').length;
      const addedMembers = weeklyHistory.filter(h => h.action === 'added').length;
      const reentries = weeklyHistory.filter(h => h.context.isReentry).length;
      
      // Métricas calculadas
      const averageDailyEvents = totalEvents / 7;
      const growthRate = this.calculateGrowthRate(newMembers, leftMembers);
      const retentionRate = this.calculateRetentionRate(weeklyHistory);
      const churnRate = this.calculateChurnRate(leftMembers, removedMembers, newMembers);
      
      return {
        week: startDate.toISOString().split('T')[0],
        groupId,
        totalEvents,
        newMembers,
        leftMembers,
        removedMembers,
        addedMembers,
        reentries,
        averageDailyEvents,
        growthRate,
        retentionRate,
        churnRate
      };
      
    } catch (error) {
      console.error(`❌ [AutomaticStatsServiceV2] Erro ao calcular estatísticas semanais para ${groupId}:`, error);
      return {
        week: startDate.toISOString().split('T')[0],
        groupId,
        totalEvents: 0,
        newMembers: 0,
        leftMembers: 0,
        removedMembers: 0,
        addedMembers: 0,
        reentries: 0,
        averageDailyEvents: 0,
        growthRate: 0,
        retentionRate: 0,
        churnRate: 0
      };
    }
  }
  
  /**
   * 📊 Calcula estatísticas mensais para um grupo
   */
  private async calculateMonthlyStatsForGroup(groupId: string, startDate: Date, endDate: Date): Promise<MonthlyStats> {
    try {
      // Obter histórico do grupo para o período
      const history = await this.historyService.getGroupHistory(groupId, 1000);
      const monthlyHistory = history.filter(h => 
        h.timestamp >= startDate && h.timestamp < endDate
      );
      
      // Calcular métricas
      const totalEvents = monthlyHistory.length;
      const newMembers = monthlyHistory.filter(h => h.action === 'joined').length;
      const leftMembers = monthlyHistory.filter(h => h.action === 'left').length;
      const removedMembers = monthlyHistory.filter(h => h.action === 'removed').length;
      const addedMembers = monthlyHistory.filter(h => h.action === 'added').length;
      const reentries = monthlyHistory.filter(h => h.context.isReentry).length;
      
      // Métricas calculadas
      const averageWeeklyEvents = totalEvents / 4;
      const growthRate = this.calculateGrowthRate(newMembers, leftMembers);
      const retentionRate = this.calculateRetentionRate(monthlyHistory);
      const churnRate = this.calculateChurnRate(leftMembers, removedMembers, newMembers);
      
      // Top usuários com reentradas
      const reentryUsers = new Map<string, number>();
      monthlyHistory.filter(h => h.context.isReentry).forEach(h => {
        const count = reentryUsers.get(h.userId) || 0;
        reentryUsers.set(h.userId, count + 1);
      });
      
      const topReentryUsers = Array.from(reentryUsers.entries())
        .map(([userId, reentries]) => ({ userId, reentries }))
        .sort((a, b) => b.reentries - a.reentries)
        .slice(0, 10);
      
      // Tempo médio no grupo
      const averageTimeInGroup = await this.calculateAverageTimeInGroup(groupId, monthlyHistory);
      
      return {
        month: startDate.toISOString().split('T')[0],
        groupId,
        totalEvents,
        newMembers,
        leftMembers,
        removedMembers,
        addedMembers,
        reentries,
        averageWeeklyEvents,
        growthRate,
        retentionRate,
        churnRate,
        topReentryUsers,
        averageTimeInGroup
      };
      
    } catch (error) {
      console.error(`❌ [AutomaticStatsServiceV2] Erro ao calcular estatísticas mensais para ${groupId}:`, error);
      return {
        month: startDate.toISOString().split('T')[0],
        groupId,
        totalEvents: 0,
        newMembers: 0,
        leftMembers: 0,
        removedMembers: 0,
        addedMembers: 0,
        reentries: 0,
        averageWeeklyEvents: 0,
        growthRate: 0,
        retentionRate: 0,
        churnRate: 0,
        topReentryUsers: [],
        averageTimeInGroup: 0
      };
    }
  }
  
  /**
   * 📊 Calcula tempo médio no grupo
   */
  private async calculateAverageTimeInGroup(groupId: string, history: any[]): Promise<number> {
    try {
      // Implementar lógica para calcular tempo médio no grupo
      // Por enquanto, retornar valor padrão
      return 0;
    } catch (error) {
      console.error('❌ [AutomaticStatsServiceV2] Erro ao calcular tempo médio no grupo:', error);
      return 0;
    }
  }
  
  /**
   * 📊 Calcula hora de pico de atividade
   */
  private calculatePeakActivityHour(history: any[]): number {
    try {
      const hourCounts = new Map<number, number>();
      
      history.forEach(h => {
        const hour = h.timestamp.getHours();
        const count = hourCounts.get(hour) || 0;
        hourCounts.set(hour, count + 1);
      });
      
      const peakHour = Array.from(hourCounts.entries())
        .sort((a, b) => b[1] - a[1])[0]?.[0] || 12;
      
      return peakHour;
    } catch (error) {
      console.error('❌ [AutomaticStatsServiceV2] Erro ao calcular hora de pico:', error);
      return 12;
    }
  }
  
  /**
   * 📊 Calcula taxa de crescimento
   */
  private calculateGrowthRate(newMembers: number, leftMembers: number): number {
    if (newMembers === 0) return 0;
    return ((newMembers - leftMembers) / newMembers) * 100;
  }
  
  /**
   * 📊 Calcula taxa de retenção
   */
  private calculateRetentionRate(history: any[]): number {
    // Implementar lógica para calcular taxa de retenção
    return 0;
  }
  
  /**
   * 📊 Calcula taxa de churn
   */
  private calculateChurnRate(leftMembers: number, removedMembers: number, newMembers: number): number {
    if (newMembers === 0) return 0;
    return ((leftMembers + removedMembers) / newMembers) * 100;
  }
  
  /**
   * 📊 Obtém todos os grupos
   */
  private async getAllGroups(): Promise<string[]> {
    try {
      // Implementar lógica para obter todos os grupos
      // Por enquanto, retornar array vazio
      return [];
    } catch (error) {
      console.error('❌ [AutomaticStatsServiceV2] Erro ao obter grupos:', error);
      return [];
    }
  }
  
  /**
   * 💾 Salva estatísticas diárias
   */
  private async saveDailyStats(stats: DailyStats[]): Promise<void> {
    try {
      // Implementar lógica para salvar estatísticas diárias
      console.log(`💾 [AutomaticStatsServiceV2] Salvando ${stats.length} estatísticas diárias`);
    } catch (error) {
      console.error('❌ [AutomaticStatsServiceV2] Erro ao salvar estatísticas diárias:', error);
    }
  }
  
  /**
   * 💾 Salva estatísticas semanais
   */
  private async saveWeeklyStats(stats: WeeklyStats[]): Promise<void> {
    try {
      // Implementar lógica para salvar estatísticas semanais
      console.log(`💾 [AutomaticStatsServiceV2] Salvando ${stats.length} estatísticas semanais`);
    } catch (error) {
      console.error('❌ [AutomaticStatsServiceV2] Erro ao salvar estatísticas semanais:', error);
    }
  }
  
  /**
   * 💾 Salva estatísticas mensais
   */
  private async saveMonthlyStats(stats: MonthlyStats[]): Promise<void> {
    try {
      // Implementar lógica para salvar estatísticas mensais
      console.log(`💾 [AutomaticStatsServiceV2] Salvando ${stats.length} estatísticas mensais`);
    } catch (error) {
      console.error('❌ [AutomaticStatsServiceV2] Erro ao salvar estatísticas mensais:', error);
    }
  }
  
  /**
   * 📊 Obtém status da geração automática
   */
  getGenerationStatus(): {
    isGenerating: boolean;
    lastGeneration: Date | null;
  } {
    return {
      isGenerating: this.isGenerating,
      lastGeneration: this.lastGeneration
    };
  }
}
