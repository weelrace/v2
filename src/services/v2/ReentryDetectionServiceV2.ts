import { injectable } from 'inversify';
import { GroupMemberHistoryV2 } from '../../database/models/v2/GroupMemberHistoryV2Schema';
import { GroupMemberV2 } from '../../database/models/v2/GroupMemberV2Schema';

/**
 * 🔍 REENTRY DETECTION SERVICE V2
 * 
 * Serviço especializado para detectar e analisar reentradas de usuários
 * em grupos, incluindo padrões de comportamento e estatísticas.
 */

export interface ReentryAnalysis {
  isReentry: boolean;
  previousEntries: number;
  previousLeaves: number;
  lastLeftAt?: Date;
  lastJoinedAt?: Date;
  wasRemoved: boolean;
  timeBetweenEntries: number; // em milissegundos
  averageTimeInGroup: number; // em milissegundos
  totalTimeInGroup: number; // em milissegundos
  reentryPattern: 'frequent' | 'occasional' | 'rare' | 'first_time';
  riskLevel: 'low' | 'medium' | 'high';
  recommendations: string[];
}

export interface ReentryStats {
  totalReentries: number;
  uniqueUsers: number;
  averageReentriesPerUser: number;
  mostFrequentReentries: { userId: string; count: number; lastEntry: Date }[];
  reentryPatterns: {
    frequent: number; // > 5 reentradas
    occasional: number; // 2-5 reentradas
    rare: number; // 1 reentrada
    firstTime: number; // 0 reentradas
  };
  timeAnalysis: {
    averageTimeBetweenEntries: number;
    shortestTimeBetweenEntries: number;
    longestTimeBetweenEntries: number;
  };
}

@injectable()
export class ReentryDetectionServiceV2 {
  
  /**
   * 🔍 Analisa se é uma reentrada e fornece análise detalhada
   */
  async analyzeReentry(groupId: string, userId: string): Promise<ReentryAnalysis> {
    try {
      // Obter histórico completo do usuário no grupo
      const history = await GroupMemberHistoryV2.find({
        groupId,
        userId,
        isActive: true
      }).sort({ timestamp: -1 });
      
      if (history.length === 0) {
        return this.createFirstTimeAnalysis();
      }
      
      // Analisar padrões
      const entries = history.filter(h => h.action === 'joined' || h.action === 'added');
      const leaves = history.filter(h => h.action === 'left' || h.action === 'removed');
      
      const isReentry = entries.length > 0;
      const previousEntries = entries.length;
      const previousLeaves = leaves.length;
      
      // Calcular tempos
      const lastLeftAt = leaves[0]?.timestamp;
      const lastJoinedAt = entries[0]?.timestamp;
      const timeBetweenEntries = lastLeftAt ? Date.now() - lastLeftAt.getTime() : 0;
      
      // Calcular tempo total no grupo
      let totalTimeInGroup = 0;
      let averageTimeInGroup = 0;
      
      if (entries.length > 0 && leaves.length > 0) {
        for (let i = 0; i < Math.min(entries.length, leaves.length); i++) {
          const entry = entries[i];
          const leave = leaves[i];
          if (entry && leave) {
            totalTimeInGroup += leave.timestamp.getTime() - entry.timestamp.getTime();
          }
        }
        averageTimeInGroup = totalTimeInGroup / Math.min(entries.length, leaves.length);
      }
      
      // Determinar padrão de reentrada
      const reentryPattern = this.determineReentryPattern(previousEntries);
      
      // Calcular nível de risco
      const riskLevel = this.calculateRiskLevel(previousEntries, timeBetweenEntries, averageTimeInGroup);
      
      // Gerar recomendações
      const recommendations = this.generateRecommendations(reentryPattern, riskLevel, previousEntries);
      
      return {
        isReentry,
        previousEntries,
        previousLeaves,
        lastLeftAt,
        lastJoinedAt,
        wasRemoved: leaves[0]?.action === 'removed',
        timeBetweenEntries,
        averageTimeInGroup,
        totalTimeInGroup,
        reentryPattern,
        riskLevel,
        recommendations
      };
      
    } catch (error) {
      console.error('❌ [ReentryDetectionServiceV2] Erro ao analisar reentrada:', error);
      return this.createFirstTimeAnalysis();
    }
  }
  
