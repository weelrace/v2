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
 * 📊 COMANDO INATIVOS - VERSÃO REFATORADA
 * 
 * Mostra membros inativos do grupo com base no número de mensagens.
 * Sistema de análise de atividade dos membros.
 */
@injectable()
export class InativosCommandV2 extends BaseCommandV2 {
  // Propriedades obrigatórias da BaseCommandV2
  protected readonly name = 'inativos';
  protected readonly description = 'Lista membros inativos do grupo';
  protected readonly usage = '!inativos 7 | !inativos';
  protected readonly category = 'admin';
  protected readonly permissions = { 
    level: 'admin' as const, 
    requiresGroup: true, 
    requiresUserAdmin: true, 
    requiresBotAdmin: true, 
    cooldown: 0 
  };

  private validationPipeline!: ValidationPipeline;

  protected readonly aliases = ['inactive', 'inativos'];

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
        command: 'inativos'
      });

      if (!validation.ok) {
        console.log(`❌ [InativosCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [InativosCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Limite padrão de mensagens para considerar inativo
      let limite = 5;
      
      if ((args && args[0])) {
        const n = parseInt((args && args[0]));
        if (!isNaN(n) && n >= 0 && n <= 100) {
          limite = n;
        } else {
          await this.sendMessage(context, 
            '❌ *Uso incorreto!*\n\n' +
            'Forneça um número entre 0 e 100.\n\n' +
            '📝 *Exemplos:*\n' +
            '• !inativos 10\n' +
      '• !inativos 5\n' +
            '• !inativos 0');
          return;
        }
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '📊');

      // Gerar relatório de inativos com dados reais
      await this.generateRealInactiveReport(context, limite);

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao analisar membros inativos');
    }
  }

  private async generateRealInactiveReport(context: CommandContextV2, limite: number): Promise<void> {
    try {
      const { groupJid } = context;
      
      // Obter membros inativos reais (últimos 7 dias)
      const realInactiveMembers = await this.statsService.getRealInactiveMembers(groupJid || '', 7);
      
      // Se não há dados reais, informar que não há dados suficientes
      if (realInactiveMembers.length === 0) {
        console.log('[InativosCommandV2] Nenhum dado real encontrado');
        await this.sendMessage(context, 
          '📊 *RELATÓRIO DE MEMBROS INATIVOS*\n\n' +
          '❌ *Nenhum membro inativo encontrado*\n\n' +
          '💡 *Dica:* Todos os membros estão ativos ou não há dados suficientes para análise.'
        );
        return;
      }
      
      // Filtrar por limite de mensagens
      const filteredInactive = realInactiveMembers.filter(member => member.messages <= limite);

      let message = `📊 *RELATÓRIO DE MEMBROS INATIVOS*\n\n`;
      message += `🕒 *Período:* Últimos 7 dias\n`;
      message += `📅 *Data:* ${new Date().toLocaleString('pt-BR')}\n`;
      message += `📊 *Limite:* ${limite} mensagens\n\n`;

      message += `📈 *RESUMO:*\n`;
      message += `• Total de membros inativos: ${filteredInactive.length}\n`;
      message += `• Membros sem mensagens: ${filteredInactive.filter(m => m.messages === 0).length}\n`;
      message += `• Membros com poucas mensagens: ${filteredInactive.filter(m => m.messages > 0 && m.messages <= limite).length}\n\n`;

      const mentions: string[] = [];

      if (filteredInactive.length > 0) {
        message += `😴 *MEMBROS INATIVOS (${filteredInactive.length}):*\n\n`;
        
        filteredInactive.slice(0, 10).forEach((member: any, index: any) => {
          const emoji = member.messages === 0 ? '💤' : member.messages <= 2 ? '😴' : '😑';
          
          // Extrair JID para menção
          const userJid = member.id || member.userId;
          const userNumber = userJid.split('@')[0];
          
          // ✅ CORREÇÃO: Usar nome do usuário se disponível, senão número
          const userName = member.name || member.displayName || userNumber;
          
          // Adicionar @nome na mensagem e JID completo nas menções
          message += `${emoji} *@${userName}*\n`;
          message += `   📊 Mensagens: ${member.messages}\n`;
          message += `   📅 Última atividade: ${member.lastActivity.toLocaleDateString('pt-BR')}\n`;
          message += `   ⏰ Dias inativo: ${member.daysInactive}\n\n`;
          
          // Adicionar JID completo para menção
          mentions.push(userJid);
        });

        if (filteredInactive.length > 10) {
          message += `... e mais ${filteredInactive.length - 10} membros inativos\n\n`;
        }

        message += `💡 *Recomendações:*\n`;
        if (filteredInactive.length > 10) {
          message += `• Considere remover membros muito inativos\n`;
          message += `• Envie mensagens de engajamento\n`;
          message += `• Verifique se são bots ou contas inativas\n`;
        } else if (filteredInactive.length > 5) {
          message += `• Monitore a atividade regularmente\n`;
          message += `• Considere enviar lembretes\n`;
        } else {
          message += `• Nível de inatividade aceitável\n`;
          message += `• Continue monitorando\n`;
        }
      } else {
        message += `🎉 *NENHUM MEMBRO INATIVO!*\n\n`;
        message += `✅ *Resultado:*\n`;
        message += `• Todos os membros estão ativos\n`;
        message += `• Grupo com boa participação\n`;
        message += `• Engajamento saudável\n\n`;
        message += `💡 *Continue assim!*`;
      }

      message += `\n\n🔧 *Para ajustar o limite:*\n`;
      message += `• !inativos 10 - Limite de 10 mensagens\n`;
      message += `• !inativos 0 - Apenas membros sem mensagens`;

      // ✅ IMPLEMENTAÇÃO BASEADA NO SISTEMA DE BOAS-VINDAS
      // Usar a mesma lógica de marcação do WelcomeServiceV2
      
      // Enviar mensagem com menções usando a mesma lógica do sistema de boas-vindas
      await context.sock.sendMessage(context.groupJid || context.chatId || '', {
        text: message,
        mentions: mentions
      });

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar relatório de inativos');
    }
  }

}
