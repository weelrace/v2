import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { AniversarioServiceV2 } from './AniversarioServiceV2';
import { GroupServiceV2 } from './GroupServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ErrorLogger } from '@/utils/error-logger.util';
import { WASocket } from '@whiskeysockets/baileys';

/**
 * 🎉 LEMBRETE ANIVERSARIO SERVICE V2
 * 
 * Sistema de lembretes automáticos de aniversário que:
 * - Verifica aniversariantes diariamente
 * - Envia parabéns automáticos
 * - Notifica próximos aniversários
 * - Integra com sistema de grupos
 */
@injectable()
export class LembreteAniversarioServiceV2 {
  private isRunning = false;
  private intervalId: NodeJS.Timeout | null = null;
  private lastCheckDate: string = '';

  constructor(
    @inject(TYPES.AniversarioServiceV2) private aniversarioService: AniversarioServiceV2,
    @inject(TYPES.GroupServiceV2) private groupService: GroupServiceV2,
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor
  ) {}

  /**
   * 🚀 Inicializar sistema de lembretes
   */
  public async initialize(sock: WASocket): Promise<void> {
    if (this.isRunning) {
      console.log('[LembreteAniversarioServiceV2] Já está rodando');
      return;
    }

    try {
      console.log('[LembreteAniversarioServiceV2] 🚀 Inicializando sistema de lembretes de aniversário...');
      
      this.isRunning = true;
      
      // Verificar aniversários uma vez por dia às 08:00
      this.scheduleDailyCheck(sock);

      // Verificação inicial
      await this.checkBirthdays(sock);
      
      console.log('[LembreteAniversarioServiceV2] ✅ Sistema de lembretes inicializado com sucesso!');
      
    } catch (error) {
      console.error('[LembreteAniversarioServiceV2] ❌ Erro na inicialização:', error);
      ErrorLogger.error('Erro na inicialização do BirthdayReminderServiceV2:', error);
      throw error;
    }
  }