  /**
   * 📊 Obtém estatísticas de reentrada do grupo
   */
  async getGroupReentryStats(groupId: string): Promise<ReentryStats> {
    try {
      // Obter todos os membros que já entraram no grupo
      const allMembers = await GroupMemberV2.find({ groupId });
      
      // Obter histórico de reentradas
      const reentries = await GroupMemberHistoryV2.find({
        groupId,
        'context.isReentry': true,
        isActive: true
      }).sort({ timestamp: -1 });
      
      const totalReentries = reentries.length;
      const uniqueUsers = new Set(reentries.map(r => r.userId)).size;
      const averageReentriesPerUser = uniqueUsers > 0 ? totalReentries / uniqueUsers : 0;
      
      // Encontrar usuários com mais reentradas
      const userReentryCounts = new Map<string, { count: number; lastEntry: Date }>();
      reentries.forEach(r => {
        const existing = userReentryCounts.get(r.userId);
        if (existing) {
          existing.count++;
          if (r.timestamp > existing.lastEntry) {
            existing.lastEntry = r.timestamp;
          }
        } else {
          userReentryCounts.set(r.userId, { count: 1, lastEntry: r.timestamp });
        }
      });
      
      const mostFrequentReentries = Array.from(userReentryCounts.entries())
        .map(([userId, data]) => ({ userId, ...data }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
      
      // Analisar padrões
      const reentryPatterns = {
        frequent: 0,
        occasional: 0,
        rare: 0,
        firstTime: 0
      };
      
      for (const [userId, data] of userReentryCounts) {
        if (data.count > 5) {
          reentryPatterns.frequent++;
        } else if (data.count >= 2) {
          reentryPatterns.occasional++;
        } else if (data.count === 1) {
          reentryPatterns.rare++;
        }
      }
      
      // Contar usuários que nunca reentraram
      const totalUsers = allMembers.length;
      const usersWithReentries = uniqueUsers;
      reentryPatterns.firstTime = totalUsers - usersWithReentries;
      
      // Analisar tempos entre entradas
      const timeAnalysis = await this.analyzeTimeBetweenEntries(groupId);
      
      return {
        totalReentries,
        uniqueUsers,
        averageReentriesPerUser,
        mostFrequentReentries,
        reentryPatterns,
        timeAnalysis
      };
      
    } catch (error) {
      console.error('❌ [ReentryDetectionServiceV2] Erro ao obter estatísticas:', error);
      return {
        totalReentries: 0,
        uniqueUsers: 0,
        averageReentriesPerUser: 0,
        mostFrequentReentries: [],
        reentryPatterns: { frequent: 0, occasional: 0, rare: 0, firstTime: 0 },
        timeAnalysis: { averageTimeBetweenEntries: 0, shortestTimeBetweenEntries: 0, longestTimeBetweenEntries: 0 }
      };
    }
  }
  
  /**
   * 🔍 Detecta usuários com padrões suspeitos de reentrada
   */
  async detectSuspiciousPatterns(groupId: string): Promise<{
    frequentReentries: { userId: string; count: number; pattern: string }[];
    rapidReentries: { userId: string; timeBetween: number; pattern: string }[];
    removedAndReturned: { userId: string; removedAt: Date; returnedAt: Date }[];
  }> {
    try {
      const history = await GroupMemberHistoryV2.find({
        groupId,
        isActive: true
      }).sort({ timestamp: -1 });
      
      // Agrupar por usuário
      const userHistory = new Map<string, any[]>();
      history.forEach(h => {
        if (!userHistory.has(h.userId)) {
          userHistory.set(h.userId, []);
        }
        userHistory.get(h.userId)!.push(h);
      });
      
      const frequentReentries: { userId: string; count: number; pattern: string }[] = [];
      const rapidReentries: { userId: string; timeBetween: number; pattern: string }[] = [];
      const removedAndReturned: { userId: string; removedAt: Date; returnedAt: Date }[] = [];
      
      for (const [userId, userHistoryData] of userHistory) {
        const entries = userHistoryData.filter((h: any) => h.action === 'joined' || h.action === 'added');
        const leaves = userHistoryData.filter((h: any) => h.action === 'left' || h.action === 'removed');
        
        // Detectar reentradas frequentes
        if (entries.length > 5) {
          frequentReentries.push({
            userId,
            count: entries.length,
            pattern: `Frequent reentry (${entries.length} times)`
          });
        }
        
        // Detectar reentradas rápidas
        for (let i = 0; i < entries.length - 1; i++) {
          const currentEntry = entries[i];
          const previousLeave = leaves.find((l: any) => l.timestamp < currentEntry.timestamp);
          
          if (previousLeave) {
            const timeBetween = currentEntry.timestamp.getTime() - previousLeave.timestamp.getTime();
            const hoursBetween = timeBetween / (1000 * 60 * 60);
            
            if (hoursBetween < 24) { // Menos de 24 horas
              rapidReentries.push({
                userId,
                timeBetween,
                pattern: `Rapid reentry (${hoursBetween.toFixed(1)}h)`
              });
            }
          }
        }
        
        // Detectar usuários que foram removidos e voltaram
        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          const previousRemoval = leaves.find((l: any) => 
            l.timestamp < entry.timestamp && 
            l.action === 'removed'
          );
          
          if (previousRemoval) {
            removedAndReturned.push({
              userId,
              removedAt: previousRemoval.timestamp,
              returnedAt: entry.timestamp
            });
          }
        }
      }
      
      return {
        frequentReentries,
        rapidReentries,
        removedAndReturned
      };
      
    } catch (error) {
      console.error('❌ [ReentryDetectionServiceV2] Erro ao detectar padrões suspeitos:', error);
      return {
        frequentReentries: [],
        rapidReentries: [],
        removedAndReturned: []
      };
    }
  }
  
  /**
   * 📈 Analisa tempo entre entradas
   */
  private async analyzeTimeBetweenEntries(groupId: string): Promise<{
    averageTimeBetweenEntries: number;
    shortestTimeBetweenEntries: number;
    longestTimeBetweenEntries: number;
  }> {
    try {
      const history = await GroupMemberHistoryV2.find({
        groupId,
        isActive: true
      }).sort({ timestamp: -1 });
      
      const timeBetweenEntries: number[] = [];
      
      // Agrupar por usuário
      const userHistory = new Map<string, any[]>();
      history.forEach(h => {
        if (!userHistory.has(h.userId)) {
          userHistory.set(h.userId, []);
        }
        userHistory.get(h.userId)!.push(h);
      });
      
      for (const [userId, userHistoryData] of userHistory) {
        const entries = userHistoryData.filter((h: any) => h.action === 'joined' || h.action === 'added');
        const leaves = userHistoryData.filter((h: any) => h.action === 'left' || h.action === 'removed');
        
        for (let i = 0; i < entries.length - 1; i++) {
          const currentEntry = entries[i];
          const previousLeave = leaves.find((l: any) => l.timestamp < currentEntry.timestamp);
          
          if (previousLeave) {
            const timeBetween = currentEntry.timestamp.getTime() - previousLeave.timestamp.getTime();
            timeBetweenEntries.push(timeBetween);
          }
        }
      }
      
      if (timeBetweenEntries.length === 0) {
        return {
          averageTimeBetweenEntries: 0,
          shortestTimeBetweenEntries: 0,
          longestTimeBetweenEntries: 0
        };
      }
      
      const average = timeBetweenEntries.reduce((a, b) => a + b, 0) / timeBetweenEntries.length;
      const shortest = Math.min(...timeBetweenEntries);
      const longest = Math.max(...timeBetweenEntries);
      
      return {
        averageTimeBetweenEntries: average,
        shortestTimeBetweenEntries: shortest,
        longestTimeBetweenEntries: longest
      };
      
    } catch (error) {
      console.error('❌ [ReentryDetectionServiceV2] Erro ao analisar tempos:', error);
      return {
        averageTimeBetweenEntries: 0,
        shortestTimeBetweenEntries: 0,
        longestTimeBetweenEntries: 0
      };
    }
  }
  
  /**
   * 🎯 Determina padrão de reentrada
   */
  private determineReentryPattern(previousEntries: number): 'frequent' | 'occasional' | 'rare' | 'first_time' {
    if (previousEntries === 0) return 'first_time';
    if (previousEntries === 1) return 'rare';
    if (previousEntries <= 5) return 'occasional';
    return 'frequent';
  }
  
  /**
   * ⚠️ Calcula nível de risco
   */
  private calculateRiskLevel(previousEntries: number, timeBetweenEntries: number, averageTimeInGroup: number): 'low' | 'medium' | 'high' {
    let riskScore = 0;
    
    // Pontuação baseada no número de reentradas
    if (previousEntries > 10) riskScore += 3;
    else if (previousEntries > 5) riskScore += 2;
    else if (previousEntries > 1) riskScore += 1;
    
    // Pontuação baseada no tempo entre entradas
    const hoursBetween = timeBetweenEntries / (1000 * 60 * 60);
    if (hoursBetween < 1) riskScore += 3; // Menos de 1 hora
    else if (hoursBetween < 24) riskScore += 2; // Menos de 1 dia
    else if (hoursBetween < 168) riskScore += 1; // Menos de 1 semana
    
    // Pontuação baseada no tempo médio no grupo
    const hoursInGroup = averageTimeInGroup / (1000 * 60 * 60);
    if (hoursInGroup < 1) riskScore += 2; // Menos de 1 hora no grupo
    else if (hoursInGroup < 24) riskScore += 1; // Menos de 1 dia no grupo
    
    if (riskScore >= 5) return 'high';
    if (riskScore >= 3) return 'medium';
    return 'low';
  }
  
  /**
   * 💡 Gera recomendações baseadas na análise
   */
  private generateRecommendations(
    pattern: string, 
    riskLevel: string, 
    previousEntries: number
  ): string[] {
    const recommendations: string[] = [];
    
    if (pattern === 'frequent') {
      recommendations.push('Usuário com muitas reentradas - considere monitoramento especial');
      recommendations.push('Verificar se há problemas com o usuário ou com o grupo');
    }
    
    if (riskLevel === 'high') {
      recommendations.push('Alto risco de comportamento problemático - monitorar de perto');
      recommendations.push('Considerar aplicar restrições temporárias');
    }
    
    if (previousEntries > 3) {
      recommendations.push('Usuário experiente - pode ser útil para moderação');
    }
    
    if (pattern === 'first_time') {
      recommendations.push('Primeira entrada - enviar mensagem de boas-vindas');
      recommendations.push('Explicar regras do grupo');
    }
    
    return recommendations;
  }
  
  /**
   * 🆕 Cria análise para primeira entrada
   */
  private createFirstTimeAnalysis(): ReentryAnalysis {
    return {
      isReentry: false,
      previousEntries: 0,
      previousLeaves: 0,
      wasRemoved: false,
      timeBetweenEntries: 0,
      averageTimeInGroup: 0,
      totalTimeInGroup: 0,
      reentryPattern: 'first_time',
      riskLevel: 'low',
      recommendations: [
        'Primeira entrada - enviar mensagem de boas-vindas',
        'Explicar regras do grupo',
        'Monitorar comportamento inicial'
      ]
    };
  }
}
