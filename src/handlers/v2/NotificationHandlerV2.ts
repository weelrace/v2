import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ErrorHandlerV2 } from '@/core/v2/ErrorHandlerV2';
import { ValidationManagerV2 } from '@/core/v2/ValidationManagerV2';

/**
 * 🔔 NOTIFICATION HANDLER V2
 * 
 * Handler especializado para gerenciamento de notificações no sistema V2.
 * Controla envio, agendamento e entrega de notificações para usuários e grupos.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface NotificationContext {
  userId: string;
  groupId?: string;
  messageId: string;
  timestamp: Date;
  priority: NotificationPriority;
  category: NotificationCategory;
  metadata: Record<string, any>;
}

export interface NotificationData {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  content?: any;
  options: NotificationOptions;
  metadata: NotificationMetadata;
}

export interface NotificationOptions {
  priority: NotificationPriority;
  category: NotificationCategory;
  channels: NotificationChannel[];
  schedule?: Date;
  expiresAt?: Date;
  retryCount?: number;
  maxRetries?: number;
  silent?: boolean;
  persistent?: boolean;
  groupBy?: string;
  deduplicate?: boolean;
}

export interface NotificationMetadata {
  source: string;
  version: string;
  createdBy: string;
  tags: string[];
  context: Record<string, any>;
  tracking: NotificationTracking;
}

export interface NotificationTracking {
  sent: boolean;
  delivered: boolean;
  read: boolean;
  clicked: boolean;
  sentAt?: Date;
  deliveredAt?: Date;
  readAt?: Date;
  clickedAt?: Date;
  error?: string;
  retryAttempts: number;
}

export enum NotificationType {
  MESSAGE = 'message',
  ALERT = 'alert',
  WARNING = 'warning',
  INFO = 'info',
  SUCCESS = 'success',
  ERROR = 'error',
  SYSTEM = 'system',
  REMINDER = 'reminder',
  ANNOUNCEMENT = 'announcement',
  INVITATION = 'invitation'
}

export enum NotificationPriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  URGENT = 'urgent',
  CRITICAL = 'critical'
}

export enum NotificationCategory {
  GENERAL = 'general',
  ADMIN = 'admin',
  MODERATION = 'moderation',
  SYSTEM = 'system',
  USER = 'user',
  GROUP = 'group',
  COMMAND = 'command',
  ERROR = 'error',
  MAINTENANCE = 'maintenance'
}

export enum NotificationChannel {
  WHATSAPP = 'whatsapp',
  EMAIL = 'email',
  PUSH = 'push',
  SMS = 'sms',
  WEBHOOK = 'webhook',
  LOG = 'log'
}

export interface NotificationTemplate {
  id: string;
  name: string;
  type: NotificationType;
  category: NotificationCategory;
  template: NotificationTemplateContent;
  variables: string[];
  validation: any;
}

export interface NotificationTemplateContent {
  title: string;
  message: string;
  content?: any;
  options: Partial<NotificationOptions>;
}

export interface NotificationQueue {
  id: string;
  notifications: QueuedNotification[];
  priority: NotificationPriority;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: Date;
  processedAt?: Date;
  error?: string;
}

export interface QueuedNotification {
  id: string;
  context: NotificationContext;
  data: NotificationData;
  attempts: number;
  maxAttempts: number;
  nextRetry?: Date;
  status: 'pending' | 'processing' | 'sent' | 'failed';
  error?: string;
}

export interface NotificationPreferences {
  userId: string;
  channels: NotificationChannel[];
  categories: NotificationCategory[];
  quietHours: {
    enabled: boolean;
    start: string; // HH:MM
    end: string;   // HH:MM
    timezone: string;
  };
  frequency: {
    maxPerHour: number;
    maxPerDay: number;
    burstLimit: number;
  };
  filters: {
    keywords: string[];
    blockedUsers: string[];
    blockedGroups: string[];
  };
}

@injectable()
export class NotificationHandlerV2 {
  private readonly notificationQueue = new Map<string, NotificationQueue>();
  private readonly notificationTemplates = new Map<string, NotificationTemplate>();
  private readonly notificationHistory: NotificationData[] = [];
  private readonly userPreferences = new Map<string, NotificationPreferences>();

  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ErrorHandlerV2) private errorHandler: ErrorHandlerV2,
    @inject(TYPES.ValidationManagerV2) private validationManager: ValidationManagerV2
  ) {
    this.initializeDefaultTemplates();
  }

  /**
   * 🔔 Envia notificação
   */
  public async sendNotification(
    context: NotificationContext,
    data: NotificationData
  ): Promise<void> {
    const startTime = process.hrtime.bigint();

    try {
      // 1. Validar notificação
      const validationResult = await this.validateNotification(context, data);
      if (!validationResult.valid) {
        throw new Error(`Notificação inválida: ${validationResult.errors[0]?.message}`);
      }

      // 2. Verificar preferências do usuário
      const preferences = await this.getUserPreferences(context.userId);
      if (!this.shouldSendNotification(data, preferences)) {
        console.log(`🔔 [NotificationHandlerV2] Notificação bloqueada pelas preferências do usuário ${context.userId}`);
        return;
      }

      // 3. Processar notificação
      await this.processNotification(context, data);

      // 4. Registrar histórico
      this.notificationHistory.push(data);

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'NotificationHandlerV2',
        function: 'sendNotification',
        userId: context.userId,
        groupId: context.groupId,
        metadata: { notificationId: data.id, type: data.type }
      });

      throw error;
    } finally {
      this.performanceMonitor.recordExecutionTime('NotificationHandlerV2.sendNotification', startTime);
    }
  }

  /**
   * 📋 Envia notificação com template
   */
  public async sendNotificationWithTemplate(
    context: NotificationContext,
    templateId: string,
    variables: Record<string, any>
  ): Promise<void> {
    const startTime = process.hrtime.bigint();

    try {
      // 1. Obter template
      const template = this.notificationTemplates.get(templateId);
      if (!template) {
        throw new Error(`Template '${templateId}' não encontrado`);
      }

      // 2. Validar variáveis
      const validationResult = await this.validateTemplateVariables(template, variables);
      if (!validationResult.valid) {
        throw new Error(`Variáveis do template inválidas: ${validationResult.errors[0]?.message}`);
      }

      // 3. Renderizar template
      const renderedContent = this.renderTemplate(template, variables);

      // 4. Criar dados de notificação
      const notificationData: NotificationData = {
        id: this.generateNotificationId(),
        type: template.type,
        title: renderedContent.title,
        message: renderedContent.message,
        content: renderedContent.content,
        options: {
          priority: context.priority,
          category: context.category,
          channels: [NotificationChannel.WHATSAPP],
          ...renderedContent.options
        },
        metadata: {
          source: 'template',
          version: '2.0.0',
          createdBy: 'system',
          tags: [template.category],
          context: variables,
          tracking: {
            sent: false,
            delivered: false,
            read: false,
            clicked: false,
            retryAttempts: 0
          }
        }
      };

      // 5. Enviar notificação
      await this.sendNotification(context, notificationData);

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'NotificationHandlerV2',
        function: 'sendNotificationWithTemplate',
        userId: context.userId,
        groupId: context.groupId,
        metadata: { templateId, messageId: context.messageId }
      });

      throw error;
    } finally {
      this.performanceMonitor.recordExecutionTime('NotificationHandlerV2.sendNotificationWithTemplate', startTime);
    }
  }

  /**
   * 📤 Agenda notificação
   */
  public async scheduleNotification(
    context: NotificationContext,
    data: NotificationData,
    scheduleTime: Date
  ): Promise<string> {
    const queueId = this.generateQueueId();
    const notificationId = this.generateNotificationId();

    const queuedNotification: QueuedNotification = {
      id: notificationId,
      context,
      data,
      attempts: 0,
      maxAttempts: data.options.maxRetries || 3,
      status: 'pending'
    };

    // Criar ou obter fila
    let queue = this.notificationQueue.get(queueId);
    if (!queue) {
      queue = {
        id: queueId,
        notifications: [],
        priority: data.options.priority,
        status: 'pending',
        createdAt: new Date()
      };
      this.notificationQueue.set(queueId, queue);
    }

    queue.notifications.push(queuedNotification);

    // Agendar processamento
    const delay = scheduleTime.getTime() - Date.now();
    if (delay > 0) {
      setTimeout(() => {
        this.processQueue(queueId).catch(error => {
          console.error(`❌ [NotificationHandlerV2] Erro ao processar fila ${queueId}:`, error);
        });
      }, delay);
    } else {
      // Processar imediatamente
      this.processQueue(queueId).catch(error => {
        console.error(`❌ [NotificationHandlerV2] Erro ao processar fila ${queueId}:`, error);
      });
    }

    return notificationId;
  }

  /**
   * 📊 Obtém estatísticas do handler
   */
  public getHandlerStats(): any {
    const totalNotifications = this.notificationHistory.length;
    const sentNotifications = this.notificationHistory.filter(n => n.metadata.tracking.sent).length;
    const deliveredNotifications = this.notificationHistory.filter(n => n.metadata.tracking.delivered).length;
    const readNotifications = this.notificationHistory.filter(n => n.metadata.tracking.read).length;

    return {
      totalNotifications,
      sentNotifications,
      deliveredNotifications,
      readNotifications,
      deliveryRate: totalNotifications > 0 ? (deliveredNotifications / totalNotifications) * 100 : 0,
      readRate: deliveredNotifications > 0 ? (readNotifications / deliveredNotifications) * 100 : 0,
      activeQueues: this.notificationQueue.size,
      registeredTemplates: this.notificationTemplates.size,
      userPreferences: this.userPreferences.size
    };
  }

  /**
   * 📋 Registra template de notificação
   */
  public registerTemplate(template: NotificationTemplate): void {
    this.notificationTemplates.set(template.id, template);
    console.log(`📋 [NotificationHandlerV2] Template '${template.name}' registrado`);
  }

  /**
   * ⚙️ Atualiza preferências do usuário
   */
  public updateUserPreferences(userId: string, preferences: NotificationPreferences): void {
    this.userPreferences.set(userId, preferences);
    console.log(`⚙️ [NotificationHandlerV2] Preferências do usuário ${userId} atualizadas`);
  }

  /**
   * 🧹 Limpa histórico de notificações
   */
  public clearNotificationHistory(): void {
    this.notificationHistory.length = 0;
  }

  /**
   * ⚙️ Inicializa templates padrão
   */
  private initializeDefaultTemplates(): void {
    // Template para mensagem de boas-vindas
    this.registerTemplate({
      id: 'welcome',
      name: 'Boas-vindas',
      type: NotificationType.INFO,
      category: NotificationCategory.GENERAL,
      template: {
        title: '🎉 Bem-vindo(a)!',
        message: 'Olá {userName}! Bem-vindo(a) ao grupo {groupName}. Esperamos que você se divirta aqui!',
        options: {
          priority: NotificationPriority.NORMAL,
          channels: [NotificationChannel.WHATSAPP]
        }
      },
      variables: ['userName', 'groupName'],
      validation: {
        userName: { type: 'string', required: true },
        groupName: { type: 'string', required: true }
      }
    });

    // Template para alerta de moderação
    this.registerTemplate({
      id: 'moderation_alert',
      name: 'Alerta de Moderação',
      type: NotificationType.WARNING,
      category: NotificationCategory.MODERATION,
      template: {
        title: '⚠️ Alerta de Moderação',
        message: 'O usuário {userName} foi {action} por {reason}. Ação tomada por {adminName}.',
        options: {
          priority: NotificationPriority.HIGH,
          channels: [NotificationChannel.WHATSAPP]
        }
      },
      variables: ['userName', 'action', 'reason', 'adminName'],
      validation: {
        userName: { type: 'string', required: true },
        action: { type: 'string', required: true },
        reason: { type: 'string', required: true },
        adminName: { type: 'string', required: true }
      }
    });

    // Template para erro do sistema
    this.registerTemplate({
      id: 'system_error',
      name: 'Erro do Sistema',
      type: NotificationType.ERROR,
      category: NotificationCategory.SYSTEM,
      template: {
        title: '❌ Erro do Sistema',
        message: 'Ocorreu um erro: {errorMessage}. O sistema foi notificado e está trabalhando para resolver.',
        options: {
          priority: NotificationPriority.URGENT,
          channels: [NotificationChannel.WHATSAPP, NotificationChannel.LOG]
        }
      },
      variables: ['errorMessage'],
      validation: {
        errorMessage: { type: 'string', required: true }
      }
    });

    // Template para manutenção
    this.registerTemplate({
      id: 'maintenance',
      name: 'Manutenção',
      type: NotificationType.INFO,
      category: NotificationCategory.MAINTENANCE,
      template: {
        title: '🔧 Manutenção Programada',
        message: 'O sistema passará por manutenção em {startTime}. Duração estimada: {duration}.',
        options: {
          priority: NotificationPriority.HIGH,
          channels: [NotificationChannel.WHATSAPP]
        }
      },
      variables: ['startTime', 'duration'],
      validation: {
        startTime: { type: 'string', required: true },
        duration: { type: 'string', required: true }
      }
    });
  }

  /**
   * ✅ Valida notificação
   */
  private async validateNotification(context: NotificationContext, data: NotificationData): Promise<any> {
    const rules = [
      {
        field: 'userId',
        required: true,
        type: 'string' as const,
        pattern: /^\d+@s\.whatsapp\.net$/
      },
      {
        field: 'messageId',
        required: true,
        type: 'string' as const,
        minLength: 1
      },
      {
        field: 'priority',
        required: true,
        type: 'string' as const,
        enum: Object.values(NotificationPriority)
      },
      {
        field: 'category',
        required: true,
        type: 'string' as const,
        enum: Object.values(NotificationCategory)
      }
    ];

    return this.validationManager.validate(context, rules, {});
  }

  /**
   * ✅ Valida variáveis do template
   */
  private async validateTemplateVariables(template: NotificationTemplate, variables: Record<string, any>): Promise<any> {
    const rules = template.variables.map(variable => ({
      field: variable,
      required: true,
      type: 'string' as const
    }));

    return this.validationManager.validate(variables, rules, {});
  }

  /**
   * 🎨 Renderiza template
   */
  private renderTemplate(template: NotificationTemplate, variables: Record<string, any>): NotificationTemplateContent {
    const rendered = JSON.parse(JSON.stringify(template.template));

    // Substituir variáveis
    const replaceVariables = (obj: any): any => {
      if (typeof obj === 'string') {
        return obj.replace(/\{(\w+)\}/g, (match, key) => {
          return variables[key] || match;
        });
      } else if (Array.isArray(obj)) {
        return obj.map(replaceVariables);
      } else if (typeof obj === 'object' && obj !== null) {
        const result: any = {};
        for (const [key, value] of Object.entries(obj)) {
          result[key] = replaceVariables(value);
        }
        return result;
      }
      return obj;
    };

    return replaceVariables(rendered);
  }

  /**
   * 🔔 Processa notificação
   */
  private async processNotification(context: NotificationContext, data: NotificationData): Promise<void> {
    try {
      // Processar cada canal
      for (const channel of data.options.channels) {
        await this.sendToChannel(channel, context, data);
      }

      // Atualizar tracking
      data.metadata.tracking.sent = true;
      data.metadata.tracking.sentAt = new Date();

      console.log(`🔔 [NotificationHandlerV2] Notificação ${data.id} enviada para ${context.userId}`);

    } catch (error) {
      data.metadata.tracking.error = error instanceof Error ? error.message : 'Erro desconhecido';
      throw error;
    }
  }

  /**
   * 📤 Envia para canal específico
   */
  private async sendToChannel(
    channel: NotificationChannel,
    context: NotificationContext,
    data: NotificationData
  ): Promise<void> {
    switch (channel) {
      case NotificationChannel.WHATSAPP:
        await this.sendToWhatsApp(context, data);
        break;
      case NotificationChannel.EMAIL:
        await this.sendToEmail(context, data);
        break;
      case NotificationChannel.PUSH:
        await this.sendToPush(context, data);
        break;
      case NotificationChannel.SMS:
        await this.sendToSMS(context, data);
        break;
      case NotificationChannel.WEBHOOK:
        await this.sendToWebhook(context, data);
        break;
      case NotificationChannel.LOG:
        await this.sendToLog(context, data);
        break;
      default:
        console.warn(`⚠️ [NotificationHandlerV2] Canal não suportado: ${channel}`);
    }
  }

  /**
   * 📱 Envia para WhatsApp
   */
  private async sendToWhatsApp(context: NotificationContext, data: NotificationData): Promise<void> {
    // TODO: Implementar envio real para WhatsApp
    console.log(`📱 [NotificationHandlerV2] Enviando para WhatsApp: ${data.title} - ${data.message}`);
  }

  /**
   * 📧 Envia para Email
   */
  private async sendToEmail(context: NotificationContext, data: NotificationData): Promise<void> {
    // TODO: Implementar envio real para email
    console.log(`📧 [NotificationHandlerV2] Enviando para Email: ${data.title} - ${data.message}`);
  }

  /**
   * 📲 Envia Push Notification
   */
  private async sendToPush(context: NotificationContext, data: NotificationData): Promise<void> {
    // TODO: Implementar envio real de push notification
    console.log(`📲 [NotificationHandlerV2] Enviando Push: ${data.title} - ${data.message}`);
  }

  /**
   * 📱 Envia SMS
   */
  private async sendToSMS(context: NotificationContext, data: NotificationData): Promise<void> {
    // TODO: Implementar envio real de SMS
    console.log(`📱 [NotificationHandlerV2] Enviando SMS: ${data.title} - ${data.message}`);
  }

  /**
   * 🔗 Envia Webhook
   */
  private async sendToWebhook(context: NotificationContext, data: NotificationData): Promise<void> {
    // TODO: Implementar envio real de webhook
    console.log(`🔗 [NotificationHandlerV2] Enviando Webhook: ${data.title} - ${data.message}`);
  }

  /**
   * 📝 Envia para Log
   */
  private async sendToLog(context: NotificationContext, data: NotificationData): Promise<void> {
    console.log(`📝 [NotificationHandlerV2] Log: ${data.title} - ${data.message}`);
  }

  /**
   * 📤 Processa fila de notificações
   */
  private async processQueue(queueId: string): Promise<void> {
    const queue = this.notificationQueue.get(queueId);
    if (!queue) return;

    queue.status = 'processing';

    try {
      for (const notification of queue.notifications) {
        if (notification.status === 'pending') {
          await this.processQueuedNotification(notification);
        }
      }

      queue.status = 'completed';
      queue.processedAt = new Date();

    } catch (error) {
      queue.status = 'failed';
      queue.error = error instanceof Error ? error.message : 'Erro desconhecido';
    }
  }

  /**
   * 📤 Processa notificação da fila
   */
  private async processQueuedNotification(notification: QueuedNotification): Promise<void> {
    try {
      notification.status = 'processing';
      notification.attempts++;

      // Processar notificação
      await this.processNotification(notification.context, notification.data);

      notification.status = 'sent';

    } catch (error) {
      notification.error = error instanceof Error ? error.message : 'Erro desconhecido';

      if (notification.attempts < notification.maxAttempts) {
        notification.status = 'pending';
        notification.nextRetry = new Date(Date.now() + 5000); // 5 segundos
      } else {
        notification.status = 'failed';
      }
    }
  }

  /**
   * 👤 Obtém preferências do usuário
   */
  private async getUserPreferences(userId: string): Promise<NotificationPreferences> {
    return this.userPreferences.get(userId) || this.getDefaultPreferences(userId);
  }

  /**
   * ⚙️ Obtém preferências padrão
   */
  private getDefaultPreferences(userId: string): NotificationPreferences {
    return {
      userId,
      channels: [NotificationChannel.WHATSAPP],
      categories: Object.values(NotificationCategory),
      quietHours: {
        enabled: false,
        start: '22:00',
        end: '08:00',
        timezone: 'America/Sao_Paulo'
      },
      frequency: {
        maxPerHour: 10,
        maxPerDay: 50,
        burstLimit: 5
      },
      filters: {
        keywords: [],
        blockedUsers: [],
        blockedGroups: []
      }
    };
  }

  /**
   * ✅ Verifica se deve enviar notificação
   */
  private shouldSendNotification(data: NotificationData, preferences: NotificationPreferences): boolean {
    // Verificar categoria
    if (!preferences.categories.includes(data.options.category)) {
      return false;
    }

    // Verificar canal
    const hasValidChannel = data.options.channels.some(channel => 
      preferences.channels.includes(channel)
    );
    if (!hasValidChannel) {
      return false;
    }

    // Verificar horário silencioso
    if (preferences.quietHours.enabled) {
      const now = new Date();
      const currentTime = now.toLocaleTimeString('pt-BR', { 
        timeZone: preferences.quietHours.timezone,
        hour12: false 
      });
      
      if (this.isInQuietHours(currentTime, preferences.quietHours)) {
        return false;
      }
    }

    return true;
  }

  /**
   * 🕐 Verifica se está em horário silencioso
   */
  private isInQuietHours(currentTime: string, quietHours: any): boolean {
    const [currentHour, currentMinute] = currentTime.split(':').map(Number);
    const [startHour, startMinute] = quietHours.start.split(':').map(Number);
    const [endHour, endMinute] = quietHours.end.split(':').map(Number);

    const currentMinutes = currentHour * 60 + currentMinute;
    const startMinutes = startHour * 60 + startMinute;
    const endMinutes = endHour * 60 + endMinute;

    if (startMinutes <= endMinutes) {
      return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
    } else {
      // Horário cruza meia-noite
      return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
    }
  }

  /**
   * 🆔 Gera ID da fila
   */
  private generateQueueId(): string {
    return `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 🆔 Gera ID da notificação
   */
  private generateNotificationId(): string {
    return `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 🔔 Verifica notificações pendentes
   */
  public async checkNotifications(context: any): Promise<void> {
    try {
      // TODO: Implementar verificação de notificações pendentes
      // - Verificar lembretes
      // - Verificar aniversários
      // - Verificar eventos agendados
      console.log('🔔 [NotificationHandlerV2] Verificando notificações...');
    } catch (error) {
      console.error('❌ [NotificationHandlerV2] Erro ao verificar notificações:', error);
    }
  }
}