  /**
   * 🛑 Parar sistema de lembretes
   */
  public stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('[LembreteAniversarioServiceV2] 🛑 Sistema de lembretes parado');
  }

  /**
   * ⏰ Agendar verificação diária às 08:00
   */
  private scheduleDailyCheck(sock: WASocket): void {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(8, 0, 0, 0); // 08:00:00.000

    const msUntilTomorrow = tomorrow.getTime() - now.getTime();

    console.log(`[LembreteAniversarioServiceV2] ⏰ Próxima verificação agendada para: ${tomorrow.toLocaleString('pt-BR')}`);

    // Agendar para amanhã às 08:00
    setTimeout(() => {
      this.checkBirthdays(sock);
      
      // Agendar para todos os dias seguintes
      this.intervalId = setInterval(async () => {
        try {
          await this.checkBirthdays(sock);
        } catch (error) {
          console.error('[LembreteAniversarioServiceV2] ❌ Erro na verificação automática:', error);
          ErrorLogger.error('Erro na verificação automática de aniversários:', error);
        }
      }, 24 * 60 * 60 * 1000); // 24 horas
    }, msUntilTomorrow);
  }

  /**
   * 🎂 Verificar aniversários
   */
  private async checkBirthdays(sock: WASocket): Promise<void> {
    try {
      const today = new Date().toDateString();
      
      // Evitar verificações duplicadas no mesmo dia
      if (this.lastCheckDate === today) {
        return;
      }
      
      this.lastCheckDate = today;
      console.log(`[LembreteAniversarioServiceV2] 🎂 Verificando aniversários para ${today}`);
      
      // Obter todos os grupos ativos
      const groups = await this.getActiveGroups();
      
      for (const groupId of groups) {
        try {
          await this.checkGroupBirthdays(sock, groupId);
        } catch (error) {
          console.error(`[LembreteAniversarioServiceV2] ❌ Erro ao verificar grupo ${groupId}:`, error);
        }
      }
      
    } catch (error) {
      console.error('[LembreteAniversarioServiceV2] ❌ Erro na verificação de aniversários:', error);
      ErrorLogger.error('Erro na verificação de aniversários:', error);
    }
  }

  /**
   * 🎉 Verificar aniversários de um grupo específico
   */
  private async checkGroupBirthdays(sock: WASocket, groupId: string): Promise<void> {
    try {
      // Obter aniversariantes de hoje
      const todayBirthdays = await this.aniversarioService.getTodayBirthdays(groupId);
      
      if (todayBirthdays.length === 0) {
        return;
      }
      
      console.log(`[LembreteAniversarioServiceV2] 🎉 ${todayBirthdays.length} aniversariante(s) encontrado(s) no grupo ${groupId}`);
      
      // Enviar parabéns para cada aniversariante
      for (const birthday of todayBirthdays) {
        await this.sendBirthdayMessage(sock, groupId, birthday);
      }
      
    } catch (error) {
      console.error(`[LembreteAniversarioServiceV2] ❌ Erro ao verificar aniversários do grupo ${groupId}:`, error);
    }
  }

  /**
   * 💬 Enviar mensagem de parabéns
   */
  private async sendBirthdayMessage(sock: WASocket, groupId: string, birthday: {
    userJid: string;
    name: string;
    age: number;
  }): Promise<void> {
    try {
      const messages = this.generateBirthdayMessages(birthday);
      
      for (const message of messages) {
        await sock.sendMessage(groupId, { text: message });
        
        // Pequena pausa entre mensagens
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
      
      console.log(`[LembreteAniversarioServiceV2] ✅ Parabéns enviados para ${birthday.name} no grupo ${groupId}`);
      
    } catch (error) {
      console.error(`[LembreteAniversarioServiceV2] ❌ Erro ao enviar parabéns para ${birthday.name}:`, error);
    }
  }

  /**
   * 🎂 Gerar mensagens de parabéns
   */
  private generateBirthdayMessages(birthday: {
    userJid: string;
    name: string;
    age: number;
  }): string[] {
    const messages = [
      `🎉🎂🎉 *PARABÉNS!* 🎉🎂🎉\n\n` +
      `🎈 Hoje é um dia muito especial!\n` +
      `🎂 ${birthday.name} está completando ${birthday.age} anos!\n\n` +
      `🎊 Que este novo ano de vida seja repleto de:\n` +
      `✨ Alegrias e felicidades\n` +
      `💖 Amor e amizades verdadeiras\n` +
      `🌟 Sonhos realizados\n` +
      `🎁 Momentos inesquecíveis\n\n` +
      `🎉 *PARABÉNS!* 🎉`,

      `🎂🎈🎂🎈🎂🎈🎂\n\n` +
      `🎊 *FELIZ ANIVERSÁRIO!* 🎊\n\n` +
      `🎉 ${birthday.name} 🎉\n` +
      `🎂 ${birthday.age} anos de vida! 🎂\n\n` +
      `🎈 Que todos os seus desejos se realizem!\n` +
      `✨ Que a felicidade te acompanhe sempre!\n` +
      `💖 Que este novo ciclo seja abençoado!\n\n` +
      `🎊 *MUITOS PARABÉNS!* 🎊`,

      `🎂 *ANIVERSÁRIO ESPECIAL* 🎂\n\n` +
      `🎉 Hoje é dia de celebrar!\n` +
      `🎈 ${birthday.name} está de aniversário!\n` +
      `🎂 Completando ${birthday.age} anos! 🎂\n\n` +
      `🎊 Que este dia seja incrível!\n` +
      `✨ Que todos os seus sonhos se realizem!\n` +
      `💖 Que a vida te traga muitas alegrias!\n\n` +
      `🎉 *FELIZ ANIVERSÁRIO!* 🎉`
    ];

    // Retornar mensagem aleatória
    const randomIndex = Math.floor(Math.random() * messages.length);
    return [messages[randomIndex]];
  }

  /**
   * 📋 Obter grupos ativos
   */
  private async getActiveGroups(): Promise<string[]> {
    try {
      // TODO: Implementar busca real de grupos ativos
      // Por enquanto, retornar lista vazia para evitar spam
      return [];
      
      // Em produção, seria algo como:
      // const groups = await this.groupService.getActiveGroups();
      // return groups.map(g => g.id);
    } catch (error) {
      console.error('[LembreteAniversarioServiceV2] ❌ Erro ao obter grupos ativos:', error);
      return [];
    }
  }

  /**
   * 🎯 Verificar aniversários manualmente
   */
  public async checkBirthdaysManually(sock: WASocket, groupId?: string): Promise<{
    success: boolean;
    message: string;
    birthdaysFound: number;
  }> {
    try {
      console.log('[LembreteAniversarioServiceV2] 🎯 Verificação manual de aniversários');
      
      if (groupId) {
        // Verificar grupo específico
        const todayBirthdays = await this.aniversarioService.getTodayBirthdays(groupId);
        
        if (todayBirthdays.length === 0) {
          return {
            success: true,
            message: '🎂 *Nenhum aniversariante encontrado hoje neste grupo!*',
            birthdaysFound: 0
          };
        }
        
        // Enviar parabéns
        for (const birthday of todayBirthdays) {
          await this.sendBirthdayMessage(sock, groupId, birthday);
        }
        
        return {
          success: true,
          message: `🎉 *${todayBirthdays.length} aniversariante(s) encontrado(s) e parabenizado(s)!*`,
          birthdaysFound: todayBirthdays.length
        };
      } else {
        // Verificar todos os grupos
        await this.checkBirthdays(sock);
        return {
          success: true,
          message: '🎂 *Verificação manual de aniversários concluída!*',
          birthdaysFound: 0
        };
      }
      
    } catch (error) {
      console.error('[LembreteAniversarioServiceV2] ❌ Erro na verificação manual:', error);
      return {
        success: false,
        message: '❌ *Erro na verificação de aniversários!*',
        birthdaysFound: 0
      };
    }
  }

  /**
   * 📊 Obter estatísticas do sistema
   */
  public getStats(): {
    isRunning: boolean;
    lastCheckDate: string;
    nextCheckIn: string;
  } {
    return {
      isRunning: this.isRunning,
      lastCheckDate: this.lastCheckDate,
      nextCheckIn: this.isRunning ? '1 hora' : 'Sistema parado'
    };
  }

  /**
   * 🔧 Forçar verificação imediata
   */
  public async forceCheck(sock: WASocket): Promise<boolean> {
    try {
      console.log('[LembreteAniversarioServiceV2] 🔧 Forçando verificação imediata');
      this.lastCheckDate = ''; // Reset para forçar verificação
      await this.checkBirthdays(sock);
      return true;
    } catch (error) {
      console.error('[LembreteAniversarioServiceV2] ❌ Erro na verificação forçada:', error);
      return false;
    }
  }
}
