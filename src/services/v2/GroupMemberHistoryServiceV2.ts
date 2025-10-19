import { injectable } from 'inversify';
import { GroupMemberHistoryV2, IGroupMemberHistoryV2 } from '../../database/models/v2/GroupMemberHistoryV2Schema';
import { GroupMemberV2, IGroupMemberV2 } from '../../database/models/v2/GroupMemberV2Schema';

/**
 * 📚 GROUP MEMBER HISTORY SERVICE V2
 * 
 * Serviço para gerenciar histórico completo de entrada/saída de membros dos grupos.
 * Permite rastrear reentradas, estatísticas e auditoria completa.
 */

export interface MemberActionData {
  groupId: string;
  userId: string;
  action: 'joined' | 'left' | 'removed' | 'added';
  performedBy?: string;
  reason?: string;
  userData?: {
    pushName?: string;
    isAdmin?: boolean;
    isSuperAdmin?: boolean;
    profilePicUrl?: string;
  };
  groupData?: {
    name: string;
    participantCount: number;
    admins: string[];
    owner: string;
  };
}

export interface ReentryCheckResult {
  isReentry: boolean;
  previousEntries: number;
  lastLeftAt?: Date;
  wasRemoved: boolean;
  lastAction?: string;
  totalTimeInGroup?: number;
}

@injectable()
export class GroupMemberHistoryServiceV2 {
  
  /**
   * 📝 Registra uma ação de membro no histórico
   */
  async recordMemberAction(data: MemberActionData): Promise<IGroupMemberHistoryV2 | null> {
    try {
      // Verificar se é uma reentrada
      const reentryCheck = await this.checkReentry(data.groupId, data.userId);
      
      // Buscar dados do grupo se não fornecidos
      let groupData = data.groupData;
      if (!groupData) {
        groupData = await this.getGroupData(data.groupId);
      }
      
      // Buscar dados do usuário se não fornecidos
      let userData = data.userData;
      if (!userData) {
        userData = await this.getUserData(data.userId);
      }
      
      const historyEntry = new GroupMemberHistoryV2({
        groupId: data.groupId,
        userId: data.userId,
        action: data.action,
        timestamp: new Date(),
        performedBy: data.performedBy,
        reason: data.reason,
        userData: {
          pushName: userData?.pushName,
          isAdmin: userData?.isAdmin || false,
          isSuperAdmin: userData?.isSuperAdmin || false,
          profilePicUrl: userData?.profilePicUrl
        },
        groupData: {
          name: groupData?.name || 'Grupo Desconhecido',
          participantCount: groupData?.participantCount || 0,
          admins: groupData?.admins || [],
          owner: groupData?.owner || ''
        },
        context: {
          isReentry: reentryCheck.isReentry,
          previousEntries: reentryCheck.previousEntries,
          lastLeftAt: reentryCheck.lastLeftAt,
          wasRemoved: reentryCheck.wasRemoved
        }
      });
      
      const savedEntry = await historyEntry.save();
      
      console.log(`📚 [GroupMemberHistoryServiceV2] Ação registrada: ${data.action} - ${data.userId} em ${data.groupId}`);
      
      return savedEntry;
      
    } catch (error) {
      console.error('❌ [GroupMemberHistoryServiceV2] Erro ao registrar ação:', error);
      return null;
    }
  }
  
  /**
   * 🔍 Verifica se é uma reentrada
   */
  async checkReentry(groupId: string, userId: string): Promise<ReentryCheckResult> {
    try {
      const history = await GroupMemberHistoryV2.find({
        groupId,
        userId,
        isActive: true
      }).sort({ timestamp: -1 });
      
      if (history.length === 0) {
        return {
          isReentry: false,
          previousEntries: 0,
          wasRemoved: false
        };
      }
      
      // Contar entradas
      const entries = history.filter(h => h.action === 'joined' || h.action === 'added');
      const leaves = history.filter(h => h.action === 'left' || h.action === 'removed');
      
      // Verificar se a última ação foi saída
      const lastAction = history[0];
      const isReentry = lastAction.action === 'left' || lastAction.action === 'removed';
      
      // Encontrar última saída
      const lastLeave = leaves[0];
      const wasRemoved = lastLeave?.action === 'removed';
      
      // Calcular tempo total no grupo
      let totalTimeInGroup = 0;
      if (entries.length > 0 && leaves.length > 0) {
        const firstEntry = entries[entries.length - 1];
        const lastLeave = leaves[0];
        totalTimeInGroup = lastLeave.timestamp.getTime() - firstEntry.timestamp.getTime();
      }
      
      return {
        isReentry,
        previousEntries: entries.length,
        lastLeftAt: lastLeave?.timestamp,
        wasRemoved,
        lastAction: lastAction?.action,
        totalTimeInGroup
      };
      
    } catch (error) {
      console.error('❌ [GroupMemberHistoryServiceV2] Erro ao verificar reentrada:', error);
      return {
        isReentry: false,
        previousEntries: 0,
        wasRemoved: false
      };
    }
  }
  
