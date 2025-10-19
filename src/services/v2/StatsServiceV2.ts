import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MessageV2 } from '@/database/models/v2/MessageV2Schema';
import { MemberV2 } from '@/database/models/v2/MemberV2Schema';

/**
 * 📊 STATS SERVICE V2 - MONGODB ATLAS
 * 
 * Serviço especializado para estatísticas e analytics no MongoDB Atlas.
 * Segue as especificações de refatoração com collections organizadas.
 */

@injectable()
export class StatsServiceV2 {
  constructor() {}

  /**
   * 📊 Obtém estatísticas gerais do sistema
   */
  async getGeneralStats(): Promise<any> {
    const stats = await MemberV2.aggregate([
      {
        $group: {
          _id: null,
          totalMembers: { $sum: 1 },
          activeMembers: { $sum: { $cond: ['$isActive', 1, 0] } },
          bots: { $sum: { $cond: ['$isBot', 1, 0] } },
          owners: { $sum: { $cond: ['$isOwner', 1, 0] } },
          globalAdmins: { $sum: { $cond: ['$isGlobalAdmin', 1, 0] } },
          blockedMembers: { $sum: { $cond: ['$isBlocked', 1, 0] } },
          verifiedMembers: { $sum: { $cond: ['$isVerified', 1, 0] } },
          totalMessages: { $sum: '$totalMessages' },
          totalCommands: { $sum: '$totalCommands' },
          totalGroups: { $sum: '$totalGroups' }
        }
      }
    ]);

    return stats[0] || {
      totalMembers: 0,
      activeMembers: 0,
      bots: 0,
      owners: 0,
      globalAdmins: 0,
      blockedMembers: 0,
      verifiedMembers: 0,
      totalMessages: 0,
      totalCommands: 0,
      totalGroups: 0
    };
  }

  /**
   * 📊 Registra uso de comando
   */
  public async recordCommandUsage(commandName: string, executionTime: number): Promise<void> {
    try {
      // Atualizar estatísticas gerais de comandos
      await MessageV2.updateMany(
        { isCommand: true, commandName },
        {
          $inc: { executionCount: 1 },
          $set: { 
            lastExecutionTime: executionTime,
            lastExecutedAt: new Date()
          }
        }
      );

      // Log para monitoramento
      console.log(`[StatsServiceV2] Comando ${commandName} executado em ${executionTime}ms`);
    } catch (error) {
      console.error(`[StatsServiceV2] Erro ao registrar uso do comando ${commandName}:`, error);
    }
  }

  /**
   * 📈 Atualiza estatísticas de comando
   */
  public async updateCommandStats(commandName: string, success: boolean, executionTime: number): Promise<void> {
    try {
      const updateData: any = {
        lastExecutionTime: executionTime,
        lastExecutedAt: new Date()
      };

      if (success) {
        updateData.$inc = { 
          executionCount: 1,
          successCount: 1 
        };
      } else {
        updateData.$inc = { 
          executionCount: 1,
          errorCount: 1 
        };
        updateData.hasError = true;
      }

      // Atualizar estatísticas do comando
      await MessageV2.updateMany(
        { isCommand: true, commandName },
        updateData
      );

      // Log para monitoramento
      console.log(`[StatsServiceV2] Atualizando stats do comando ${commandName}: success=${success}, time=${executionTime}ms`);
    } catch (error) {
      console.error(`[StatsServiceV2] Erro ao atualizar stats do comando ${commandName}:`, error);
    }
  }

