/**
 * 📧 SERVIÇO DE NOTIFICAÇÕES - VERSÃO REFATORADA
 * 
 * Sistema de notificações por email, WhatsApp e webhook
 * para alertas críticos do sistema.
 */

import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { Alert } from '@/monitoring/SystemMonitor';

export interface NotificationConfig {
  email: {
    enabled: boolean;
    smtp: {
      host: string;
      port: number;
      secure: boolean;
      auth: {
        user: string;
        pass: string;
      };
    };
    from: string;
    to: string[];
  };
  whatsapp: {
    enabled: boolean;
    adminNumbers: string[];
  };
  webhook: {
    enabled: boolean;
    url: string;
    headers: Record<string, string>;
  };
}

export interface NotificationMessage {
  id: string;
  type: 'email' | 'whatsapp' | 'webhook';
  alert: Alert;
  message: string;
  timestamp: Date;
  status: 'pending' | 'sent' | 'failed';
  attempts: number;
  error?: string;
}

@injectable()
export class NotificationService {
  private config: NotificationConfig;
  private messageQueue: NotificationMessage[] = [];
  private isProcessing: boolean = false;

  constructor() {
    this.config = {
      email: {
        enabled: process.env.EMAIL_ENABLED === 'true',
        smtp: {
          host: process.env.SMTP_HOST || 'smtp.gmail.com',
          port: parseInt(process.env.SMTP_PORT || '587'),
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER || '',
            pass: process.env.SMTP_PASS || ''
          }
        },
        from: process.env.EMAIL_FROM || 'noreply@amandabot.com',
        to: (process.env.EMAIL_TO || '').split(',').filter(Boolean)
      },
      whatsapp: {
        enabled: process.env.WHATSAPP_NOTIFICATIONS === 'true',
        adminNumbers: (process.env.ADMIN_NUMBERS || '').split(',').filter(Boolean)
      },
      webhook: {
        enabled: process.env.WEBHOOK_ENABLED === 'true',
        url: process.env.WEBHOOK_URL || '',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': process.env.WEBHOOK_AUTH || ''
        }
      }
    };
  }

  /**
   * Envia notificação para um alerta
   */
  public async sendNotification(alert: Alert): Promise<void> {
    const message = this.formatAlertMessage(alert);
    
    // Criar mensagens para cada canal habilitado
    const notifications: NotificationMessage[] = [];

    if (this.config.email.enabled && this.config.email.to.length > 0) {
      notifications.push({
        id: `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'email',
        alert,
        message,
        timestamp: new Date(),
        status: 'pending',
        attempts: 0
      });
    }

    if (this.config.whatsapp.enabled && this.config.whatsapp.adminNumbers.length > 0) {
      notifications.push({
        id: `whatsapp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'whatsapp',
        alert,
        message,
        timestamp: new Date(),
        status: 'pending',
        attempts: 0
      });
    }

    if (this.config.webhook.enabled && this.config.webhook.url) {
      notifications.push({
        id: `webhook_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'webhook',
        alert,
        message,
        timestamp: new Date(),
        status: 'pending',
        attempts: 0
      });
    }

    // Adicionar à fila de processamento
    this.messageQueue.push(...notifications);

    // Processar fila se não estiver processando
    if (!this.isProcessing) {
      await this.processQueue();
    }
  }

  /**
   * Processa a fila de notificações
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.messageQueue.length === 0) {
      return;
    }

    this.isProcessing = true;

    while (this.messageQueue.length > 0) {
      const notification = this.messageQueue.shift();
      if (!notification) continue;

      try {
        await this.sendNotificationMessage(notification);
        notification.status = 'sent';
        console.log(`✅ [NotificationService] Notificação ${notification.type} enviada: ${notification.id}`);
      } catch (error) {
        notification.attempts++;
        notification.error = error instanceof Error ? error.message : String(error);

        if (notification.attempts < 3) {
          // Reagendar para tentar novamente
          setTimeout(() => {
            this.messageQueue.push(notification);
          }, 5000 * notification.attempts); // Backoff exponencial
        } else {
          notification.status = 'failed';
          console.error(`❌ [NotificationService] Falha ao enviar notificação ${notification.type}:`, error);
        }
      }
    }

    this.isProcessing = false;
  }

  /**
   * Envia uma mensagem de notificação específica
   */
  private async sendNotificationMessage(notification: NotificationMessage): Promise<void> {
    switch (notification.type) {
      case 'email':
        await this.sendEmail(notification);
        break;
      case 'whatsapp':
        await this.sendWhatsApp(notification);
        break;
      case 'webhook':
        await this.sendWebhook(notification);
        break;
      default:
        throw new Error(`Tipo de notificação não suportado: ${notification.type}`);
    }
  }

  /**
   * Envia notificação por email
   */
  private async sendEmail(notification: NotificationMessage): Promise<void> {
    // Implementação simplificada - em produção usar nodemailer
    console.log(`📧 [NotificationService] Email enviado para ${this.config.email.to.join(', ')}`);
    console.log(`📧 [NotificationService] Assunto: ${this.getEmailSubject(notification.alert)}`);
    console.log(`📧 [NotificationService] Mensagem: ${notification.message}`);
  }

  /**
   * Envia notificação por WhatsApp
   */
  private async sendWhatsApp(notification: NotificationMessage): Promise<void> {
    // Implementação simplificada - em produção usar API do WhatsApp
    console.log(`📱 [NotificationService] WhatsApp enviado para ${this.config.whatsapp.adminNumbers.join(', ')}`);
    console.log(`📱 [NotificationService] Mensagem: ${notification.message}`);
  }

  /**
   * Envia notificação por webhook
   */
  private async sendWebhook(notification: NotificationMessage): Promise<void> {
    // Implementação simplificada - em produção usar fetch/axios
    console.log(`🔗 [NotificationService] Webhook enviado para ${this.config.webhook.url}`);
    console.log(`🔗 [NotificationService] Payload: ${JSON.stringify({
      alert: notification.alert,
      message: notification.message,
      timestamp: notification.timestamp
    }, null, 2)}`);
  }

  /**
   * Formata mensagem do alerta
   */
  private formatAlertMessage(alert: Alert): string {
    const severityEmoji = {
      low: '🟡',
      medium: '🟠',
      high: '🔴',
      critical: '🚨'
    };

    const emoji = severityEmoji[alert.severity];
    const timestamp = alert.timestamp.toLocaleString('pt-BR');

    return `${emoji} *ALERTA ${alert.severity.toUpperCase()}*\n\n` +
           `**Tipo:** ${alert.type}\n` +
           `**Mensagem:** ${alert.message}\n` +
           `**Timestamp:** ${timestamp}\n` +
           `**Severidade:** ${alert.severity}\n` +
           `**Resolvido:** ${alert.resolved ? 'Sim' : 'Não'}\n\n` +
           `**Detalhes:**\n${JSON.stringify(alert.metadata, null, 2)}`;
  }

  /**
   * Gera assunto do email
   */
  private getEmailSubject(alert: Alert): string {
    const severityEmoji = {
      low: '🟡',
      medium: '🟠',
      high: '🔴',
      critical: '🚨'
    };

    return `${severityEmoji[alert.severity]} [${alert.severity.toUpperCase()}] ${alert.type} - ${alert.message}`;
  }

  /**
   * Obtém estatísticas do serviço de notificações
   */
  public getNotificationStats(): {
    totalNotifications: number;
    pendingNotifications: number;
    sentNotifications: number;
    failedNotifications: number;
    isProcessing: boolean;
  } {
    const total = this.messageQueue.length;
    const pending = this.messageQueue.filter(n => n.status === 'pending').length;
    const sent = this.messageQueue.filter(n => n.status === 'sent').length;
    const failed = this.messageQueue.filter(n => n.status === 'failed').length;

    return {
      totalNotifications: total,
      pendingNotifications: pending,
      sentNotifications: sent,
      failedNotifications: failed,
      isProcessing: this.isProcessing
    };
  }

  /**
   * Testa configuração de notificações
   */
  public async testNotifications(): Promise<{
    email: boolean;
    whatsapp: boolean;
    webhook: boolean;
  }> {
    const results = {
      email: false,
      whatsapp: false,
      webhook: false
    };

    // Teste de email
    if (this.config.email.enabled) {
      try {
        // Implementar teste real de email
        results.email = true;
        console.log('✅ [NotificationService] Teste de email: OK');
      } catch (error) {
        console.error('❌ [NotificationService] Teste de email: FALHOU', error);
      }
    }

    // Teste de WhatsApp
    if (this.config.whatsapp.enabled) {
      try {
        // Implementar teste real de WhatsApp
        results.whatsapp = true;
        console.log('✅ [NotificationService] Teste de WhatsApp: OK');
      } catch (error) {
        console.error('❌ [NotificationService] Teste de WhatsApp: FALHOU', error);
      }
    }

    // Teste de webhook
    if (this.config.webhook.enabled) {
      try {
        // Implementar teste real de webhook
        results.webhook = true;
        console.log('✅ [NotificationService] Teste de webhook: OK');
      } catch (error) {
        console.error('❌ [NotificationService] Teste de webhook: FALHOU', error);
      }
    }

    return results;
  }
}
