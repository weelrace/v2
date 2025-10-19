import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { ErrorHandlerV2 } from '@/core/v2/ErrorHandlerV2';
import { ValidationManagerV2 } from '@/core/v2/ValidationManagerV2';

/**
 * 👤 USER HANDLER V2
 * 
 * Handler especializado para gerenciamento de usuários no sistema V2.
 * Controla perfis, atividades, preferências e interações dos usuários.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface UserContext {
  userId: string;
  userName: string;
  userNumber: string;
  profile: UserProfile;
  preferences: UserPreferences;
  activity: UserActivity;
  metadata: UserMetadata;
}

export interface UserProfile {
  name: string;
  bio?: string;
  profilePicUrl?: string;
  lastSeen?: Date;
  isOnline: boolean;
  status?: string;
  personality: string;
  level: UserLevel;
  joinDate: Date;
  lastActivity: Date;
}

export interface UserPreferences {
  language: string;
  timezone: string;
  notifications: NotificationSettings;
  privacy: PrivacySettings;
  ai: AISettings;
  theme: string;
  autoReply: boolean;
  autoReplyMessage?: string;
}

export interface NotificationSettings {
  messages: boolean;
  mentions: boolean;
  groups: boolean;
  commands: boolean;
  system: boolean;
  quietHours: boolean;
  quietStart?: string; // HH:MM
  quietEnd?: string;   // HH:MM
}

export interface PrivacySettings {
  showLastSeen: boolean;
  showOnlineStatus: boolean;
  showReadReceipts: boolean;
  allowGroupInvites: boolean;
  allowDirectMessages: boolean;
  shareLocation: boolean;
}

export interface AISettings {
  enabled: boolean;
  personality: string;
  responseStyle: 'formal' | 'casual' | 'friendly' | 'professional';
  autoRespond: boolean;
  learningEnabled: boolean;
  contextAware: boolean;
}

export interface UserActivity {
  totalMessages: number;
  totalCommands: number;
  totalGroups: number;
  activeGroups: string[];
  lastMessageAt?: Date;
  lastCommandAt?: Date;
  streakDays: number;
  longestStreak: number;
  averageResponseTime: number; // em segundos
  favoriteCommands: string[];
  mostActiveGroup?: string;
}

export interface UserMetadata {
  createdAt: Date;
  updatedAt: Date;
  isVerified: boolean;
  isBlocked: boolean;
  isMuted: boolean;
  muteExpires?: Date;
  warnings: number;
  isBlacklisted: boolean;
  blacklistReason?: string;
  customData: Record<string, any>;
  tags: string[];
}

export enum UserLevel {
  MEMBER = 'member',
  VIP = 'vip',
  MODERATOR = 'moderator',
  ADMIN = 'admin',
  OWNER = 'owner',
  BOT = 'bot'
}

export interface UserEvent {
  type: UserEventType;
  userId: string;
  groupId?: string;
  data: any;
  timestamp: Date;
}

export enum UserEventType {
  PROFILE_UPDATED = 'profile_updated',
  PREFERENCES_CHANGED = 'preferences_changed',
  ACTIVITY_RECORDED = 'activity_recorded',
  LEVEL_CHANGED = 'level_changed',
  WARNED = 'warned',
  MUTED = 'muted',
  UNMUTED = 'unmuted',
  BLOCKED = 'blocked',
  UNBLOCKED = 'unblocked',
  BLACKLISTED = 'blacklisted',
  UNBLACKLISTED = 'unblacklisted',
  MESSAGE_SENT = 'message_sent',
  COMMAND_EXECUTED = 'command_executed',
  GROUP_JOINED = 'group_joined',
  GROUP_LEFT = 'group_left'
}

@injectable()
export class UserHandlerV2 {
  private readonly userCache = new Map<string, UserContext>();
  private readonly activityCache = new Map<string, UserActivity>();
  private readonly eventHistory = new Map<string, UserEvent[]>();

  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor,
    @inject(TYPES.UserServiceV2) private userService: UserServiceV2,
    @inject(TYPES.GroupServiceV2) private groupService: GroupServiceV2,
    @inject(TYPES.MessageServiceV2) private messageService: MessageServiceV2,
    @inject(TYPES.ErrorHandlerV2) private errorHandler: ErrorHandlerV2,
    @inject(TYPES.ValidationManagerV2) private validationManager: ValidationManagerV2
  ) {}

  /**
   * 👤 Processa evento de usuário
   */
  public async processUserEvent(event: UserEvent): Promise<void> {
    const startTime = process.hrtime.bigint();

    try {
      // 1. Validar evento
      const validationResult = await this.validateUserEvent(event);
      if (!validationResult.valid) {
        console.warn(`⚠️ [UserHandlerV2] Evento inválido:`, validationResult.errors);
        return;
      }

      // 2. Processar evento baseado no tipo
      await this.processEventByType(event);

      // 3. Atualizar cache do usuário
      await this.updateUserCache(event.userId);

      // 4. Registrar evento
      this.recordUserEvent(event);

      // 5. Executar ações automáticas
      await this.executeAutomaticActions(event);

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'processUserEvent',
        userId: event.userId,
        groupId: event.groupId,
        metadata: { eventType: event.type }
      });
    } finally {
      this.performanceMonitor.recordExecutionTime('UserHandlerV2.processUserEvent', startTime);
    }
  }

  /**
   * ✅ Valida evento de usuário
   */
  private async validateUserEvent(event: UserEvent): Promise<any> {
    const rules = [
      {
        field: 'type',
        required: true,
        type: 'string' as const,
        enum: Object.values(UserEventType)
      },
      {
        field: 'userId',
        required: true,
        type: 'string' as const,
        pattern: /^\d+@s\.whatsapp\.net$/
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
  private async processEventByType(event: UserEvent): Promise<void> {
    switch (event.type) {
      case UserEventType.PROFILE_UPDATED:
        await this.handleProfileUpdated(event);
        break;
      case UserEventType.PREFERENCES_CHANGED:
        await this.handlePreferencesChanged(event);
        break;
      case UserEventType.ACTIVITY_RECORDED:
        await this.handleActivityRecorded(event);
        break;
      case UserEventType.LEVEL_CHANGED:
        await this.handleLevelChanged(event);
        break;
      case UserEventType.WARNED:
        await this.handleWarned(event);
        break;
      case UserEventType.MUTED:
        await this.handleMuted(event);
        break;
      case UserEventType.UNMUTED:
        await this.handleUnmuted(event);
        break;
      case UserEventType.BLOCKED:
        await this.handleBlocked(event);
        break;
      case UserEventType.UNBLOCKED:
        await this.handleUnblocked(event);
        break;
      case UserEventType.BLACKLISTED:
        await this.handleBlacklisted(event);
        break;
      case UserEventType.UNBLACKLISTED:
        await this.handleUnblacklisted(event);
        break;
      case UserEventType.MESSAGE_SENT:
        await this.handleMessageSent(event);
        break;
      case UserEventType.COMMAND_EXECUTED:
        await this.handleCommandExecuted(event);
        break;
      case UserEventType.GROUP_JOINED:
        await this.handleGroupJoined(event);
        break;
      case UserEventType.GROUP_LEFT:
        await this.handleGroupLeft(event);
        break;
      default:
        console.warn(`⚠️ [UserHandlerV2] Tipo de evento não tratado: ${event.type}`);
    }
  }

  /**
   * 👤 Perfil foi atualizado
   */
  private async handleProfileUpdated(event: UserEvent): Promise<void> {
    const { userId, data } = event;
    
    try {
      const profileData = data?.profile || {};
      // TODO: Implementar updateUserProfile no serviço

      // await this.userService.updateUserProfile(userId, profileData);
      
      console.log(`👤 [UserHandlerV2] Perfil do usuário ${userId} foi atualizado`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handleProfileUpdated',
        userId,
        metadata: { profile: data?.profile }
      });
    }
  }

  /**
   * ⚙️ Preferências foram alteradas
   */
  private async handlePreferencesChanged(event: UserEvent): Promise<void> {
    const { userId, data } = event;
    
    try {
      const preferences = data?.preferences || {};
      // TODO: Implementar updateUserPreferences no serviço

      // await this.userService.updateUserPreferences(userId, preferences);
      
      console.log(`⚙️ [UserHandlerV2] Preferências do usuário ${userId} foram alteradas`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handlePreferencesChanged',
        userId,
        metadata: { preferences: data?.preferences }
      });
    }
  }

  /**
   * 📊 Atividade foi registrada
   */
  private async handleActivityRecorded(event: UserEvent): Promise<void> {
    const { userId, data } = event;
    
    try {
      const activityData = data?.activity || {};
      // TODO: Implementar updateUserActivity no serviço

      // await this.userService.updateUserActivity(userId, activityData);
      
      // Atualizar cache de atividade
      const currentActivity = this.activityCache.get(userId) || this.getDefaultActivity();
      const updatedActivity = { ...currentActivity, ...activityData };
      this.activityCache.set(userId, updatedActivity);
      
      console.log(`📊 [UserHandlerV2] Atividade do usuário ${userId} foi registrada`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handleActivityRecorded',
        userId,
        metadata: { activity: data?.activity }
      });
    }
  }

  /**
   * ⬆️ Nível foi alterado
   */
  private async handleLevelChanged(event: UserEvent): Promise<void> {
    const { userId, data } = event;
    
    try {
      const newLevel = data?.level;
      const reason = data?.reason || 'Nível alterado';
      
      if (newLevel && Object.values(UserLevel).includes(newLevel)) {
        // TODO: Implementar updateUserLevel no serviço

        // await this.userService.updateUserLevel(userId, newLevel, reason);
        console.log(`⬆️ [UserHandlerV2] Nível do usuário ${userId} alterado para ${newLevel}`);
      }
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handleLevelChanged',
        userId,
        metadata: { level: data?.level, reason: data?.reason }
      });
    }
  }

  /**
   * ⚠️ Usuário foi advertido
   */
  private async handleWarned(event: UserEvent): Promise<void> {
    const { userId, data } = event;
    
    try {
      const reason = data?.reason || 'Sem motivo especificado';
      const adminId = data?.adminId;
      
      // TODO: Implementar warnUser no serviço

      
      // await this.userService.warnUser(userId, reason, adminId);
      
      console.log(`⚠️ [UserHandlerV2] Usuário ${userId} foi advertido: ${reason}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handleWarned',
        userId,
        metadata: { reason: data?.reason, adminId: data?.adminId }
      });
    }
  }

  /**
   * 🔇 Usuário foi mutado
   */
  private async handleMuted(event: UserEvent): Promise<void> {
    const { userId, data } = event;
    
    try {
      const duration = data?.duration || 30; // 30 minutos por padrão
      const reason = data?.reason || 'Sem motivo especificado';
      
      // TODO: Implementar muteUser no serviço

      
      // await this.userService.muteUser(userId, duration, reason);
      
      console.log(`🔇 [UserHandlerV2] Usuário ${userId} foi mutado por ${duration} minutos: ${reason}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handleMuted',
        userId,
        metadata: { duration: data?.duration, reason: data?.reason }
      });
    }
  }

  /**
   * 🔊 Usuário foi desmutado
   */
  private async handleUnmuted(event: UserEvent): Promise<void> {
    const { userId } = event;
    
    try {
      // TODO: Implementar unmuteUser no serviço

      // await this.userService.unmuteUser(userId);
      
      console.log(`🔊 [UserHandlerV2] Usuário ${userId} foi desmutado`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handleUnmuted',
        userId
      });
    }
  }

  /**
   * 🚫 Usuário foi bloqueado
   */
  private async handleBlocked(event: UserEvent): Promise<void> {
    const { userId, data } = event;
    
    try {
      const reason = data?.reason || 'Sem motivo especificado';
      // TODO: Implementar blockUser no serviço

      // await this.userService.blockUser(userId, reason);
      
      console.log(`🚫 [UserHandlerV2] Usuário ${userId} foi bloqueado: ${reason}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handleBlocked',
        userId,
        metadata: { reason: data?.reason }
      });
    }
  }

  /**
   * ✅ Usuário foi desbloqueado
   */
  private async handleUnblocked(event: UserEvent): Promise<void> {
    const { userId } = event;
    
    try {
      // TODO: Implementar unblockUser no serviço

      // await this.userService.unblockUser(userId);
      
      console.log(`✅ [UserHandlerV2] Usuário ${userId} foi desbloqueado`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handleUnblocked',
        userId
      });
    }
  }

  /**
   * 🚫 Usuário foi adicionado à blacklist
   */
  private async handleBlacklisted(event: UserEvent): Promise<void> {
    const { userId, data } = event;
    
    try {
      const reason = data?.reason || 'Sem motivo especificado';
      // TODO: Implementar addToBlacklist no serviço

      // await this.userService.addToBlacklist(userId, reason);
      
      console.log(`🚫 [UserHandlerV2] Usuário ${userId} foi adicionado à blacklist: ${reason}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handleBlacklisted',
        userId,
        metadata: { reason: data?.reason }
      });
    }
  }

  /**
   * ✅ Usuário foi removido da blacklist
   */
  private async handleUnblacklisted(event: UserEvent): Promise<void> {
    const { userId } = event;
    
    try {
      // TODO: Implementar removeFromBlacklist no serviço

      // await this.userService.removeFromBlacklist(userId);
      
      console.log(`✅ [UserHandlerV2] Usuário ${userId} foi removido da blacklist`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handleUnblacklisted',
        userId
      });
    }
  }

  /**
   * 💬 Mensagem foi enviada
   */
  private async handleMessageSent(event: UserEvent): Promise<void> {
    const { userId, groupId, data } = event;
    
    try {
      const messageData = {
        messageId: data?.messageId,
        content: data?.content,
        type: data?.type || 'text',
        timestamp: new Date()
      };

      // TODO: Implementar recordMessage no serviço


      // await this.userService.recordMessage(userId, messageData);
      
      // Atualizar atividade
      const activity = this.activityCache.get(userId) || this.getDefaultActivity();
      activity.totalMessages++;
      activity.lastMessageAt = new Date();
      this.activityCache.set(userId, activity);
      
      console.log(`💬 [UserHandlerV2] Mensagem do usuário ${userId} foi registrada`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handleMessageSent',
        userId,
        groupId,
        metadata: { messageId: data?.messageId, type: data?.type }
      });
    }
  }

  /**
   * ⚡ Comando foi executado
   */
  private async handleCommandExecuted(event: UserEvent): Promise<void> {
    const { userId, groupId, data } = event;
    
    try {
      const commandData = {
        commandName: data?.commandName,
        success: data?.success || false,
        executionTime: data?.executionTime || 0,
        timestamp: new Date()
      };

      // TODO: Implementar recordCommand no serviço


      // await this.userService.recordCommand(userId, commandData);
      
      // Atualizar atividade
      const activity = this.activityCache.get(userId) || this.getDefaultActivity();
      activity.totalCommands++;
      activity.lastCommandAt = new Date();
      
      // Atualizar comandos favoritos
      if (commandData.success && commandData.commandName) {
        const favoriteCommands = activity.favoriteCommands || [];
        const commandIndex = favoriteCommands.indexOf(commandData.commandName);
        if (commandIndex === -1) {
          favoriteCommands.push(commandData.commandName);
        }
        activity.favoriteCommands = favoriteCommands.slice(-10); // Manter apenas os 10 mais recentes
      }
      
      this.activityCache.set(userId, activity);
      
      console.log(`⚡ [UserHandlerV2] Comando ${data?.commandName} do usuário ${userId} foi registrado`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handleCommandExecuted',
        userId,
        groupId,
        metadata: { commandName: data?.commandName, success: data?.success }
      });
    }
  }

  /**
   * 👥 Usuário entrou em grupo
   */
  private async handleGroupJoined(event: UserEvent): Promise<void> {
    const { userId, groupId } = event;
    
    try {
      // TODO: Implementar addToGroup no serviço

      // await this.userService.addToGroup(userId, groupId!);
      
      // Atualizar atividade
      const activity = this.activityCache.get(userId) || this.getDefaultActivity();
      if (!activity.activeGroups.includes(groupId!)) {
        activity.activeGroups.push(groupId!);
      }
      activity.totalGroups = activity.activeGroups.length;
      this.activityCache.set(userId, activity);
      
      console.log(`👥 [UserHandlerV2] Usuário ${userId} entrou no grupo ${groupId}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handleGroupJoined',
        userId,
        groupId
      });
    }
  }

  /**
   * 👥 Usuário saiu de grupo
   */
  private async handleGroupLeft(event: UserEvent): Promise<void> {
    const { userId, groupId } = event;
    
    try {
      // TODO: Implementar removeFromGroup no serviço

      // await this.userService.removeFromGroup(userId, groupId!);
      
      // Atualizar atividade
      const activity = this.activityCache.get(userId) || this.getDefaultActivity();
      activity.activeGroups = activity.activeGroups.filter(id => id !== groupId);
      activity.totalGroups = activity.activeGroups.length;
      this.activityCache.set(userId, activity);
      
      console.log(`👥 [UserHandlerV2] Usuário ${userId} saiu do grupo ${groupId}`);
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'handleGroupLeft',
        userId,
        groupId
      });
    }
  }

  /**
   * 📝 Registra evento de usuário
   */
  private recordUserEvent(event: UserEvent): void {
    const events = this.eventHistory.get(event.userId) || [];
    events.push(event);
    
    // Manter apenas os últimos 100 eventos por usuário
    if (events.length > 100) {
      events.splice(0, events.length - 100);
    }
    
    this.eventHistory.set(event.userId, events);
  }

  /**
   * 🔄 Atualiza cache do usuário
   */
  private async updateUserCache(userId: string): Promise<void> {
    try {
      const user = await this.userService.getUserByJid(userId);
      if (user) {
        this.userCache.set(userId, user);
      }
    } catch (error) {
      console.warn(`⚠️ [UserHandlerV2] Erro ao atualizar cache do usuário ${userId}:`, error);
    }
  }

  /**
   * 🤖 Executa ações automáticas
   */
  private async executeAutomaticActions(event: UserEvent): Promise<void> {
    // TODO: Implementar ações automáticas baseadas no tipo de evento
    // Ex: Auto-promoção após X mensagens, auto-mute por spam, etc.
  }

  /**
   * 📊 Obtém atividade padrão
   */
  private getDefaultActivity(): UserActivity {
    return {
      totalMessages: 0,
      totalCommands: 0,
      totalGroups: 0,
      activeGroups: [],
      streakDays: 0,
      longestStreak: 0,
      averageResponseTime: 0,
      favoriteCommands: []
    };
  }

  /**
   * 📊 Obtém estatísticas do usuário
   */
  public async getUserStats(userId: string): Promise<any> {
    try {
      const user = await this.userService.getUserByJid(userId);
      const activity = this.activityCache.get(userId) || this.getDefaultActivity();
      const events = this.eventHistory.get(userId) || [];
      
      return {
        userId,
        profile: user?.profile,
        activity,
        totalEvents: events.length,
        lastActivity: user?.profile?.lastActivity,
        isOnline: user?.profile?.isOnline || false
      };
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'UserHandlerV2',
        function: 'getUserStats',
        userId
      });
      return null;
    }
  }

  /**
   * 📈 Obtém histórico de eventos
   */
  public getEventHistory(userId: string, limit: number = 50): UserEvent[] {
    const events = this.eventHistory.get(userId) || [];
    return events.slice(-limit);
  }

  /**
   * 🧹 Limpa cache de usuários
   */
  public clearUserCache(): void {
    this.userCache.clear();
  }

  /**
   * 🧹 Limpa cache de atividade
   */
  public clearActivityCache(): void {
    this.activityCache.clear();
  }

  /**
   * 🧹 Limpa histórico de eventos
   */
  public clearEventHistory(): void {
    this.eventHistory.clear();
  }
}