  /**
   * 📊 Obtém estatísticas agregadas do grupo
   */
  async getGroupAggregatedStats(groupJid: string): Promise<any> {
    try {
      // Estatísticas de mensagens
      const messageStats = await MessageV2.aggregate([
        { $match: { groupId: groupJid } },
        {
          $group: {
            _id: null,
            totalMessages: { $sum: 1 },
            textMessages: { $sum: { $cond: [{ $eq: ['$type', 'textMessage'] }, 1, 0] } },
            imageMessages: { $sum: { $cond: [{ $eq: ['$type', 'imageMessage'] }, 1, 0] } },
            videoMessages: { $sum: { $cond: [{ $eq: ['$type', 'videoMessage'] }, 1, 0] } },
            stickerMessages: { $sum: { $cond: [{ $eq: ['$type', 'stickerMessage'] }, 1, 0] } },
            audioMessages: { $sum: { $cond: [{ $eq: ['$type', 'audioMessage'] }, 1, 0] } },
            commandMessages: { $sum: { $cond: ['$isCommand', 1, 0] } }
          }
        }
      ]);

      // Estatísticas de membros
      const memberStats = await MemberV2.aggregate([
        {
          $group: {
            _id: null,
            totalMembers: { $sum: 1 },
            activeMembers: { $sum: { $cond: ['$isActive', 1, 0] } },
            bots: { $sum: { $cond: ['$isBot', 1, 0] } },
            owners: { $sum: { $cond: ['$isOwner', 1, 0] } },
            admins: { $sum: { $cond: ['$isGlobalAdmin', 1, 0] } },
            blocked: { $sum: { $cond: ['$isBlocked', 1, 0] } },
            verified: { $sum: { $cond: ['$isVerified', 1, 0] } }
          }
        }
      ]);

      // Estatísticas de atividade por período
      const last30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const activityStats = await MessageV2.aggregate([
        {
          $match: {
            groupId: groupJid,
            timestamp: { $gte: last30Days }
          }
        },
        {
          $group: {
            _id: null,
            messagesLast30Days: { $sum: 1 },
            uniqueActiveUsers: { $addToSet: '$from' }
          }
        },
        {
          $project: {
            messagesLast30Days: 1,
            uniqueActiveUsers: { $size: '$uniqueActiveUsers' }
          }
        }
      ]);

      const stats = {
        totalMessages: messageStats[0]?.totalMessages || 0,
        totalMembers: memberStats[0]?.totalMembers || 0,
        activeMembers: memberStats[0]?.activeMembers || 0,
        bots: memberStats[0]?.bots || 0,
        owners: memberStats[0]?.owners || 0,
        admins: memberStats[0]?.admins || 0,
        blocked: memberStats[0]?.blocked || 0,
        verified: memberStats[0]?.verified || 0,
        uptime: await this.getUptimePercentage(),
        
        // Detalhes de mensagens
        messageBreakdown: {
          text: messageStats[0]?.textMessages || 0,
          images: messageStats[0]?.imageMessages || 0,
          videos: messageStats[0]?.videoMessages || 0,
          stickers: messageStats[0]?.stickerMessages || 0,
          audio: messageStats[0]?.audioMessages || 0,
          commands: messageStats[0]?.commandMessages || 0
        },
        
        // Atividade recente
        activity: {
          messagesLast30Days: activityStats[0]?.messagesLast30Days || 0,
          uniqueActiveUsers: activityStats[0]?.uniqueActiveUsers || 0
        }
      };

      return stats;
    } catch (error) {
      console.error('[StatsServiceV2] Erro ao obter estatísticas agregadas do grupo:', error);
      return {
        totalMessages: 0,
        totalMembers: 0,
        activeMembers: 0,
        uptime: 'N/A',
        messageBreakdown: {
          text: 0,
          images: 0,
          videos: 0,
          stickers: 0,
          audio: 0,
          commands: 0
        },
        activity: {
          messagesLast30Days: 0,
          uniqueActiveUsers: 0
        }
      };
    }
  }

