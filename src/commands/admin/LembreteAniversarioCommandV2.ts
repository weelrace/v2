import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { LembreteAniversarioServiceV2 } from '@/services/v2/LembreteAniversarioServiceV2';
import { AniversarioServiceV2 } from '@/services/v2/AniversarioServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

@injectable()
export class LembreteAniversarioCommandV2 extends BaseCommandV2 {
  readonly name = 'lembreteaniversario';
  readonly description = '🎉 Gerencia sistema de lembretes de aniversário';
  readonly category = 'admin' as const;
  readonly usage = '!lembreteaniversario [status|check|force|stats]';
  readonly aliases = ['niverreminder', 'aniversarioreminder', 'lembreteaniversario'];
  readonly examples = ['!lembreteaniversario status', '!lembreteaniversario check', '!lembreteaniversario force'];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0
  };

  private validationPipeline!: ValidationPipeline;


  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.LembreteAniversarioServiceV2) private lembreteAniversarioService: LembreteAniversarioServiceV2,
    @inject(TYPES.AniversarioServiceV2) private aniversarioService: AniversarioServiceV2
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'lembreteaniversario'
      });

      if (!validation.ok) {
        console.log(`❌ [LembreteAniversarioCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [LembreteAniversarioCommandV2] Validação centralizada aprovada');
      
      
      const { isGroup, args, groupId } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      // Reação de processamento
      await this.reactMessage(context, '🎉');

      const action = args && args[0] ? args[0].toLowerCase() : 'status';

      switch (action) {
        case 'status':
          await this.showStatus(context);
          break;
          
        case 'check':
          await this.checkBirthdays(context);
          break;
          
        case 'force':
          await this.forceCheck(context);
          break;
          
        case 'stats':
          await this.showStats(context);
          break;
          
        case 'help':
        case 'ajuda':
          await this.showHelp(context);
          break;
          
        default:
          await this.showHelp(context);
          break;
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerenciar lembretes de aniversário');
    }
  }

  /**
   * 📊 Mostrar status do sistema
   */
  private async showStatus(context: CommandContextV2): Promise<void> {
    try {
      const stats = this.lembreteAniversarioService.getStats();
      
      let statusMessage = '🎉 *SISTEMA DE LEMBRETES DE ANIVERSÁRIO* 🎉\n\n';
      
      statusMessage += `🔄 *Status:* ${stats.isRunning ? '✅ Ativo' : '❌ Inativo'}\n`;
      statusMessage += `📅 *Última verificação:* ${stats.lastCheckDate || 'Nunca'}\n`;
      statusMessage += `⏰ *Próxima verificação:* ${stats.nextCheckIn}\n\n`;
      
      // Obter estatísticas do grupo
      const groupStats = await this.aniversarioService.getBirthdayStats(context.groupId!);
      
      statusMessage += `📊 *ESTATÍSTICAS DO GRUPO:*\n`;
      statusMessage += `👥 *Total de usuários:* ${groupStats.totalUsers}\n`;
      statusMessage += `🎂 *Com aniversário configurado:* ${groupStats.usersWithBirthday}\n`;
      statusMessage += `🎉 *Aniversariantes hoje:* ${groupStats.todayBirthdays}\n`;
      statusMessage += `📅 *Aniversários este mês:* ${groupStats.thisMonthBirthdays}\n\n`;
      
      statusMessage += `💡 *Comandos disponíveis:*\n`;
      statusMessage += `• !lembreteaniversario check - Verificar aniversários\n`;
      statusMessage += `• !lembreteaniversario force - Forçar verificação\n`;
      statusMessage += `• !lembreteaniversario stats - Estatísticas detalhadas\n`;
      statusMessage += `• !niver - Ver aniversariantes do grupo`;

      await this.sendMessage(context, statusMessage);
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.sendMessage(context, '❌ *Erro ao obter status do sistema!*');
      await this.reactMessage(context, '❌');
    }
  }

  /**
   * 🔍 Verificar aniversários manualmente
   */
  private async checkBirthdays(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, '🔍 *Verificando aniversários...*');
      
      // Simular verificação (em produção, usar o socket real)
      const result = await this.lembreteAniversarioService.checkBirthdaysManually(null as any, context.groupId!);
      
      await this.sendMessage(context, result.message);
      
      if (result.success) {
        await this.reactMessage(context, '✅');
      } else {
        await this.reactMessage(context, '❌');
      }

    } catch (error) {
      await this.sendMessage(context, '❌ *Erro ao verificar aniversários!*');
      await this.reactMessage(context, '❌');
    }
  }

  /**
   * 🔧 Forçar verificação imediata
   */
  private async forceCheck(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, '🔧 *Forçando verificação imediata...*');
      
      // Simular verificação forçada
      const success = await this.lembreteAniversarioService.forceCheck(null as any);
      
      if (success) {
        await this.sendMessage(context, '✅ *Verificação forçada concluída com sucesso!*');
        await this.reactMessage(context, '✅');
      } else {
        await this.sendMessage(context, '❌ *Erro na verificação forçada!*');
        await this.reactMessage(context, '❌');
      }

    } catch (error) {
      await this.sendMessage(context, '❌ *Erro ao forçar verificação!*');
      await this.reactMessage(context, '❌');
    }
  }

  /**
   * 📊 Mostrar estatísticas detalhadas
   */
  private async showStats(context: CommandContextV2): Promise<void> {
    try {
      const groupStats = await this.aniversarioService.getBirthdayStats(context.groupId!);
      const reminderStats = this.lembreteAniversarioService.getStats();
      
      let statsMessage = '📊 *ESTATÍSTICAS DETALHADAS* 📊\n\n';
      
      statsMessage += `🎉 *SISTEMA DE LEMBRETES:*\n`;
      statsMessage += `🔄 Status: ${reminderStats.isRunning ? '✅ Ativo' : '❌ Inativo'}\n`;
      statsMessage += `📅 Última verificação: ${reminderStats.lastCheckDate || 'Nunca'}\n`;
      statsMessage += `⏰ Próxima verificação: ${reminderStats.nextCheckIn}\n\n`;
      
      statsMessage += `👥 *ESTATÍSTICAS DO GRUPO:*\n`;
      statsMessage += `📊 Total de usuários: ${groupStats.totalUsers}\n`;
      statsMessage += `🎂 Com aniversário: ${groupStats.usersWithBirthday}\n`;
      statsMessage += `🎉 Aniversariantes hoje: ${groupStats.todayBirthdays}\n`;
      statsMessage += `📅 Este mês: ${groupStats.thisMonthBirthdays}\n\n`;
      
      // Calcular percentual
      const percentage = groupStats.totalUsers > 0 
        ? Math.round((groupStats.usersWithBirthday / groupStats.totalUsers) * 100)
        : 0;
      
      statsMessage += `📈 *ANÁLISE:*\n`;
      statsMessage += `🎯 Taxa de configuração: ${percentage}%\n`;
      
      if (percentage >= 80) {
        statsMessage += `🌟 Excelente! Quase todos têm aniversário configurado!\n`;
      } else if (percentage >= 50) {
        statsMessage += `👍 Bom! Mais da metade tem aniversário configurado!\n`;
      } else if (percentage >= 25) {
        statsMessage += `📝 Regular. Alguns usuários ainda precisam configurar!\n`;
      } else {
        statsMessage += `⚠️ Baixo. Muitos usuários precisam configurar aniversário!\n`;
      }
      
      statsMessage += `\n💡 *Dica:* Use !niver para ver aniversariantes do grupo!`;

      await this.sendMessage(context, statsMessage);
      await this.reactMessage(context, '📊');

    } catch (error) {
      await this.sendMessage(context, '❌ *Erro ao obter estatísticas!*');
      await this.reactMessage(context, '❌');
    }
  }

  /**
   * 💡 Mostrar ajuda
   */
  private async showHelp(context: CommandContextV2): Promise<void> {
    const helpMessage = 
      '🎉 *SISTEMA DE LEMBRETES DE ANIVERSÁRIO* 🎉\n\n' +
      '📝 *Comandos disponíveis:*\n\n' +
      '🔍 *!lembreteaniversario status* - Status do sistema\n' +
      '🎂 *!lembreteaniversario check* - Verificar aniversários\n' +
      '🔧 *!lembreteaniversario force* - Forçar verificação\n' +
      '📊 *!lembreteaniversario stats* - Estatísticas detalhadas\n' +
      '💡 *!lembreteaniversario help* - Esta ajuda\n\n' +
      '🎂 *COMANDOS DE USUÁRIO:*\n' +
      '• !niver DD/MM - Configurar aniversário\n' +
      '• !niver - Ver aniversariantes do grupo\n' +
      '• !niver.excluir - Remover aniversário\n\n' +
      '🎉 *FUNCIONALIDADES:*\n' +
      '• ✅ Verificação automática de aniversários\n' +
      '• ✅ Parabéns automáticos\n' +
      '• ✅ Listagem de aniversariantes\n' +
      '• ✅ Estatísticas detalhadas\n\n' +
      '⚠️ *Permissão necessária:* Admin do grupo';

    await this.sendMessage(context, helpMessage);
    await this.reactMessage(context, '💡');
  }
}