  /**
   * 📊 Obtém histórico de um usuário em um grupo
   */
  async getUserGroupHistory(groupId: string, userId: string, limit: number = 50): Promise<IGroupMemberHistoryV2[]> {
    try {
      return await GroupMemberHistoryV2.find({ userId, groupId }).sort({ timestamp: -1 })
        .limit(limit);
    } catch (error) {
      console.error('❌ [GroupMemberHistoryServiceV2] Erro ao obter histórico do usuário:', error);
      return [];
    }
  }
  
  /**
   * 📊 Obtém histórico de um grupo
   */
  async getGroupHistory(groupId: string, limit: number = 100): Promise<IGroupMemberHistoryV2[]> {
    try {
      return await GroupMemberHistoryV2.find({ groupId }).sort({ timestamp: -1 }).limit(limit);
    } catch (error) {
      console.error('❌ [GroupMemberHistoryServiceV2] Erro ao obter histórico do grupo:', error);
      return [];
    }
  }
  
  /**
   * 📊 Obtém estatísticas de um grupo
   */
  async getGroupStats(groupId: string, startDate?: Date, endDate?: Date): Promise<any[]> {
    try {
      return await GroupMemberHistoryV2.aggregate([
        { $match: { groupId, timestamp: { $gte: startDate, $lte: endDate } } },
        {
          $group: {
            _id: '$groupId',
            totalEntries: { $sum: 1 },
            joins: { $sum: { $cond: [{ $in: ['$action', ['joined', 'added']] }, 1, 0] } },
            leaves: { $sum: { $cond: [{ $in: ['$action', ['left', 'removed']] }, 1, 0] } }
          }
        }
      ]);
    } catch (error) {
      console.error('❌ [GroupMemberHistoryServiceV2] Erro ao obter estatísticas do grupo:', error);
      return [];
    }
  }
  
  /**
   * 🔄 Obtém reentradas de um grupo
   */
  async getGroupReentries(groupId: string): Promise<IGroupMemberHistoryV2[]> {
    try {
      return await GroupMemberHistoryV2.find({ 
        groupId, 
        'context.isReentry': true 
      }).sort({ timestamp: -1 });
    } catch (error) {
      console.error('❌ [GroupMemberHistoryServiceV2] Erro ao obter reentradas:', error);
      return [];
    }
  }
  
  /**
   * 👤 Obtém histórico de um usuário em todos os grupos
   */
  async getUserHistory(userId: string, limit: number = 100): Promise<IGroupMemberHistoryV2[]> {
    try {
      return await GroupMemberHistoryV2.find({ userId }).sort({ timestamp: -1 }).limit(limit);
    } catch (error) {
      console.error('❌ [GroupMemberHistoryServiceV2] Erro ao obter histórico do usuário:', error);
      return [];
    }
  }
  
