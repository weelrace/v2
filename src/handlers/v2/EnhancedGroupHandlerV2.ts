import { injectable } from 'inversify';
import { GroupMemberHistoryServiceV2 } from '../../services/v2/GroupMemberHistoryServiceV2';
import { GroupMemberV2 } from '../../database/models/v2/GroupMemberV2Schema';
import { GroupV2 } from '../../database/models/v2/GroupV2Schema';

/**
 * 🔄 ENHANCED GROUP HANDLER V2
 * 
 * Handler aprimorado para eventos de grupo com rastreamento completo
 * de entrada/saída de membros e histórico detalhado.
 */

export interface GroupEvent {
  type: 'member_joined' | 'member_left' | 'member_removed' | 'member_added';
  groupId: string;
  participantId: string;
  participantName?: string;
  performedBy?: string;
  reason?: string;
  timestamp: Date;
}

@injectable()
export class EnhancedGroupHandlerV2 {
  constructor(
    private historyService: GroupMemberHistoryServiceV2
  ) {}

  /**
   * 🔄 Processa evento de grupo
   */
  async processGroupEvent(event: GroupEvent): Promise<void> {
    try {
      console.log(`🔄 [EnhancedGroupHandlerV2] Processando evento: ${event.type} - ${event.participantId} em ${event.groupId}`);
      
      switch (event.type) {
        case 'member_joined':
          await this.handleMemberJoined(event);
          break;
        case 'member_left':
          await this.handleMemberLeft(event);
          break;
        case 'member_removed':
          await this.handleMemberRemoved(event);
          break;
        case 'member_added':
          await this.handleMemberAdded(event);
          break;
        default:
          console.warn(`⚠️ [EnhancedGroupHandlerV2] Tipo de evento não reconhecido: ${event.type}`);
      }
    } catch (error) {
      console.error('❌ [EnhancedGroupHandlerV2] Erro ao processar evento:', error);
    }
  }

  /**
   * 👋 Membro entrou no grupo - COMPLETAMENTE DESABILITADO
   * O UnifiedWelcomeServiceV2 é o ÚNICO sistema que processa entradas
   * Esta função agora apenas registra logs informativos
   */
  private async handleMemberJoined(event: GroupEvent): Promise<void> {
    const { groupId, participantId, participantName, performedBy } = event;
    
    try {
      console.log(`📝 [EnhancedGroupHandlerV2] LOG: ${participantName} (${participantId}) entrou em ${groupId}`);
      console.log(`📝 [EnhancedGroupHandlerV2] PROCESSAMENTO: Delegado para UnifiedWelcomeServiceV2`);
      
      // ✅ APENAS LOGS - NENHUM PROCESSAMENTO
      // ✅ UnifiedWelcomeServiceV2 processa TUDO (histórico + boas-vindas + blacklist)
      
    } catch (error) {
      console.error('❌ [EnhancedGroupHandlerV2] Erro no log de entrada:', error);
      // ✅ Não propagar erro - apenas log
    }
  }

  /**
   * 👋 Membro saiu do grupo
   */
  private async handleMemberLeft(event: GroupEvent): Promise<void> {
    const { groupId, participantId, participantName, performedBy } = event;
    
    try {
      // Obter dados do grupo
      const group = await GroupV2.findOne({ groupId });
      const groupData = group ? {
        name: group.name,
        participantCount: group.participantCount,
        admins: group.admins,
        owner: group.owner
      } : undefined;
      
      // Registrar no histórico
      await this.historyService.recordMemberAction({
        groupId,
        userId: participantId,
        action: 'left',
        performedBy,
        userData: {
          pushName: participantName,
          isAdmin: false,
          isSuperAdmin: false,
          profilePicUrl: undefined
        },
        groupData
      });
      
      // Atualizar registro de membro
      await this.updateMemberStatus(groupId, participantId, {
        isActive: false,
        leftAt: new Date(),
        leftBy: 'self',
        totalLeaves: 1
      });
      
      console.log(`👋 [EnhancedGroupHandlerV2] SAÍDA: ${participantName} (${participantId}) saiu de ${groupId}`);
      
    } catch (error) {
      console.error('❌ [EnhancedGroupHandlerV2] Erro ao processar saída:', error);
    }
  }