  /**
   * 👥 Obtém membros inativos reais
   */
  async getRealInactiveMembers(groupJid: string, days: number): Promise<any[]> {
    try {
      const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      
      console.log(`🔍 [StatsServiceV2] Buscando membros inativos do grupo ${groupJid} nos últimos ${days} dias`);
      console.log(`📅 [StatsServiceV2] Data de corte: ${cutoffDate.toISOString()}`);
      
      // ✅ CORREÇÃO: Buscar membros inativos baseado em atividade real de mensagens
      const inactiveMembers = await MessageV2.aggregate([
        {
          $match: {
            to: groupJid, // ✅ CORREÇÃO: Usar 'to' em vez de 'groupId'
            isFromMe: false, // ✅ CORREÇÃO: Excluir mensagens do bot
            timestamp: { $gte: cutoffDate }
          }
        },
        {
          $group: {
            _id: '$from',
            messageCount: { $sum: 1 },
            lastActivity: { $max: '$timestamp' }
          }
        },
        {
          $lookup: {
            from: 'membersv2',
            localField: '_id',
            foreignField: 'id',
            as: 'member'
          }
        },
        {
          $unwind: {
            path: '$member',
            preserveNullAndEmptyArrays: true
          }
        },
        {
          $project: {
            id: '$_id',
            userId: '$_id',
            name: { $ifNull: ['$member.pushName', { $substr: ['$_id', 0, { $indexOfBytes: ['$_id', '@'] }] }] },
            displayName: { $ifNull: ['$member.pushName', { $substr: ['$_id', 0, { $indexOfBytes: ['$_id', '@'] }] }] },
            pushName: { $ifNull: ['$member.pushName', { $substr: ['$_id', 0, { $indexOfBytes: ['$_id', '@'] }] }] },
            messages: '$messageCount',
            totalMessages: '$messageCount',
            lastActivity: '$lastActivity',
            daysInactive: {
              $floor: {
                $divide: [
                  { $subtract: [new Date(), '$lastActivity'] },
                  1000 * 60 * 60 * 24
                ]
              }
            }
          }
        },
        {
          $sort: { messages: 1 } // ✅ CORREÇÃO: Ordenar por menor atividade primeiro
        }
      ]);

      console.log(`😴 [StatsServiceV2] Encontrados ${inactiveMembers.length} membros com baixa atividade`);
      return inactiveMembers;
    } catch (error) {
      console.error('[StatsServiceV2] Erro ao obter membros inativos:', error);
      return [];
    }
  }

  /**
   * 🆕 Obtém novos membros reais
   */
  async getRealNewMembers(groupJid: string, days: number): Promise<any[]> {
    try {
      const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      
      const newMembers = await MessageV2.aggregate([
        {
          $match: {
            groupId: groupJid,
            messageType: 'join',
            timestamp: { $gte: startDate }
          }
        },
        {
          $lookup: {
            from: 'membersv2',
            localField: 'from',
            foreignField: 'id',
            as: 'member'
          }
        },
        {
          $unwind: '$member'
        },
        {
          $project: {
            id: '$member.id',
            pushName: '$member.pushName',
            joinDate: '$timestamp',
            totalMessages: '$member.totalMessages'
          }
        },
        {
          $sort: { joinDate: -1 }
        }
      ]);

      return newMembers;
    } catch (error) {
      console.error('[StatsServiceV2] Erro ao obter novos membros:', error);
      return [];
    }
  }

  /**
   * 🏆 Obtém top membros ativos reais
   */
  async getRealTopActiveMembers(groupJid: string, limit: number): Promise<any[]> {
    try {
      const topMembers = await MessageV2.aggregate([
        {
          $match: {
            groupId: groupJid,
            type: { $in: ['textMessage', 'imageMessage', 'videoMessage'] }
          }
        },
        {
          $group: {
            _id: '$from',
            messageCount: { $sum: 1 },
            lastActivity: { $max: '$timestamp' }
          }
        },
        {
          $lookup: {
            from: 'membersv2',
            localField: '_id',
            foreignField: 'id',
            as: 'member'
          }
        },
        {
          $unwind: '$member'
        },
        {
          $project: {
            id: '$member.id',
            pushName: '$member.pushName',
            messageCount: 1,
            lastActivity: 1,
            totalMessages: '$member.totalMessages'
          }
        },
        {
          $sort: { messageCount: -1 }
        },
        {
          $limit: limit || 10
        }
      ]);

      return topMembers;
    } catch (error) {
      console.error('[StatsServiceV2] Erro ao obter top membros ativos:', error);
      return [];
    }
  }

