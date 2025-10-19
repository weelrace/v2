/**
 * 😊 SERVIÇO DE REAÇÕES V2
 * 
 * Serviço completo para gerenciar reações às mensagens
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { ReactionV2, IReactionV2 } from '@/database/models/v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

export interface ReactionData {
  messageId: string;
  groupId: string;
  userId: string;
  userName?: string;
  reaction: string;
  messageText?: string;
  messageAuthor?: string;
  messageAuthorId?: string;
  isPositive?: boolean;
  metadata?: {
    deviceType?: string;
    platform?: string;
    reactionCount?: number;
  };
}

@injectable()
export class ReactionServiceV2 {
  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor
  ) {}

  /**
   * 😊 Adicionar reação a uma mensagem
   */
  async addReaction(reactionData: ReactionData): Promise<boolean> {

    const startTime = Date.now();
    
    try {
      console.log(`😊 [ReactionServiceV2] Adicionando reação ${reactionData.reaction} à mensagem ${reactionData.messageId}`);
      
      // Verificar se já existe uma reação do mesmo usuário para a mesma mensagem
      const existingReaction = await ReactionV2.findOne({
        messageId: reactionData.messageId,
        userId: reactionData.userId
      });

      if (existingReaction) {
        // Atualizar reação existente
        const result = await ReactionV2.findOneAndUpdate(
          { messageId: reactionData.messageId, userId: reactionData.userId },
          {
            $set: {
              reaction: reactionData.reaction,
              isPositive: reactionData.isPositive ?? true,
              timestamp: new Date(),
              userName: reactionData.userName,
              messageText: reactionData.messageText,
              messageAuthor: reactionData.messageAuthor,
              messageAuthorId: reactionData.messageAuthorId,
              metadata: reactionData.metadata,
              updatedAt: new Date()
            }
          },
          { new: true }
        );

        if (result) {
          console.log(`✅ [ReactionServiceV2] Reação atualizada para mensagem ${reactionData.messageId}`);
          return true;
        }
      } else {
        // Criar nova reação
        const newReaction = new ReactionV2({
          messageId: reactionData.messageId,
          groupId: reactionData.groupId,
          userId: reactionData.userId,
          userName: reactionData.userName,
          reaction: reactionData.reaction,
          messageText: reactionData.messageText,
          messageAuthor: reactionData.messageAuthor,
          messageAuthorId: reactionData.messageAuthorId,
          timestamp: new Date(),
          isPositive: reactionData.isPositive ?? true,
          metadata: reactionData.metadata
        });

        const result = await newReaction.save();

        if (result) {
          console.log(`✅ [ReactionServiceV2] Nova reação adicionada à mensagem ${reactionData.messageId}`);
          return true;
        }
      }

      console.error(`❌ [ReactionServiceV2] Falha ao adicionar reação à mensagem ${reactionData.messageId}`);
      return false;
    } catch (error) {
      console.error(`❌ [ReactionServiceV2] Erro ao adicionar reação à mensagem ${reactionData.messageId}:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('ReactionServiceV2.addReaction', BigInt(startTime));
    }
  }

  /**
   * 🗑️ Remover reação de uma mensagem
   */
  async removeReaction(messageId: string, userId: string): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      console.log(`🗑️ [ReactionServiceV2] Removendo reação do usuário ${userId} da mensagem ${messageId}`);
      
      const result = await ReactionV2.deleteOne({
        messageId,
        userId
      });

      if (result.deletedCount > 0) {
        console.log(`✅ [ReactionServiceV2] Reação removida da mensagem ${messageId}`);
        return true;
      } else {
        console.log(`⚠️ [ReactionServiceV2] Nenhuma reação encontrada para remover da mensagem ${messageId}`);
        return false;
      }
    } catch (error) {
      console.error(`❌ [ReactionServiceV2] Erro ao remover reação da mensagem ${messageId}:`, error);
      return false;
    } finally {
      this.performanceMonitor.recordExecutionTime('ReactionServiceV2.removeReaction', BigInt(startTime));
    }
  }

  /**
   * 🔍 Obter reações de uma mensagem
   */
  async getMessageReactions(messageId: string): Promise<any[]> {
    const startTime = Date.now();
    
    try {
      console.log(`🔍 [ReactionServiceV2] Buscando reações da mensagem ${messageId}`);
      
      const reactions = await ReactionV2.find({ messageId })
        .sort({ timestamp: -1 })
        .lean();

      console.log(`✅ [ReactionServiceV2] ${reactions.length} reações encontradas para mensagem ${messageId}`);
      return reactions;
    } catch (error) {
      console.error(`❌ [ReactionServiceV2] Erro ao buscar reações da mensagem ${messageId}:`, error);
      return [];
    } finally {
      this.performanceMonitor.recordExecutionTime('ReactionServiceV2.getMessageReactions', BigInt(startTime));
    }
  }

  /**
   * 🔍 Obter reações de um grupo
   */
  async getGroupReactions(groupId: string, limit: number = 50): Promise<any[]> {
    const startTime = Date.now();
    
    try {
      console.log(`🔍 [ReactionServiceV2] Buscando reações do grupo ${groupId}`);
      
      const reactions = await ReactionV2.find({ groupId })
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();

      console.log(`✅ [ReactionServiceV2] ${reactions.length} reações encontradas para grupo ${groupId}`);
      return reactions;
    } catch (error) {
      console.error(`❌ [ReactionServiceV2] Erro ao buscar reações do grupo ${groupId}:`, error);
      return [];
    } finally {
      this.performanceMonitor.recordExecutionTime('ReactionServiceV2.getGroupReactions', BigInt(startTime));
    }
  }

  /**
   * 🔍 Obter reações de um usuário
   */
  async getUserReactions(userId: string, limit: number = 50): Promise<any[]> {
    const startTime = Date.now();
    
    try {
      console.log(`🔍 [ReactionServiceV2] Buscando reações do usuário ${userId}`);
      
      const reactions = await ReactionV2.find({ userId })
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();

      console.log(`✅ [ReactionServiceV2] ${reactions.length} reações encontradas para usuário ${userId}`);
      return reactions;
    } catch (error) {
      console.error(`❌ [ReactionServiceV2] Erro ao buscar reações do usuário ${userId}:`, error);
      return [];
    } finally {
      this.performanceMonitor.recordExecutionTime('ReactionServiceV2.getUserReactions', BigInt(startTime));
    }
  }

  /**
   * 📊 Obter estatísticas de reações
   */
  async getReactionStats(groupId?: string): Promise<{
    totalReactions: number;
    positiveReactions: number;
    negativeReactions: number;
    mostUsedReactions: { reaction: string; count: number }[];
    topReactors: { userId: string; userName?: string; count: number }[];
  }> {
    try {
      const filter = groupId ? { groupId } : {};

      const totalReactions = await ReactionV2.countDocuments(filter);
      const positiveReactions = await ReactionV2.countDocuments({ ...filter, isPositive: true });
      const negativeReactions = await ReactionV2.countDocuments({ ...filter, isPositive: false });

      // Reações mais usadas
      const mostUsedReactions = await ReactionV2.aggregate([
        { $match: filter },
        { $group: { _id: '$reaction', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
        { $project: { reaction: '$_id', count: 1, _id: 0 } }
      ]);

      // Usuários que mais reagem
      const topReactors = await ReactionV2.aggregate([
        { $match: filter },
        { $group: { _id: { userId: '$userId', userName: '$userName' }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
        { $project: { userId: '$_id.userId', userName: '$_id.userName', count: 1, _id: 0 } }
      ]);

      return {
        totalReactions,
        positiveReactions,
        negativeReactions,
        mostUsedReactions,
        topReactors
      };
    } catch (error) {
      console.error('❌ [ReactionServiceV2] Erro ao obter estatísticas de reações:', error);
      return {
        totalReactions: 0,
        positiveReactions: 0,
        negativeReactions: 0,
        mostUsedReactions: [],
        topReactors: []
      };
    }
  }

  /**
   * 🔍 Buscar reações por tipo
   */
  async getReactionsByType(reaction: string, groupId?: string): Promise<any[]> {
    const startTime = Date.now();
    
    try {
      console.log(`🔍 [ReactionServiceV2] Buscando reações do tipo ${reaction}`);
      
      const filter = groupId ? { reaction, groupId } : { reaction };
      
      const reactions = await ReactionV2.find(filter)
        .sort({ timestamp: -1 })
        .lean();

      console.log(`✅ [ReactionServiceV2] ${reactions.length} reações do tipo ${reaction} encontradas`);
      return reactions;
    } catch (error) {
      console.error(`❌ [ReactionServiceV2] Erro ao buscar reações do tipo ${reaction}:`, error);
      return [];
    } finally {
      this.performanceMonitor.recordExecutionTime('ReactionServiceV2.getReactionsByType', BigInt(startTime));
    }
  }

  /**
   * 🗑️ Limpar reações antigas
   */
  async cleanOldReactions(daysOld: number = 30): Promise<number> {
    const startTime = Date.now();
    
    try {
      console.log(`🗑️ [ReactionServiceV2] Limpando reações mais antigas que ${daysOld} dias`);
      
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);
      
      const result = await ReactionV2.deleteMany({
        timestamp: { $lt: cutoffDate }
      });

      console.log(`✅ [ReactionServiceV2] ${result.deletedCount} reações antigas removidas`);
      return result.deletedCount;
    } catch (error) {
      console.error(`❌ [ReactionServiceV2] Erro ao limpar reações antigas:`, error);
      return 0;
    } finally {
      this.performanceMonitor.recordExecutionTime('ReactionServiceV2.cleanOldReactions', BigInt(startTime));
    }
  }

  /**
   * 📊 Obter reações por período
   */
  async getReactionsByPeriod(startDate: Date, endDate: Date, groupId?: string): Promise<any[]> {
    const startTime = Date.now();
    
    try {
      console.log(`📊 [ReactionServiceV2] Buscando reações entre ${startDate.toISOString()} e ${endDate.toISOString()}`);
      
      const filter = groupId 
        ? { groupId, timestamp: { $gte: startDate, $lte: endDate } }
        : { timestamp: { $gte: startDate, $lte: endDate } };
      
      const reactions = await ReactionV2.find(filter)
        .sort({ timestamp: -1 })
        .lean();

      console.log(`✅ [ReactionServiceV2] ${reactions.length} reações encontradas no período`);
      return reactions;
    } catch (error) {
      console.error(`❌ [ReactionServiceV2] Erro ao buscar reações por período:`, error);
      return [];
    } finally {
      this.performanceMonitor.recordExecutionTime('ReactionServiceV2.getReactionsByPeriod', BigInt(startTime));
    }
  }
}