  /**
   * 🚫 Membro foi removido do grupo
   */
  private async handleMemberRemoved(event: GroupEvent): Promise<void> {
    const { groupId, participantId, participantName, performedBy, reason } = event;
    
    try {
      // Obter dados do grupo
      const group = await GroupV2.findOne({ groupId });
      const groupData = group ? {
        name: group.name,
        participantCount: group.participantCount,
        admins: group.admins,
        owner: group.owner
      } : undefined;
      
      // Registrar no histórico
      await this.historyService.recordMemberAction({
        groupId,
        userId: participantId,
        action: 'removed',
        performedBy,
        reason,
        userData: {
          pushName: participantName,
          isAdmin: false,
          isSuperAdmin: false,
          profilePicUrl: undefined
        },
        groupData
      });
      
      // Atualizar registro de membro
      await this.updateMemberStatus(groupId, participantId, {
        isActive: false,
        leftAt: new Date(),
        removedAt: new Date(),
        removedBy: performedBy,
        leftBy: 'admin',
        totalLeaves: 1,
        wasRemoved: true
      });
      
      console.log(`🚫 [EnhancedGroupHandlerV2] REMOÇÃO: ${participantName} (${participantId}) removido de ${groupId} por ${performedBy}`);
      
    } catch (error) {
      console.error('❌ [EnhancedGroupHandlerV2] Erro ao processar remoção:', error);
    }
  }

  /**
   * ➕ Membro foi adicionado ao grupo
   */
  private async handleMemberAdded(event: GroupEvent): Promise<void> {
    const { groupId, participantId, participantName, performedBy } = event;
    
    try {
      // Verificar se é uma reentrada
      const reentryCheck = await this.historyService.checkReentry(groupId, participantId);
      
      // Obter dados do grupo
      const group = await GroupV2.findOne({ groupId });
      const groupData = group ? {
        name: group.name,
        participantCount: group.participantCount,
        admins: group.admins,
        owner: group.owner
      } : undefined;
      
      // Registrar no histórico
      await this.historyService.recordMemberAction({
        groupId,
        userId: participantId,
        action: 'added',
        performedBy,
        userData: {
          pushName: participantName,
          isAdmin: false,
          isSuperAdmin: false,
          profilePicUrl: undefined
        },
        groupData
      });
      
      // Criar ou atualizar registro de membro
      await this.createOrUpdateMember(groupId, participantId, {
        pushName: participantName,
        isReentry: reentryCheck.isReentry,
        totalEntries: reentryCheck.previousEntries + 1,
        addedBy: performedBy
      });
      
      // Log da ação
      const actionType = reentryCheck.isReentry ? 'REENTRADA (ADICIONADO)' : 'ADIÇÃO';
      console.log(`➕ [EnhancedGroupHandlerV2] ${actionType}: ${participantName} (${participantId}) adicionado em ${groupId} por ${performedBy}`);
      
    } catch (error) {
      console.error('❌ [EnhancedGroupHandlerV2] Erro ao processar adição:', error);
    }
  }

