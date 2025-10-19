import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { ErrorHandlerV2 } from '@/core/v2/ErrorHandlerV2';
import { ValidationManagerV2 } from '@/core/v2/ValidationManagerV2';

/**
 * 👥 GROUP HANDLER V2
 * 
 * Handler especializado para gerenciamento de grupos no sistema V2.
 * Controla eventos de grupo, membros, configurações e moderação.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface GroupContext {
  groupId: string;
  groupName: string;
  participants: GroupParticipant[];
  admins: string[];
  owner: string;
  isBotAdmin: boolean;
  isBotOwner: boolean;
  settings: GroupSettings;
  metadata: GroupMetadata;
}

export interface GroupParticipant {
  jid: string;
  name: string;
  isAdmin: boolean;
  isOwner: boolean;
  joinedAt: Date;
  lastSeen?: Date;
  messageCount: number;
  isMuted: boolean;
  muteExpires?: Date;
  warnings: number;
  isBlacklisted: boolean;
}

export interface GroupSettings {
  aiEnabled: boolean;
  welcomeEnabled: boolean;
  goodbyeEnabled: boolean;
  antispamEnabled: boolean;
  antilinkEnabled: boolean;
  autoDeleteEnabled: boolean;
  autoDeleteDelay: number; // em minutos
  maxWarnings: number;
  muteDuration: number; // em minutos
  allowCommands: boolean;
  allowMedia: boolean;
  allowStickers: boolean;
  allowLinks: boolean;
  allowInvites: boolean;
  language: string;
  timezone: string;
}

export interface GroupMetadata {
  createdAt: Date;
  updatedAt: Date;
  totalMessages: number;
  activeMembers: number;
  totalMembers: number;
  lastActivity: Date;
  isActive: boolean;
  personality: string;
  customCommands: string[];
  blacklist: string[];
  whitelist: string[];
}

export interface GroupEvent {
  type: GroupEventType;
  groupId: string;
  participantId?: string;
  participantName?: string;
  adminId?: string;
  adminName?: string;
  data: any;
  timestamp: Date;
}

export enum GroupEventType {
  MEMBER_JOINED = 'member_joined',
  MEMBER_LEFT = 'member_left',
  MEMBER_PROMOTED = 'member_promoted',
  MEMBER_DEMOTED = 'member_demoted',
  MEMBER_MUTED = 'member_muted',
  MEMBER_UNMUTED = 'member_unmuted',
  MEMBER_WARNED = 'member_warned',
  MEMBER_BANNED = 'member_banned',
  MEMBER_UNBANNED = 'member_unbanned',
  GROUP_CREATED = 'group_created',
  GROUP_UPDATED = 'group_updated',
  GROUP_DELETED = 'group_deleted',
  SETTINGS_CHANGED = 'settings_changed',
  BOT_ADDED = 'bot_added',
  BOT_REMOVED = 'bot_removed'
}

@injectable()
export class GroupHandlerV2 {
  private readonly groupCache = new Map<string, GroupContext & { lastAccess: number }>();
  private readonly eventHistory = new Map<string, GroupEvent[]>();
  private cacheCleanupInterval: NodeJS.Timeout | null = null;

  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor,
    @inject(TYPES.GroupServiceV2) private groupService: GroupServiceV2,
    @inject(TYPES.UserServiceV2) private userService: UserServiceV2,
    @inject(TYPES.MessageServiceV2) private messageService: MessageServiceV2,
    @inject(TYPES.ErrorHandlerV2) private errorHandler: ErrorHandlerV2,
    @inject(TYPES.ValidationManagerV2) private validationManager: ValidationManagerV2
  ) {
    // ✅ INICIAR LIMPEZA AUTOMÁTICA DE CACHE
    this.startCacheCleanup();
  }

  /**
   * 🎭 Obter personalidade ativa do grupo
   */
  public async getActivePersonality(groupId: string): Promise<string> {
    try {
      const group = await this.groupService.getGroupById(groupId);
      if (group && group.settings && group.settings.activePersonality) {
        return group.settings.activePersonality;
      }
      return 'padrao';
    } catch (error) {
      console.error('❌ [GroupHandlerV2] Erro ao obter personalidade:', error);
      return 'padrao';
    }
  }

  /**
   * 👥 Processa evento de grupo
   */
  public async processGroupEvent(event: GroupEvent): Promise<void> {
    const startTime = process.hrtime.bigint();

    try {
      // 1. Validar evento
      const validationResult = await this.validateGroupEvent(event);
      if (!validationResult.valid) {
        console.warn(`⚠️ [GroupHandlerV2] Evento inválido:`, validationResult.errors);
        return;
      }

      // 2. Processar evento baseado no tipo
      await this.processEventByType(event);

      // 3. Atualizar cache do grupo
      await this.updateGroupCache(event.groupId);

      // 4. Registrar evento
      this.recordGroupEvent(event);

      // 5. Executar ações automáticas
      await this.executeAutomaticActions(event);

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'processGroupEvent',
        groupId: event.groupId,
        metadata: { eventType: event.type }
      });
    } finally {
      this.performanceMonitor.recordExecutionTime('GroupHandlerV2.processGroupEvent', startTime);
    }
  }

  /**
   * ✅ Valida evento de grupo
   */
  private async validateGroupEvent(event: GroupEvent): Promise<any> {
    const rules = [
      {
        field: 'type',
        required: true,
        type: 'string' as const,
        enum: Object.values(GroupEventType)
      },
      {
        field: 'groupId',
        required: true,
        type: 'string' as const,
        pattern: /^\d+@g\.us$/
      },
      {
        field: 'timestamp',
        required: true,
        type: 'date' as const
      }
    ];

    return this.validationManager.validate(event, rules, {});
  }

  /**
   * 🔄 Processa evento baseado no tipo
   */
  private async processEventByType(event: GroupEvent): Promise<void> {
    switch (event.type) {
      case GroupEventType.MEMBER_JOINED:
        await this.handleMemberJoined(event);
        break;
      case GroupEventType.MEMBER_LEFT:
        await this.handleMemberLeft(event);
        break;
      case GroupEventType.MEMBER_PROMOTED:
        await this.handleMemberPromoted(event);
        break;
      case GroupEventType.MEMBER_DEMOTED:
        await this.handleMemberDemoted(event);
        break;
      case GroupEventType.MEMBER_MUTED:
        await this.handleMemberMuted(event);
        break;
      case GroupEventType.MEMBER_UNMUTED:
        await this.handleMemberUnmuted(event);
        break;
      case GroupEventType.MEMBER_WARNED:
        await this.handleMemberWarned(event);
        break;
      case GroupEventType.MEMBER_BANNED:
        await this.handleMemberBanned(event);
        break;
      case GroupEventType.MEMBER_UNBANNED:
        await this.handleMemberUnbanned(event);
        break;
      case GroupEventType.GROUP_CREATED:
        await this.handleGroupCreated(event);
        break;
      case GroupEventType.GROUP_UPDATED:
        await this.handleGroupUpdated(event);
        break;
      case GroupEventType.SETTINGS_CHANGED:
        await this.handleSettingsChanged(event);
        break;
      case GroupEventType.BOT_ADDED:
        await this.handleBotAdded(event);
        break;
      case GroupEventType.BOT_REMOVED:
        await this.handleBotRemoved(event);
        break;
      default:
        console.warn(`⚠️ [GroupHandlerV2] Tipo de evento não tratado: ${event.type}`);
    }
  }

  /**
   * 👋 Membro entrou no grupo - COMPLETAMENTE DESABILITADO
   * O UnifiedWelcomeServiceV2 é o ÚNICO sistema que processa entradas
   * Esta função agora apenas registra logs informativos
   */
  private async handleMemberJoined(event: GroupEvent): Promise<void> {
    const { groupId, participantId, participantName } = event;
    
    try {
      console.log(`📝 [GroupHandlerV2] LOG: ${participantName} (${participantId}) entrou em ${groupId}`);
      console.log(`📝 [GroupHandlerV2] PROCESSAMENTO: Delegado para UnifiedWelcomeServiceV2`);
      
      // ✅ APENAS LOGS - NENHUM PROCESSAMENTO
      // ✅ UnifiedWelcomeServiceV2 processa TUDO (blacklist + boas-vindas)
      
    } catch (error) {
      console.error(`❌ [GroupHandlerV2] Erro no log de entrada de ${participantName}:`, error);
      // ✅ Não propagar erro - apenas log
    }
  }

  /**
   * 👋 Membro saiu do grupo
   */
  private async handleMemberLeft(event: GroupEvent): Promise<void> {
    const { groupId, participantId, participantName } = event;
    
    try {
      // Remover membro do grupo
      // TODO: Implementar removeMember no GroupServiceV2
      // await this.groupService.removeMember(groupId, participantId!);
      
      // Enviar mensagem de despedida se habilitado
      const group = await this.groupService.getGroup(groupId);
      if (group?.settings?.goodbyeEnabled) {
        await this.sendGoodbyeMessage(groupId, participantName!);
      }

      console.log(`👋 [GroupHandlerV2] Membro ${participantName} saiu do grupo ${groupId}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'handleMemberLeft',
        groupId,
        metadata: { participantId, participantName }
      });
    }
  }

  /**
   * ⬆️ Membro foi promovido
   */
  private async handleMemberPromoted(event: GroupEvent): Promise<void> {
    const { groupId, participantId, participantName, adminId, adminName } = event;
    
    try {
      // TODO: Implementar promoteMember no serviço

      // await this.groupService.promoteMember(groupId, participantId!);
      
      console.log(`⬆️ [GroupHandlerV2] ${participantName} foi promovido por ${adminName} no grupo ${groupId}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'handleMemberPromoted',
        groupId,
        metadata: { participantId, participantName, adminId, adminName }
      });
    }
  }

  /**
   * ⬇️ Membro foi rebaixado
   */
  private async handleMemberDemoted(event: GroupEvent): Promise<void> {
    const { groupId, participantId, participantName, adminId, adminName } = event;
    
    try {
      // TODO: Implementar demoteMember no serviço

      // await this.groupService.demoteMember(groupId, participantId!);
      
      console.log(`⬇️ [GroupHandlerV2] ${participantName} foi rebaixado por ${adminName} no grupo ${groupId}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'handleMemberDemoted',
        groupId,
        metadata: { participantId, participantName, adminId, adminName }
      });
    }
  }

  /**
   * 🔇 Membro foi mutado
   */
  private async handleMemberMuted(event: GroupEvent): Promise<void> {
    const { groupId, participantId, participantName, adminId, adminName, data } = event;
    
    try {
      const duration = data?.duration || 30; // 30 minutos por padrão
      // TODO: Implementar muteMember no serviço

      // await this.groupService.muteMember(groupId, participantId!, duration);
      
      console.log(`🔇 [GroupHandlerV2] ${participantName} foi mutado por ${duration} minutos por ${adminName} no grupo ${groupId}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'handleMemberMuted',
        groupId,
        metadata: { participantId, participantName, adminId, adminName, duration: data?.duration }
      });
    }
  }

  /**
   * 🔊 Membro foi desmutado
   */
  private async handleMemberUnmuted(event: GroupEvent): Promise<void> {
    const { groupId, participantId, participantName, adminId, adminName } = event;
    
    try {
      // TODO: Implementar unmuteMember no serviço

      // await this.groupService.unmuteMember(groupId, participantId!);
      
      console.log(`🔊 [GroupHandlerV2] ${participantName} foi desmutado por ${adminName} no grupo ${groupId}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'handleMemberUnmuted',
        groupId,
        metadata: { participantId, participantName, adminId, adminName }
      });
    }
  }

  /**
   * ⚠️ Membro foi advertido
   */
  private async handleMemberWarned(event: GroupEvent): Promise<void> {
    const { groupId, participantId, participantName, adminId, adminName, data } = event;
    
    try {
      const reason = data?.reason || 'Sem motivo especificado';
      // TODO: Implementar warnMember no serviço

      // await this.groupService.warnMember(groupId, participantId!, reason, adminId!);
      
      console.log(`⚠️ [GroupHandlerV2] ${participantName} foi advertido por ${adminName}: ${reason} no grupo ${groupId}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'handleMemberWarned',
        groupId,
        metadata: { participantId, participantName, adminId, adminName, reason: data?.reason }
      });
    }
  }

  /**
   * 🚫 Membro foi banido
   */
  private async handleMemberBanned(event: GroupEvent): Promise<void> {
    const { groupId, participantId, participantName, adminId, adminName, data } = event;
    
    try {
      const reason = data?.reason || 'Sem motivo especificado';
      await this.groupService.addToBlacklist(groupId, participantId!);
      
      console.log(`🚫 [GroupHandlerV2] ${participantName} foi banido por ${adminName}: ${reason} no grupo ${groupId}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'handleMemberBanned',
        groupId,
        metadata: { participantId, participantName, adminId, adminName, reason: data?.reason }
      });
    }
  }

  /**
   * ✅ Membro foi desbanido
   */
  private async handleMemberUnbanned(event: GroupEvent): Promise<void> {
    const { groupId, participantId, participantName, adminId, adminName } = event;
    
    try {
      await this.groupService.removeFromBlacklist(groupId, participantId!);
      
      console.log(`✅ [GroupHandlerV2] ${participantName} foi desbanido por ${adminName} no grupo ${groupId}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'handleMemberUnbanned',
        groupId,
        metadata: { participantId, participantName, adminId, adminName }
      });
    }
  }

  /**
   * 🆕 Grupo foi criado
   */
  private async handleGroupCreated(event: GroupEvent): Promise<void> {
    const { groupId, data } = event;
    
    try {
      const groupName = data?.groupName || 'Grupo sem nome';
      // TODO: Implementar createGroup no serviço

      // await this.groupService.createGroup(groupId, groupName, data?.settings);
      
      console.log(`🆕 [GroupHandlerV2] Grupo ${groupName} (${groupId}) foi criado`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'handleGroupCreated',
        groupId,
        metadata: { groupName: data?.groupName }
      });
    }
  }

  /**
   * 🔄 Grupo foi atualizado
   */
  private async handleGroupUpdated(event: GroupEvent): Promise<void> {
    const { groupId, data } = event;
    
    try {
      await this.groupService.updateGroupSettings(groupId, data?.settings || {});
      
      console.log(`🔄 [GroupHandlerV2] Grupo ${groupId} foi atualizado`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'handleGroupUpdated',
        groupId,
        metadata: { settings: data?.settings }
      });
    }
  }

  /**
   * ⚙️ Configurações foram alteradas
   */
  private async handleSettingsChanged(event: GroupEvent): Promise<void> {
    const { groupId, data } = event;
    
    try {
      await this.groupService.updateGroupSettings(groupId, data?.settings || {});
      
      console.log(`⚙️ [GroupHandlerV2] Configurações do grupo ${groupId} foram alteradas`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'handleSettingsChanged',
        groupId,
        metadata: { settings: data?.settings }
      });
    }
  }

  /**
   * 🤖 Bot foi adicionado
   */
  private async handleBotAdded(event: GroupEvent): Promise<void> {
    const { groupId } = event;
    
    try {
      // Ativar funcionalidades do bot no grupo
      await this.groupService.updateGroupSettings(groupId, {
        aiEnabled: true,
        welcomeEnabled: true,
        goodbyeEnabled: true
      });
      
      console.log(`🤖 [GroupHandlerV2] Bot foi adicionado ao grupo ${groupId}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'handleBotAdded',
        groupId
      });
    }
  }

  /**
   * 🤖 Bot foi removido
   */
  private async handleBotRemoved(event: GroupEvent): Promise<void> {
    const { groupId } = event;
    
    try {
      // Desativar funcionalidades do bot no grupo
      await this.groupService.updateGroupSettings(groupId, {
        aiEnabled: false,
        welcomeEnabled: false,
        goodbyeEnabled: false
      });
      
      console.log(`🤖 [GroupHandlerV2] Bot foi removido do grupo ${groupId}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'handleBotRemoved',
        groupId
      });
    }
  }

  /**
   * 📝 Registra evento de grupo
   */
  private recordGroupEvent(event: GroupEvent): void {
    const events = this.eventHistory.get(event.groupId) || [];
    events.push(event);
    
    // Manter apenas os últimos 100 eventos por grupo
    if (events.length > 100) {
      events.splice(0, events.length - 100);
    }
    
    this.eventHistory.set(event.groupId, events);
  }

  /**
   * 🔄 Atualiza cache do grupo
   */
  private async updateGroupCache(groupId: string): Promise<void> {
    try {
      const group = await this.groupService.getGroup(groupId);
      if (group) {
        this.groupCache.set(groupId, group);
      }
    } catch (error) {
      console.warn(`⚠️ [GroupHandlerV2] Erro ao atualizar cache do grupo ${groupId}:`, error);
    }
  }

  /**
   * 🤖 Executa ações automáticas
   */
  private async executeAutomaticActions(event: GroupEvent): Promise<void> {
    // TODO: Implementar ações automáticas baseadas no tipo de evento
    // Ex: Auto-ban após X advertências, auto-mute por spam, etc.
  }

  /**
   * 👋 Envia mensagem de boas-vindas
   */
  private async sendWelcomeMessage(groupId: string, userId: string, userName: string): Promise<void> {
    try {
      console.log(`🎯 [GroupHandlerV2] Preparando mensagem de boas-vindas para ${userName}`);
      
      // Obter configurações do grupo para mensagem personalizada
      const group = await this.groupService.getGroup(groupId);
      let welcomeMessage = group?.settings?.welcomeMessage || `🎉 Bem-vindo(a) ao grupo, ${userName}!`;
      
      // Substituir tags na mensagem
      welcomeMessage = welcomeMessage
        .replace(/\[@usr\]/g, userName)
        .replace(/\[usr\]/g, userName)
        .replace(/\[grupo\]/g, group?.name || 'este grupo')
        .replace(/\[br\]/g, '\n');

      // TODO: Implementar envio de mensagem via sock
      console.log(`👋 [GroupHandlerV2] Mensagem de boas-vindas: ${welcomeMessage}`);
      console.log(`👋 [GroupHandlerV2] Mencionando usuário: ${userId}`);
    } catch (error) {
      console.error(`❌ [GroupHandlerV2] Erro ao enviar boas-vindas para ${userName}:`, error);
    }
  }

  /**
   * 👋 Envia mensagem de despedida
   */
  private async sendGoodbyeMessage(groupId: string, userName: string): Promise<void> {
    try {
      console.log(`🎯 [GroupHandlerV2] Preparando mensagem de despedida para ${userName}`);
      
      // Obter configurações do grupo para mensagem personalizada
      const group = await this.groupService.getGroup(groupId);
      const goodbyeMessages = group?.settings?.goodbyeMessages || [`👋 Até logo, ${userName}!`];
      
      // Escolher uma mensagem aleatória se houver múltiplas
      const goodbyeMessage = goodbyeMessages[Math.floor(Math.random() * goodbyeMessages.length)];
      
      // Substituir tags na mensagem
      const processedMessage = goodbyeMessage
        .replace(/\[@usr\]/g, userName)
        .replace(/\[usr\]/g, userName)
        .replace(/\[grupo\]/g, group?.name || 'este grupo')
        .replace(/\[br\]/g, '\n');

      // TODO: Implementar envio de mensagem via sock
      console.log(`👋 [GroupHandlerV2] Mensagem de despedida: ${processedMessage}`);
    } catch (error) {
      console.error(`❌ [GroupHandlerV2] Erro ao enviar despedida para ${userName}:`, error);
    }
  }

  /**
   * 📊 Obtém estatísticas do grupo
   */
  public async getGroupStats(groupId: string): Promise<any> {
    try {
      const group = await this.groupService.getGroup(groupId);
      const events = this.eventHistory.get(groupId) || [];
      
      return {
        groupId,
        totalMembers: group?.participants?.length || 0,
        totalEvents: events.length,
        lastActivity: group?.metadata?.lastActivity,
        isActive: group?.metadata?.isActive || false,
        settings: group?.settings
      };
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'GroupHandlerV2',
        function: 'getGroupStats',
        groupId
      });
      return null;
    }
  }

  /**
   * 📈 Obtém histórico de eventos
   */
  public getEventHistory(groupId: string, limit: number = 50): GroupEvent[] {
    const events = this.eventHistory.get(groupId) || [];
    return events.slice(-limit);
  }

  /**
   * 🧹 Limpa cache de grupos
   */
  public clearGroupCache(): void {
    this.groupCache.clear();
  }

  /**
   * 🧹 Limpa histórico de eventos
   */
  public clearEventHistory(): void {
    this.eventHistory.clear();
  }

  /**
   * 🤖 Verifica se IA está ativa no grupo
   */
  public async isAIEnabled(groupId: string): Promise<boolean> {
    try {
      const group = await this.groupService.getGroup(groupId);
      return group?.settings?.aiEnabled || false;
    } catch (error) {
      console.error('❌ [GroupHandlerV2] Erro ao verificar status da IA:', error);
      return false;
    }
  }

  /**
   * 🧹 Inicia limpeza automática de cache para evitar memory leaks
   */
  private startCacheCleanup(): void {
    // Limpar cache a cada 5 minutos
    this.cacheCleanupInterval = setInterval(() => {
      try {
        const now = Date.now();
        let cleanedCount = 0;
        
        // Limpar cache de grupos (TTL: 10 minutos)
        for (const [key, value] of this.groupCache.entries()) {
          if (now - value.lastAccess > 600000) { // 10 minutos
            this.groupCache.delete(key);
            cleanedCount++;
          }
        }
        
        // Limpar histórico de eventos (TTL: 1 hora)
        for (const [key, events] of this.eventHistory.entries()) {
          const recentEvents = events.filter(event => 
            now - event.timestamp.getTime() < 3600000 // 1 hora
          );
          
          if (recentEvents.length === 0) {
            this.eventHistory.delete(key);
            cleanedCount++;
          } else if (recentEvents.length !== events.length) {
            this.eventHistory.set(key, recentEvents);
            cleanedCount++;
          }
        }
        
        if (cleanedCount > 0) {
          console.log(`🧹 [GroupHandlerV2] Cache limpo: ${cleanedCount} entradas removidas`);
        }
        
      } catch (error) {
        console.error('❌ [GroupHandlerV2] Erro na limpeza de cache:', error);
      }
    }, 300000); // 5 minutos
    
    console.log('🧹 [GroupHandlerV2] Limpeza automática de cache iniciada');
  }

  /**
   * 🛑 Para limpeza de cache
   */
  public stopCacheCleanup(): void {
    if (this.cacheCleanupInterval) {
      clearInterval(this.cacheCleanupInterval);
      this.cacheCleanupInterval = null;
      console.log('🛑 [GroupHandlerV2] Limpeza de cache parada');
    }
  }
}