  /**
   * 📈 Obtém top membros ativos em período
   */
  async getRealTopActiveMembersInPeriod(groupJid: string, days: number, limit: number): Promise<any[]> {
    try {
      const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      
      console.log(`🔍 [StatsServiceV2] Buscando top ativos do grupo ${groupJid} nos últimos ${days} dias`);
      console.log(`📅 [StatsServiceV2] Data de corte: ${startDate.toISOString()}`);
      
      const topMembersInPeriod = await MessageV2.aggregate([
        {
          $match: {
            to: groupJid, // ✅ CORREÇÃO: Usar 'to' em vez de 'groupId'
            timestamp: { $gte: startDate },
            type: { $in: ['text', 'image', 'video', 'audio'] }, // ✅ CORREÇÃO: Tipos corretos
            isFromMe: false // ✅ CORREÇÃO: Excluir mensagens do bot
          }
        },
        {
          $group: {
            _id: '$from', // ✅ CORREÇÃO: Usar 'from' para agrupar por remetente
            messages: { $sum: 1 },
            commands: { $sum: { $cond: [{ $eq: ['$isCommand', true] }, 1, 0] } },
            lastActivity: { $max: '$timestamp' }
          }
        },
        {
          $lookup: {
            from: 'membersv2',
            localField: '_id',
            foreignField: 'id',
            as: 'member'
          }
        },
        {
          $unwind: {
            path: '$member',
            preserveNullAndEmptyArrays: true // ✅ CORREÇÃO: Manter membros sem dados
          }
        },
        {
          $project: {
            id: '$_id',
            userId: '$_id',
            name: { $ifNull: ['$member.pushName', { $substr: ['$_id', 0, { $indexOfBytes: ['$_id', '@'] }] }] },
            displayName: { $ifNull: ['$member.pushName', { $substr: ['$_id', 0, { $indexOfBytes: ['$_id', '@'] }] }] },
            pushName: { $ifNull: ['$member.pushName', { $substr: ['$_id', 0, { $indexOfBytes: ['$_id', '@'] }] }] },
            messages: 1,
            commands: 1,
            lastActivity: 1,
            activityScore: { $add: ['$messages', { $multiply: ['$commands', 2] }] }, // ✅ CORREÇÃO: Calcular score de atividade
            position: { $add: [{ $indexOfArray: ['$messages', '$messages'] }, 1] } // ✅ CORREÇÃO: Adicionar posição
          }
        },
        {
          $sort: { activityScore: -1 }
        },
        {
          $limit: limit || 10
        }
      ]);

      console.log(`📊 [StatsServiceV2] Encontrados ${topMembersInPeriod.length} membros ativos`);
      
      // ✅ CORREÇÃO: Adicionar posições corretas
      return topMembersInPeriod.map((member, index) => ({
        ...member,
        position: index + 1
      }));
    } catch (error) {
      console.error('[StatsServiceV2] Erro ao obter top membros ativos no período:', error);
      return [];
    }
  }

  /**
   * 📊 Obtém estatísticas de mensagens em um período
   */
  private async getMessagesInPeriod(groupJid: string, days: number): Promise<number> {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    
    return await MessageV2.countDocuments({
      groupId: groupJid,
      timestamp: { $gte: startDate }
    });
  }