  /**
   * 👤 Criar ou atualizar membro
   */
  private async createOrUpdateMember(groupId: string, userId: string, data: {
    pushName?: string;
    isReentry: boolean;
    totalEntries: number;
    addedBy?: string;
  }): Promise<void> {
    try {
      const member = await GroupMemberV2.findOneAndUpdate(
        { groupId, userId },
        {
          $set: {
            pushName: data.pushName,
            isActive: true,
            isReentry: data.isReentry,
            totalEntries: data.totalEntries,
            addedBy: data.addedBy,
            joinedAt: new Date(),
            leftAt: undefined,
            removedAt: undefined,
            removedBy: undefined,
            leftBy: 'self'
          },
          $setOnInsert: {
            groupId,
            userId,
            isAdmin: false,
            isSuperAdmin: false,
            totalLeaves: 0,
            wasRemoved: false,
            stats: {
              totalMessages: 0,
              totalCommands: 0,
              totalWarnings: 0,
              lastActivity: new Date()
            },
            userData: {
              isBot: false,
              isOwner: false,
              isGlobalAdmin: false,
              isBlocked: false,
              isVerified: false
            },
            groupData: {
              name: 'Grupo Desconhecido',
              participantCount: 0,
              admins: [],
              owner: ''
            },
            settings: {
              isMuted: false,
              isBlacklisted: false,
              customPermissions: []
            }
          }
        },
        { upsert: true, new: true }
      );
      
      console.log(`👤 [EnhancedGroupHandlerV2] Membro ${data.isReentry ? 'atualizado' : 'criado'}: ${userId} em ${groupId}`);
      
    } catch (error) {
      console.error('❌ [EnhancedGroupHandlerV2] Erro ao criar/atualizar membro:', error);
    }
  }

  /**
   * 📝 Atualizar status do membro
   */
  private async updateMemberStatus(groupId: string, userId: string, data: {
    isActive: boolean;
    leftAt?: Date;
    removedAt?: Date;
    removedBy?: string;
    leftBy?: 'self' | 'admin' | 'bot';
    totalLeaves?: number;
    wasRemoved?: boolean;
  }): Promise<void> {
    try {
      const updateData: any = {
        isActive: data.isActive,
        leftAt: data.leftAt,
        removedAt: data.removedAt,
        removedBy: data.removedBy,
        leftBy: data.leftBy,
        wasRemoved: data.wasRemoved
      };
      
      if (data.totalLeaves) {
        updateData.$inc = { totalLeaves: data.totalLeaves };
      }
      
      await GroupMemberV2.findOneAndUpdate(
        { groupId, userId },
        updateData
      );
      
      console.log(`📝 [EnhancedGroupHandlerV2] Status atualizado: ${userId} em ${groupId}`);
      
    } catch (error) {
      console.error('❌ [EnhancedGroupHandlerV2] Erro ao atualizar status:', error);
    }
  }

  /**
   * 📊 Obter estatísticas do grupo
   */
  async getGroupStats(groupId: string): Promise<any> {
    try {
      const stats = await GroupMemberV2.aggregate([
        { $match: { groupId } },
        {
          $group: {
            _id: '$groupId',
            totalMembers: { $sum: 1 },
            activeMembers: { $sum: { $cond: ['$isActive', 1, 0] } },
            inactiveMembers: { $sum: { $cond: ['$isActive', 0, 1] } }
          }
        }
      ]);
      const reentryStats = await this.historyService.getReentryStats(groupId);
      
      return {
        ...stats[0],
        reentryStats
      };
    } catch (error) {
      console.error('❌ [EnhancedGroupHandlerV2] Erro ao obter estatísticas:', error);
      return null;
    }
  }

  /**
   * 🔍 Verificar se usuário já foi do grupo
   */
  async hasUserBeenInGroup(groupId: string, userId: string): Promise<boolean> {
    try {
      return await this.historyService.hasUserBeenInGroup(groupId, userId);
    } catch (error) {
      console.error('❌ [EnhancedGroupHandlerV2] Erro ao verificar histórico:', error);
      return false;
    }
  }

  /**
   * 📚 Obter histórico do usuário
   */
  async getUserHistory(groupId: string, userId: string): Promise<any[]> {
    try {
      return await this.historyService.getUserGroupHistory(groupId, userId);
    } catch (error) {
      console.error('❌ [EnhancedGroupHandlerV2] Erro ao obter histórico:', error);
      return [];
    }
  }

  /**
   * 📊 Obter relatório de atividade
   */
  async getActivityReport(groupId: string, startDate: Date, endDate: Date): Promise<any> {
    try {
      return await this.historyService.getActivityReport(groupId, startDate, endDate);
    } catch (error) {
      console.error('❌ [EnhancedGroupHandlerV2] Erro ao obter relatório:', error);
      return null;
    }
  }
}