  /**
   * 📈 Obtém estatísticas de reentrada
   */
  async getReentryStats(groupId: string): Promise<{
    totalReentries: number;
    uniqueUsers: number;
    averageReentries: number;
    mostReentries: { userId: string; count: number }[];
  }> {
    try {
      const reentries = await this.getGroupReentries(groupId);
      
      const uniqueUsers = new Set(reentries.map(r => r.userId)).size;
      const totalReentries = reentries.length;
      const averageReentries = uniqueUsers > 0 ? totalReentries / uniqueUsers : 0;
      
      // Contar reentradas por usuário
      const userCounts = new Map<string, number>();
      reentries.forEach(r => {
        const count = userCounts.get(r.userId) || 0;
        userCounts.set(r.userId, count + 1);
      });
      
      const mostReentries = Array.from(userCounts.entries())
        .map(([userId, count]) => ({ userId, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
      
      return {
        totalReentries,
        uniqueUsers,
        averageReentries,
        mostReentries
      };
      
    } catch (error) {
      console.error('❌ [GroupMemberHistoryServiceV2] Erro ao obter estatísticas de reentrada:', error);
      return {
        totalReentries: 0,
        uniqueUsers: 0,
        averageReentries: 0,
        mostReentries: []
      };
    }
  }
  
  /**
   * 🔍 Verifica se usuário já foi do grupo
   */
  async hasUserBeenInGroup(groupId: string, userId: string): Promise<boolean> {
    try {
      const history = await GroupMemberHistoryV2.findOne({
        groupId,
        userId,
        isActive: true
      });
      
      return !!history;
    } catch (error) {
      console.error('❌ [GroupMemberHistoryServiceV2] Erro ao verificar histórico do usuário:', error);
      return false;
    }
  }
  
  /**
   * 📊 Obtém dados do grupo
   */
  private async getGroupData(groupId: string): Promise<any> {
    try {
      // Aqui você pode implementar a busca dos dados do grupo
      // Por enquanto, retorna dados básicos
      return {
        name: 'Grupo Desconhecido',
        participantCount: 0,
        admins: [],
        owner: ''
      };
    } catch (error) {
      console.error('❌ [GroupMemberHistoryServiceV2] Erro ao obter dados do grupo:', error);
      return null;
    }
  }
  
  /**
   * 👤 Obtém dados do usuário
   */
  private async getUserData(userId: string): Promise<any> {
    try {
      // Aqui você pode implementar a busca dos dados do usuário
      // Por enquanto, retorna dados básicos
      return {
        pushName: 'Usuário Desconhecido',
        isAdmin: false,
        isSuperAdmin: false,
        profilePicUrl: undefined
      };
    } catch (error) {
      console.error('❌ [GroupMemberHistoryServiceV2] Erro ao obter dados do usuário:', error);
      return null;
    }
  }
  
  /**
   * 🧹 Limpa histórico antigo
   */
  async cleanOldHistory(daysToKeep: number = 365): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
      
      const result = await GroupMemberHistoryV2.deleteMany({
        timestamp: { $lt: cutoffDate },
        isActive: true
      });
      
      console.log(`🧹 [GroupMemberHistoryServiceV2] Histórico antigo limpo: ${result.deletedCount} registros removidos`);
      
      return result.deletedCount;
    } catch (error) {
      console.error('❌ [GroupMemberHistoryServiceV2] Erro ao limpar histórico antigo:', error);
      return 0;
    }
  }
  
  /**
   * 📊 Obtém relatório de atividade
   */
  async getActivityReport(groupId: string, startDate: Date, endDate: Date): Promise<{
    totalActions: number;
    joins: number;
    leaves: number;
    removals: number;
    additions: number;
    reentries: number;
    uniqueUsers: number;
    mostActiveUsers: { userId: string; actions: number }[];
  }> {
    try {
      const history = await GroupMemberHistoryV2.find({
        groupId,
        timestamp: { $gte: startDate, $lte: endDate },
        isActive: true
      });
      
      const totalActions = history.length;
      const joins = history.filter(h => h.action === 'joined').length;
      const leaves = history.filter(h => h.action === 'left').length;
      const removals = history.filter(h => h.action === 'removed').length;
      const additions = history.filter(h => h.action === 'added').length;
      const reentries = history.filter(h => h.context.isReentry).length;
      
      const uniqueUsers = new Set(history.map(h => h.userId)).size;
      
      // Contar ações por usuário
      const userActions = new Map<string, number>();
      history.forEach(h => {
        const count = userActions.get(h.userId) || 0;
        userActions.set(h.userId, count + 1);
      });
      
      const mostActiveUsers = Array.from(userActions.entries())
        .map(([userId, actions]) => ({ userId, actions }))
        .sort((a, b) => b.actions - a.actions)
        .slice(0, 10);
      
      return {
        totalActions,
        joins,
        leaves,
        removals,
        additions,
        reentries,
        uniqueUsers,
        mostActiveUsers
      };
      
    } catch (error) {
      console.error('❌ [GroupMemberHistoryServiceV2] Erro ao obter relatório de atividade:', error);
      return {
        totalActions: 0,
        joins: 0,
        leaves: 0,
        removals: 0,
        additions: 0,
        reentries: 0,
        uniqueUsers: 0,
        mostActiveUsers: []
      };
    }
  }
}