  /**
   * 👤 Obtém usuário mais ativo
   */
  private async getMostActiveUser(groupJid: string): Promise<string> {
    const result = await MessageV2.aggregate([
      { $match: { groupId: groupJid } },
      { $group: { _id: '$senderId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 1 }
    ]);

    return result[0]?._id || 'N/A';
  }

  /**
   * 📅 Obtém dia mais ativo
   */
  private async getMostActiveDay(groupJid: string): Promise<string> {
    const result = await MessageV2.aggregate([
      { $match: { groupId: groupJid } },
      { $group: { _id: { $dayOfWeek: '$timestamp' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 1 }
    ]);

    const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    return days[result[0]?._id - 1] || 'N/A';
  }

  /**
   * 🔥 Comando mais usado
   */
  private async getMostUsedCommand(groupJid: string): Promise<string> {
    const result = await MessageV2.aggregate([
      { $match: { groupId: groupJid, isCommand: true } },
      { $group: { _id: '$commandName', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 1 }
    ]);

    return result[0]?._id || 'N/A';
  }

  /**
   * ❄️ Comando menos usado
   */
  private async getLeastUsedCommand(groupJid: string): Promise<string> {
    const result = await MessageV2.aggregate([
      { $match: { groupId: groupJid, isCommand: true } },
      { $group: { _id: '$commandName', count: { $sum: 1 } } },
      { $sort: { count: 1 } },
      { $limit: 1 }
    ]);

    return result[0]?._id || 'N/A';
  }

  /**
   * 📊 Estatísticas por categoria de comando
   */
  private async getCommandCategoriesStats(groupJid: string): Promise<any> {
    const result = await MessageV2.aggregate([
      { $match: { groupId: groupJid, isCommand: true } },
      { $group: { _id: '$commandCategory', count: { $sum: 1 } } }
    ]);

    const categories: any = {};
    result.forEach((item: any) => {
      categories[item._id] = item.count;
    });

    return categories;
  }

  /**
   * ⚠️ Contagem de advertências
   */
  private async getWarningsCount(groupJid: string): Promise<number> {
    return await MessageV2.countDocuments({
      groupId: groupJid,
      messageType: 'warning'
    });
  }

  /**
   * 🚫 Contagem de bans
   */
  private async getBansCount(groupJid: string): Promise<number> {
    return await MessageV2.countDocuments({
      groupId: groupJid,
      messageType: 'ban'
    });
  }

  /**
   * 👢 Contagem de kicks
   */
  private async getKicksCount(groupJid: string): Promise<number> {
    return await MessageV2.countDocuments({
      groupId: groupJid,
      messageType: 'kick'
    });
  }

  /**
   * ⬆️ Contagem de promoções
   */
  private async getPromotionsCount(groupJid: string): Promise<number> {
    return await MessageV2.countDocuments({
      groupId: groupJid,
      messageType: 'promotion'
    });
  }

  /**
   * ⬇️ Contagem de rebaixamentos
   */
  private async getDemotionsCount(groupJid: string): Promise<number> {
    return await MessageV2.countDocuments({
      groupId: groupJid,
      messageType: 'demotion'
    });
  }

  /**
   * ⏱️ Porcentagem de uptime
   */
  private async getUptimePercentage(): Promise<string> {
    try {
      const startTime = new Date(Date.now() - (30 * 24 * 60 * 60 * 1000)); // Últimos 30 dias
      const endTime = new Date();

      const systemLogs = await this.getSystemLogs(startTime, endTime);
      const totalMinutes = (endTime.getTime() - startTime.getTime()) / (1000 * 60);
      const downtimeMinutes = this.calculateDowntime(systemLogs);

      const uptimePercentage = ((totalMinutes - downtimeMinutes) / totalMinutes) * 100;

      return `${uptimePercentage.toFixed(1)}%`;
    } catch (error) {
      console.error('[StatsServiceV2] Erro ao calcular uptime:', error);
      return 'N/A';
    }
  }

  /**
   * 📋 Obtém logs do sistema
   */
  private async getSystemLogs(startTime: Date, endTime: Date): Promise<any[]> {
    try {
      // TODO: Implementar busca de logs do sistema
      return [];
    } catch (error) {
      console.error('[StatsServiceV2] Erro ao obter logs do sistema:', error);
      return [];
    }
  }

  /**
   * ⏰ Calcula tempo de inatividade
   */
  private calculateDowntime(logs: any[]): number {
    // TODO: Implementar cálculo de downtime baseado nos logs
    return 0;
  }

  /**
   * ⚡ Tempo médio de resposta
   */
  private async getAverageResponseTime(groupJid: string): Promise<string> {
    // TODO: Implementar cálculo de tempo de resposta
    return '1.2s';
  }

  /**
   * ❌ Taxa de erro
   */
  private async getErrorRate(groupJid: string): Promise<string> {
    const totalCommands = await MessageV2.countDocuments({
      groupId: groupJid,
      isCommand: true
    });

    const errorCommands = await MessageV2.countDocuments({
      groupId: groupJid,
      isCommand: true,
      hasError: true
    });

    if (totalCommands === 0) return '0%';
    
    const errorRate = (errorCommands / totalCommands) * 100;
    return `${errorRate.toFixed(1)}%`;
  }

  /**
   * 📈 Taxa de entrada
   */
  private async getJoinRate(groupJid: string): Promise<number> {
    const joins = await MessageV2.countDocuments({
      groupId: groupJid,
      messageType: 'join'
    });

    const totalMembers = await MessageV2.countDocuments({
      groupId: groupJid
    });

    return totalMembers > 0 ? Math.round((joins / totalMembers) * 100) : 0;
  }

  /**
   * 📉 Taxa de saída
   */
  private async getLeaveRate(groupJid: string): Promise<number> {
    const leaves = await MessageV2.countDocuments({
      groupId: groupJid,
      messageType: 'leave'
    });

    const totalMembers = await MessageV2.countDocuments({
      groupId: groupJid
    });

    return totalMembers > 0 ? Math.round((leaves / totalMembers) * 100) : 0;
  }

  /**
   * 📅 Dias desde criação
   */
  private getDaysSinceCreation(createdAt: Date): number {
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - createdAt.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
}
