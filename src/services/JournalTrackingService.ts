import { injectable, inject } from 'inversify';
import { OptimizedDataService } from './OptimizedDataService';
import { TYPES } from '@/config/container-v2';

/**
 * 📰 Serviço de Rastreamento para Jornal Amanda
 * 
 * Funcionalidades:
 * - Rastreia mensagens por período
 * - Gerencia histórico inteligente
 * - Prepara dados para análise jornalística
 */
@injectable()
export class JournalTrackingService {
  private readonly trackingData = new Map<string, {
    lastResumoTime: Date;
    messages: Array<{
      id: string;
      content: string;
      sender: string;
      senderName: string;
      timestamp: Date;
      type: string;
      isCommand: boolean;
    }>;
  }>();

  constructor(
    @inject(TYPES.OptimizedDataService) private OptimizedDataService: OptimizedDataService
  ) {}

  /**
   * 📝 Adiciona mensagem ao tracking
   */
  async addMessage(groupJid: string, messageData: {
    id: string;
    content: string;
    sender: string;
    senderName: string;
    timestamp: Date;
    type: string;
    isCommand: boolean;
  }): Promise<void> {
    try {
      if (!this.trackingData.has(groupJid)) {
        this.trackingData.set(groupJid, {
          lastResumoTime: new Date(),
          messages: []
        });
      }

      const groupData = this.trackingData.get(groupJid)!;
      
      // Adicionar mensagem ao histórico
      groupData.messages.push(messageData);

      // Manter apenas últimas 1000 mensagens para performance
      if (groupData.messages.length > 1000) {
        groupData.messages = groupData.messages.slice(-1000);
      }

      console.log(`📰 [JournalTracking] Mensagem adicionada ao tracking do grupo ${groupJid}`);
    } catch (error) {
      console.error('❌ [JournalTracking] Erro ao adicionar mensagem:', error);
    }
  }

  /**
   * 📊 Obtém mensagens do período desde o último resumo
   */
  async getMessagesSinceLastResumo(groupJid: string): Promise<Array<{
    id: string;
    content: string;
    sender: string;
    senderName: string;
    timestamp: Date;
    type: string;
    isCommand: boolean;
  }>> {
    try {
      if (!this.trackingData.has(groupJid)) {
        return [];
      }

      const groupData = this.trackingData.get(groupJid)!;
      const lastResumoTime = groupData.lastResumoTime;
      
      // Filtrar mensagens desde o último resumo
      const messagesSinceLastResumo = groupData.messages.filter(msg => 
        msg.timestamp > lastResumoTime
      );

      console.log(`📰 [JournalTracking] ${messagesSinceLastResumo.length} mensagens encontradas desde o último resumo`);
      return messagesSinceLastResumo;

    } catch (error) {
      console.error('❌ [JournalTracking] Erro ao obter mensagens:', error);
      return [];
    }
  }

  /**
   * 🕐 Obtém mensagens de um período específico
   */
  async getMessagesByPeriod(groupJid: string, startTime: Date, endTime: Date): Promise<Array<{
    id: string;
    content: string;
    sender: string;
    senderName: string;
    timestamp: Date;
    type: string;
    isCommand: boolean;
  }>> {
    try {
      if (!this.trackingData.has(groupJid)) {
        return [];
      }

      const groupData = this.trackingData.get(groupJid)!;
      
      // Filtrar mensagens do período específico
      const periodMessages = groupData.messages.filter(msg => 
        msg.timestamp >= startTime && msg.timestamp <= endTime
      );

      console.log(`📰 [JournalTracking] ${periodMessages.length} mensagens encontradas no período ${startTime.toISOString()} - ${endTime.toISOString()}`);
      return periodMessages;

    } catch (error) {
      console.error('❌ [JournalTracking] Erro ao obter mensagens do período:', error);
      return [];
    }
  }

  /**
   * 📰 Atualiza timestamp do último resumo
   */
  async updateLastResumoTime(groupJid: string): Promise<void> {
    try {
      if (!this.trackingData.has(groupJid)) {
        this.trackingData.set(groupJid, {
          lastResumoTime: new Date(),
          messages: []
        });
      }

      const groupData = this.trackingData.get(groupJid)!;
      groupData.lastResumoTime = new Date();

      console.log(`📰 [JournalTracking] Último resumo atualizado para ${groupJid}`);
    } catch (error) {
      console.error('❌ [JournalTracking] Erro ao atualizar último resumo:', error);
    }
  }

  /**
   * 🧹 Limpa mensagens antigas (mais de 24h)
   */
  async cleanupOldMessages(groupJid: string): Promise<void> {
    try {
      if (!this.trackingData.has(groupJid)) {
        return;
      }

      const groupData = this.trackingData.get(groupJid)!;
      const cutoffTime = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 horas atrás
      
      const initialCount = groupData.messages.length;
      groupData.messages = groupData.messages.filter(msg => msg.timestamp > cutoffTime);
      const removedCount = initialCount - groupData.messages.length;

      if (removedCount > 0) {
        console.log(`📰 [JournalTracking] ${removedCount} mensagens antigas removidas do grupo ${groupJid}`);
      }
    } catch (error) {
      console.error('❌ [JournalTracking] Erro ao limpar mensagens antigas:', error);
    }
  }

  /**
   * 📊 Obtém estatísticas do grupo
   */
  async getGroupStats(groupJid: string): Promise<{
    totalMessages: number;
    messagesSinceLastResumo: number;
    lastResumoTime: Date | null;
    activeUsers: string[];
    topUsers: Array<{ user: string; count: number }>;
  }> {
    try {
      if (!this.trackingData.has(groupJid)) {
        return {
          totalMessages: 0,
          messagesSinceLastResumo: 0,
          lastResumoTime: null,
          activeUsers: [],
          topUsers: []
        };
      }

      const groupData = this.trackingData.get(groupJid)!;
      const messagesSinceLastResumo = await this.getMessagesSinceLastResumo(groupJid);
      
      // Contar mensagens por usuário
      const userCounts = new Map<string, number>();
      groupData.messages.forEach(msg => {
        const count = userCounts.get(msg.sender) || 0;
        userCounts.set(msg.sender, count + 1);
      });

      // Top usuários
      const topUsers = Array.from(userCounts.entries())
        .map(([user, count]) => ({ user, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      return {
        totalMessages: groupData.messages.length,
        messagesSinceLastResumo: messagesSinceLastResumo.length,
        lastResumoTime: groupData.lastResumoTime,
        activeUsers: Array.from(userCounts.keys()),
        topUsers
      };

    } catch (error) {
      console.error('❌ [JournalTracking] Erro ao obter estatísticas:', error);
      return {
        totalMessages: 0,
        messagesSinceLastResumo: 0,
        lastResumoTime: null,
        activeUsers: [],
        topUsers: []
      };
    }
  }
}
