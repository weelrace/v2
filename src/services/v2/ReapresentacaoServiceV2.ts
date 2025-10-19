
/**
 * 🔄 SERVIÇO DE REAPRESENTAÇÕES V2
 * 
 * Serviço completo para gerenciar reapresentações de usuários
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { ReapresentacaoV2, IReapresentacaoV2 } from '@/database/models/v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

export interface ReapresentacaoData {
  userId: string;
  userName?: string;
  groupId: string;
  groupName?: string;
  presentationText: string;
  presentationData?: {
    name?: string;
    age?: number;
    location?: string;
    interests?: string[];
    sexuality?: string;
    relationship?: string;
    privacy?: string;
    photo?: string;
  };
  metadata?: {
    deviceType?: string;
    platform?: string;
    ipAddress?: string;
  };
}

@injectable()
export class ReapresentacaoServiceV2 {
  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor
  ) {}

  /**
   * 🔄 Criar nova reapresentação
   */
  async createReapresentacao(reapresentacaoData: ReapresentacaoData): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      console.log(`🔄 [ReapresentacaoServiceV2] Criando reapresentação para usuário ${reapresentacaoData.userId} no grupo ${reapresentacaoData.groupId}`);
      
      // Verificar se já existe uma reapresentação pendente
      const existingReapresentacao = await ReapresentacaoV2.findOne({
        userId: reapresentacaoData.userId,
        groupId: reapresentacaoData.groupId
      });

      if (existingReapresentacao) {
        // Atualizar reapresentação existente
        const result = await ReapresentacaoV2.findOneAndUpdate(
          { userId: reapresentacaoData.userId, groupId: reapresentacaoData.groupId },
          {
            $set: {
              userName: reapresentacaoData.userName,
              groupName: reapresentacaoData.groupName,
              presentationText: reapresentacaoData.presentationText,
              presentationData: reapresentacaoData.presentationData || {},
              isApproved: false,
              approvedBy: undefined,
              approvedAt: undefined,
              rejectionReason: undefined,
              presentationCount: { $inc: 1 },
              lastPresentationAt: new Date(),
              metadata: reapresentacaoData.metadata,
              updatedAt: new Date()
            }
          },
          { new: true }
        );

        if (result) {
          console.log(`✅ [ReapresentacaoServiceV2] Reapresentação atualizada para usuário ${reapresentacaoData.userId}`);
          return true;
        }
      } else {
        // Criar nova reapresentação
        const newReapresentacao = new ReapresentacaoV2({
          userId: reapresentacaoData.userId,
          userName: reapresentacaoData.userName,
          groupId: reapresentacaoData.groupId,
          groupName: reapresentacaoData.groupName,
          presentationText: reapresentacaoData.presentationText,
          presentationData: reapresentacaoData.presentationData || {},
          isApproved: false,
          presentationCount: 1,
          lastPresentationAt: new Date(),
          metadata: reapresentacaoData.metadata
        });

        const result = await newReapresentacao.save();

        if (result) {
          console.log(`✅ [ReapresentacaoServiceV2] Nova reapresentação criada para usuário ${reapresentacaoData.userId}`);
          return true;
        }
      }

      console.error(`❌ [ReapresentacaoServiceV2] Falha ao criar reapresentação para usuário ${reapresentacaoData.userId}`);
      return false;
    } catch (error) {
      console.error(`❌ [ReapresentacaoServiceV2] Erro ao criar reapresentação para usuário ${reapresentacaoData.userId}:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('ReapresentacaoServiceV2.createReapresentacao', BigInt(startTime));
    }
  }

  /**
   * ✅ Aprovar reapresentação
   */
  async approveReapresentacao(userId: string, groupId: string, approvedBy: string): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      console.log(`✅ [ReapresentacaoServiceV2] Aprovando reapresentação do usuário ${userId} no grupo ${groupId}`);
      
      const result = await ReapresentacaoV2.findOneAndUpdate(
        { userId, groupId },
        {
          $set: {
            isApproved: true,
            approvedBy,
            approvedAt: new Date(),
            rejectionReason: undefined,
            updatedAt: new Date()
          }
        },
        { new: true }
      );

      if (result) {
        console.log(`✅ [ReapresentacaoServiceV2] Reapresentação aprovada para usuário ${userId}`);
        return true;
      } else {
        console.error(`❌ [ReapresentacaoServiceV2] Falha ao aprovar reapresentação para usuário ${userId}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ [ReapresentacaoServiceV2] Erro ao aprovar reapresentação para usuário ${userId}:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('ReapresentacaoServiceV2.approveReapresentacao', BigInt(startTime));
    }
  }

  /**
   * ❌ Rejeitar reapresentação
   */
  async rejectReapresentacao(userId: string, groupId: string, rejectedBy: string, reason: string): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      console.log(`❌ [ReapresentacaoServiceV2] Rejeitando reapresentação do usuário ${userId} no grupo ${groupId}`);
      
      const result = await ReapresentacaoV2.findOneAndUpdate(
        { userId, groupId },
        {
          $set: {
            isApproved: false,
            approvedBy: rejectedBy,
            approvedAt: new Date(),
            rejectionReason: reason,
            updatedAt: new Date()
          }
        },
        { new: true }
      );

      if (result) {
        console.log(`✅ [ReapresentacaoServiceV2] Reapresentação rejeitada para usuário ${userId}`);
        return true;
      } else {
        console.error(`❌ [ReapresentacaoServiceV2] Falha ao rejeitar reapresentação para usuário ${userId}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ [ReapresentacaoServiceV2] Erro ao rejeitar reapresentação para usuário ${userId}:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('ReapresentacaoServiceV2.rejectReapresentacao', BigInt(startTime));
    }
  }

  /**
   * 🔍 Obter reapresentação de um usuário
   */
  async getReapresentacao(userId: string, groupId: string): Promise<IReapresentacaoV2 | null> {
    const startTime = Date.now();
    
    try {
      console.log(`🔍 [ReapresentacaoServiceV2] Buscando reapresentação do usuário ${userId} no grupo ${groupId}`);
      
      const reapresentacao = await ReapresentacaoV2.findOne({ userId, groupId }).lean();
      
      if (reapresentacao) {
        console.log(`✅ [ReapresentacaoServiceV2] Reapresentação encontrada para usuário ${userId}`);
        return reapresentacao as unknown as IReapresentacaoV2;
      } else {
        console.log(`⚠️ [ReapresentacaoServiceV2] Nenhuma reapresentação encontrada para usuário ${userId}`);
        return null;
      }
    } catch (error) {
      console.error(`❌ [ReapresentacaoServiceV2] Erro ao buscar reapresentação do usuário ${userId}:`, error);
      return null;
    } finally {
      this.performanceMonitor.recordExecutionTime('ReapresentacaoServiceV2.getReapresentacao', BigInt(startTime));
    }
  }

  /**
   * 🔍 Obter reapresentações pendentes de um grupo
   */
  async getPendingReapresentacoes(groupId: string): Promise<any[]> {
    const startTime = Date.now();
    
    try {
      console.log(`🔍 [ReapresentacaoServiceV2] Buscando reapresentações pendentes do grupo ${groupId}`);
      
      const reapresentacoes = await ReapresentacaoV2.find({ 
        groupId, 
        isApproved: false 
      })
        .sort({ lastPresentationAt: -1 })
        .lean();

      console.log(`✅ [ReapresentacaoServiceV2] ${reapresentacoes.length} reapresentações pendentes encontradas no grupo ${groupId}`);
      return reapresentacoes;
    } catch (error) {
      console.error(`❌ [ReapresentacaoServiceV2] Erro ao buscar reapresentações pendentes do grupo ${groupId}:`, error);
      return [];
    } finally {
      this.performanceMonitor.recordExecutionTime('ReapresentacaoServiceV2.getPendingReapresentacoes', BigInt(startTime));
    }
  }

  /**
   * 🔍 Obter reapresentações aprovadas de um grupo
   */
  async getApprovedReapresentacoes(groupId: string, limit: number = 50): Promise<any[]> {
    const startTime = Date.now();
    
    try {
      console.log(`🔍 [ReapresentacaoServiceV2] Buscando reapresentações aprovadas do grupo ${groupId}`);
      
      const reapresentacoes = await ReapresentacaoV2.find({ 
        groupId, 
        isApproved: true 
      })
        .sort({ approvedAt: -1 })
        .limit(limit)
        .lean();

      console.log(`✅ [ReapresentacaoServiceV2] ${reapresentacoes.length} reapresentações aprovadas encontradas no grupo ${groupId}`);
      return reapresentacoes;
    } catch (error) {
      console.error(`❌ [ReapresentacaoServiceV2] Erro ao buscar reapresentações aprovadas do grupo ${groupId}:`, error);
      return [];
    } finally {
      this.performanceMonitor.recordExecutionTime('ReapresentacaoServiceV2.getApprovedReapresentacoes', BigInt(startTime));
    }
  }

  /**
   * 🔍 Obter reapresentações de um usuário
   */
  async getUserReapresentacoes(userId: string): Promise<any[]> {
    const startTime = Date.now();
    
    try {
      console.log(`🔍 [ReapresentacaoServiceV2] Buscando reapresentações do usuário ${userId}`);
      
      const reapresentacoes = await ReapresentacaoV2.find({ userId })
        .sort({ lastPresentationAt: -1 })
        .lean();

      console.log(`✅ [ReapresentacaoServiceV2] ${reapresentacoes.length} reapresentações encontradas para usuário ${userId}`);
      return reapresentacoes;
    } catch (error) {
      console.error(`❌ [ReapresentacaoServiceV2] Erro ao buscar reapresentações do usuário ${userId}:`, error);
      return [];
    } finally {
      this.performanceMonitor.recordExecutionTime('ReapresentacaoServiceV2.getUserReapresentacoes', BigInt(startTime));
    }
  }

  /**
   * 📊 Obter estatísticas de reapresentações
   */
  async getReapresentacaoStats(groupId?: string): Promise<{
    totalReapresentacoes: number;
    approvedReapresentacoes: number;
    pendingReapresentacoes: number;
    rejectedReapresentacoes: number;
    averagePresentationCount: number;
    topPresenters: { userId: string; userName?: string; count: number }[];
  }> {
    try {
      const filter = groupId ? { groupId } : {};

      const totalReapresentacoes = await ReapresentacaoV2.countDocuments(filter);
      const approvedReapresentacoes = await ReapresentacaoV2.countDocuments({ ...filter, isApproved: true });
      const pendingReapresentacoes = await ReapresentacaoV2.countDocuments({ ...filter, isApproved: false, rejectionReason: { $exists: false } });
      const rejectedReapresentacoes = await ReapresentacaoV2.countDocuments({ ...filter, isApproved: false, rejectionReason: { $exists: true } });

      // Média de reapresentações por usuário
      const avgResult = await ReapresentacaoV2.aggregate([
        { $match: filter },
        { $group: { _id: null, avgCount: { $avg: '$presentationCount' } } }
      ]);
      const averagePresentationCount = avgResult[0]?.avgCount || 0;

      // Usuários que mais se reapresentaram
      const topPresenters = await ReapresentacaoV2.aggregate([
        { $match: filter },
        { $group: { _id: { userId: '$userId', userName: '$userName' }, count: { $sum: '$presentationCount' } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
        { $project: { userId: '$_id.userId', userName: '$_id.userName', count: 1, _id: 0 } }
      ]);

      return {
        totalReapresentacoes,
        approvedReapresentacoes,
        pendingReapresentacoes,
        rejectedReapresentacoes,
        averagePresentationCount: Math.round(averagePresentationCount * 100) / 100,
        topPresenters
      };
    } catch (error) {
      console.error('❌ [ReapresentacaoServiceV2] Erro ao obter estatísticas de reapresentações:', error);
      return {
        totalReapresentacoes: 0,
        approvedReapresentacoes: 0,
        pendingReapresentacoes: 0,
        rejectedReapresentacoes: 0,
        averagePresentationCount: 0,
        topPresenters: []
      };
    }
  }

  /**
   * 🗑️ Remover reapresentação
   */
  async deleteReapresentacao(userId: string, groupId: string): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      console.log(`🗑️ [ReapresentacaoServiceV2] Removendo reapresentação do usuário ${userId} do grupo ${groupId}`);
      
      const result = await ReapresentacaoV2.deleteOne({ userId, groupId });
      
      if (result.deletedCount > 0) {
        console.log(`✅ [ReapresentacaoServiceV2] Reapresentação removida para usuário ${userId}`);
        return true;
      } else {
        console.log(`⚠️ [ReapresentacaoServiceV2] Nenhuma reapresentação encontrada para remover do usuário ${userId}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ [ReapresentacaoServiceV2] Erro ao remover reapresentação do usuário ${userId}:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('ReapresentacaoServiceV2.deleteReapresentacao', BigInt(startTime));
    }
  }

  /**
   * 🔍 Buscar reapresentações por texto
   */
  async searchReapresentacoes(searchText: string, groupId?: string): Promise<any[]> {
    const startTime = Date.now();
    
    try {
      console.log(`🔍 [ReapresentacaoServiceV2] Buscando reapresentações com texto: ${searchText}`);
      
      const filter = groupId 
        ? { groupId, presentationText: { $regex: searchText, $options: 'i' } }
        : { presentationText: { $regex: searchText, $options: 'i' } };
      
      const reapresentacoes = await ReapresentacaoV2.find(filter)
        .sort({ lastPresentationAt: -1 })
        .lean();

      console.log(`✅ [ReapresentacaoServiceV2] ${reapresentacoes.length} reapresentações encontradas com o texto "${searchText}"`);
      return reapresentacoes;
    } catch (error) {
      console.error(`❌ [ReapresentacaoServiceV2] Erro ao buscar reapresentações com texto "${searchText}":`, error);
      return [];
    } finally {
      this.performanceMonitor.recordExecutionTime('ReapresentacaoServiceV2.searchReapresentacoes', BigInt(startTime));
    }
  }

  /**
   * 🗑️ Limpar reapresentações antigas
   */
  async cleanOldReapresentacoes(daysOld: number = 90): Promise<number> {
    const startTime = Date.now();
    
    try {
      console.log(`🗑️ [ReapresentacaoServiceV2] Limpando reapresentações mais antigas que ${daysOld} dias`);
      
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);
      
      const result = await ReapresentacaoV2.deleteMany({
        lastPresentationAt: { $lt: cutoffDate },
        isApproved: false
      });

      console.log(`✅ [ReapresentacaoServiceV2] ${result.deletedCount} reapresentações antigas removidas`);
      return result.deletedCount;
    } catch (error) {
      console.error(`❌ [ReapresentacaoServiceV2] Erro ao limpar reapresentações antigas:`, error);
      return 0;
    } finally {
      this.performanceMonitor.recordExecutionTime('ReapresentacaoServiceV2.cleanOldReapresentacoes', BigInt(startTime));
    }
  }

  /**
   * 👥 Obter membros atuais com reapresentações
   */
  async getCurrentMembersWithReapresentacoes(groupId: string): Promise<any[]> {
    const startTime = Date.now();
    
    try {
      console.log(`👥 [ReapresentacaoServiceV2] Obtendo membros atuais com reapresentações para ${groupId}`);
      
      const reapresentacoes = await ReapresentacaoV2.find({ groupId })
        .sort({ lastPresentationAt: -1 })
        .lean();

      // Agrupar por usuário e pegar a mais recente
      const membersMap = new Map();
      reapresentacoes.forEach(reap => {
        if (!membersMap.has(reap.userId) || reap.lastPresentationAt > membersMap.get(reap.userId).lastReapresentacaoAt) {
          membersMap.set(reap.userId, {
            userId: reap.userId,
            userName: reap.userName,
            isActive: reap.isApproved,
            lastReapresentacaoAt: reap.lastPresentationAt,
            presentationCount: reap.presentationCount || 1
          });
        }
      });

      return Array.from(membersMap.values());
    } catch (error) {
      console.error(`❌ [ReapresentacaoServiceV2] Erro ao obter membros com reapresentações:`, error);
      return [];
    } finally {
      this.performanceMonitor.recordExecutionTime('ReapresentacaoServiceV2.getCurrentMembersWithReapresentacoes', BigInt(startTime));
    }
  }

  /**
   * 📊 Obter estatísticas de reapresentações do grupo
   */
  async getGroupReapresentacaoStats(groupId: string): Promise<any> {
    const startTime = Date.now();
    
    try {
      console.log(`📊 [ReapresentacaoServiceV2] Obtendo estatísticas do grupo ${groupId}`);
      
      const totalReapresentacoes = await ReapresentacaoV2.countDocuments({ groupId });
      const uniqueUsers = await ReapresentacaoV2.distinct('userId', { groupId });
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const thisWeek = new Date();
      thisWeek.setDate(thisWeek.getDate() - 7);
      
      const reapresentacoesToday = await ReapresentacaoV2.countDocuments({
        groupId,
        lastPresentationAt: { $gte: today }
      });
      
      const reapresentacoesThisWeek = await ReapresentacaoV2.countDocuments({
        groupId,
        lastPresentationAt: { $gte: thisWeek }
      });

      return {
        totalReapresentacoes,
        uniqueUsers: uniqueUsers.length,
        groupStats: {
          reapresentacoesToday,
          reapresentacoesThisWeek
        }
      };
    } catch (error) {
      console.error(`❌ [ReapresentacaoServiceV2] Erro ao obter estatísticas do grupo:`, error);
      return {
        totalReapresentacoes: 0,
        uniqueUsers: 0,
        groupStats: {
          reapresentacoesToday: 0,
          reapresentacoesThisWeek: 0
        }
      };
    } finally {
      this.performanceMonitor.recordExecutionTime('ReapresentacaoServiceV2.getGroupReapresentacaoStats', BigInt(startTime));
    }
  }
}