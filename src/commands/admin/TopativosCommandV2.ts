import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { UserServiceV2 } from '@/services/v2/UserServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';

/**
 * 🏆 COMANDO TOP ATIVOS - VERSÃO REFATORADA
 * 
 * Mostra os membros mais ativos do grupo nos últimos X dias.
 * Sistema de ranking e análise de atividade dos membros.
 */
@injectable()
export class TopativosCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'topativos';
  protected readonly description = 'Lista membros mais ativos';
  protected readonly usage = '!topativos 7 | !topativos | !ativos';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };

  private validationPipeline!: ValidationPipeline;

  protected readonly aliases = ['top', 'topativos', 'ativos'];

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'topativos'
      });

      if (!validation.ok) {
        console.log(`❌ [TopativosCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [TopativosCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Dias padrão para análise
      let dias = 7;
      const maxDays = 30;
      
      if ((args && args[0])) {
        const n = parseInt((args && args[0]));
        if (!isNaN(n) && n > 0 && n <= maxDays) {
          dias = n;
        } else {
          await this.sendMessage(context, 
            `❌ *Uso incorreto!*\n\n` +
            `Forneça um número de dias entre 1 e ${maxDays}.\n\n` +
            '📝 *Exemplos:*\n' +
            '• !topativos 7\n' +
      '• !topativos 14\n' +
            '• !topativos 30');
          return;
        }
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🏆');

      // Gerar ranking de ativos com dados reais
      await this.generateRealTopAtivosReport(context, dias);

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar ranking de ativos');
    }
  }

  private async generateRealTopAtivosReport(context: CommandContextV2, dias: number): Promise<void> {
    try {
      const { groupJid } = context;
      
      // Obter ranking real dos membros mais ativos no período específico
      const realTopAtivos = await this.statsService.getRealTopActiveMembersInPeriod(groupJid || '', dias, 10);
      
      // Se não há dados reais, informar que não há dados suficientes
      if (realTopAtivos.length === 0) {
        console.log('[TopativosCommandV2] Nenhum dado real encontrado');
        await this.sendMessage(context, 
          '🏆 *RANKING DOS MEMBROS MAIS ATIVOS*\n\n' +
          '❌ *Nenhum dado de atividade encontrado*\n\n' +
          '💡 *Dica:* Aguarde mais atividade no grupo para gerar o ranking.'
        );
        return;
      }

      let message = `🏆 *RANKING DOS MEMBROS MAIS ATIVOS*\n\n`;
      message += `🕒 *Período:* Últimos ${dias} dias\n`;
      message += `📅 *Data:* ${new Date().toLocaleString('pt-BR')}\n\n`;

      // Calcular estatísticas
      const totalMessages = realTopAtivos.reduce((sum: any, member: any) => sum + member.messages, 0);
      const totalCommands = realTopAtivos.reduce((sum: any, member: any) => sum + member.commands, 0);
      const averageMessages = totalMessages / realTopAtivos.length;

      message += `📊 *RESUMO:*\n`;
      message += `• Total de membros analisados: ${realTopAtivos.length}\n`;
      message += `• Total de mensagens: ${totalMessages}\n`;
      message += `• Total de comandos: ${totalCommands}\n`;
      message += `• Média por membro: ${averageMessages.toFixed(1)}\n\n`;

      message += `🥇 *TOP ${realTopAtivos.length} MAIS ATIVOS:*\n\n`;
      
      const mentions: string[] = [];
      
      realTopAtivos.forEach((member: any, index: any) => {
        const position = member.position;
        const medal = position === 1 ? '🥇' : position === 2 ? '🥈' : position === 3 ? '🥉' : `${position}º`;
        const emoji = position === 1 ? '👑' : position <= 3 ? '⭐' : '🔥';
        const level = member.activityScore > 100 ? 'LEGENDÁRIO' : member.activityScore > 50 ? 'ÉPICO' : member.activityScore > 20 ? 'RARO' : 'COMUM';
        
        // Extrair JID para menção
        const userJid = member.id || member.userId;
        const userNumber = userJid.split('@')[0];
        
        // ✅ CORREÇÃO: Usar nome do usuário se disponível, senão número
        const userName = member.name || member.displayName || userNumber;
        
        // Adicionar @nome na mensagem e JID completo nas menções
        message += `${medal} ${emoji} *@${userName}*\n`;
        message += `   📊 Mensagens: ${member.messages}\n`;
        message += `   ⚙️ Comandos: ${member.commands}\n`;
        message += `   📈 Nível: ${level}\n`;
        message += `   📅 Última atividade: ${member.lastActivity ? new Date(member.lastActivity).toLocaleDateString('pt-BR') : 'N/A'}\n\n`;
        
        // Adicionar JID completo para menção
        mentions.push(userJid);
      });

      message += `📈 *ANÁLISE DE ATIVIDADE:*\n`;
      if (realTopAtivos[0].activityScore > 100) {
        message += `• Grupo muito ativo e engajado\n`;
        message += `• Excelente participação dos membros\n`;
        message += `• Continue incentivando a interação\n`;
      } else if (realTopAtivos[0].activityScore > 50) {
        message += `• Grupo com boa atividade\n`;
        message += `• Membros participativos\n`;
        message += `• Mantenha o engajamento\n`;
      } else if (realTopAtivos[0].activityScore > 20) {
        message += `• Atividade moderada do grupo\n`;
        message += `• Alguns membros muito ativos\n`;
        message += `• Incentive mais participação\n`;
      } else {
        message += `• Grupo com baixa atividade\n`;
        message += `• Poucos membros ativos\n`;
        message += `• Revise estratégias de engajamento\n`;
      }

      message += `\n💡 *ESTATÍSTICAS ADICIONAIS:*\n`;
      message += `• Usuário mais ativo: Usuário 1 (${realTopAtivos[0].activityScore} pontos)\n`;
      message += `• Média diária: ${(realTopAtivos[0].messages / 30).toFixed(1)} msgs/dia\n`;
      message += `• Taxa de participação: ${((realTopAtivos.length / 25) * 100).toFixed(1)}%\n`;

      message += `\n🔧 *Para ajustar o período:*\n`;
      message += `• !topativos 7 - Últimos 7 dias\n`;
      message += `• !topativos 14 - Últimos 14 dias\n`;
      message += `• !topativos 30 - Últimos 30 dias`;

      // ✅ IMPLEMENTAÇÃO BASEADA NO SISTEMA DE BOAS-VINDAS
      // Usar a mesma lógica de marcação do WelcomeServiceV2
      
      // Enviar mensagem com menções usando a mesma lógica do sistema de boas-vindas
      await context.sock.sendMessage(context.groupJid || context.chatId || '', {
        text: message,
        mentions: mentions
      });

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar relatório de top ativos');
    }
  }
}