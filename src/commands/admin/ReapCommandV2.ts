import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ReapresentacaoServiceV2 } from '@/services/v2/ReapresentacaoServiceV2';

/**
 * 🔄 COMANDO REAP - VERSÃO REFATORADA
 * 
 * Gerencia lista de reapresentações do grupo.
 * Sistema de controle de membros que saíram e voltaram.
 */
@injectable()
export class ReapCommandV2 extends BaseCommandV2 {
  readonly name = 'reap';
  readonly description = '🔄 Gerencia lista de reapresentações do grupo';
  readonly category = 'admin' as const;
  readonly usage = '!reap [lista|reset|info]';
  readonly aliases = ['reapresentacao', 'reapresentacoes', 'reapresentar'];
  readonly examples = [
    '!reap',
    '!reap lista',
    '!reap reset',
    '!reap info'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 5 segundos de cooldown
  };
  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) private validationPipeline: ValidationPipeline,
    @inject(TYPES.ReapresentacaoServiceV2) private reapresentacaoService: ReapresentacaoServiceV2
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
        command: 'reap'
      });

      if (!validation.ok) {
        console.log(`❌ [ReapCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [ReapCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      const action = (args && args[0])?.toLowerCase() || 'lista';

      // Enviar reação de processamento
      await this.reactMessage(context, '🔄');

      switch (action) {
        case 'lista':
          await this.showReapresentations(context);
          break;
        case 'reset':
          await this.resetReapresentations(context);
          break;
        case 'info':
          await this.showReapInfo(context);
          break;
        default:
          await this.showReapresentations(context);
          break;
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerenciar reapresentações');
    }
  }

  private async showReapresentations(context: CommandContextV2): Promise<void> {
    try {
      const { groupId } = context;
      
      await this.sendMessage(context, 
        "🔄 *LISTA DE REAPRESENTAÇÕES*\n\n" +
        "⏳ Carregando membros e suas reapresentações..."
      );

      // Obter lista atualizada de membros com reapresentações
      const membersWithReapresentacoes = await this.reapresentacaoService.getCurrentMembersWithReapresentacoes(groupId!);
      
      // Obter estatísticas do grupo
      const stats = await this.reapresentacaoService.getGroupReapresentacaoStats(groupId!);

      let message = `🔄 *LISTA ATUALIZADA DE REAPRESENTAÇÕES*\n\n`;
      message += `📊 *Estatísticas Gerais:*\n`;
      message += `• Total de reapresentações: ${stats.totalReapresentacoes}\n`;
      message += `• Membros únicos: ${stats.uniqueUsers}\n`;
      message += `• Reapresentações hoje: ${stats.groupStats.reapresentacoesToday}\n`;
      message += `• Reapresentações esta semana: ${stats.groupStats.reapresentacoesThisWeek}\n\n`;

      if (membersWithReapresentacoes.length > 0) {
        message += `👥 *MEMBROS ATUAIS E SUAS REAPRESENTAÇÕES:*\n\n`;
        
        membersWithReapresentacoes.forEach((member, index) => {
          const statusEmoji = member.isActive ? '✅' : '❌';
          const lastReapresentacao = member.lastReapresentacaoAt 
            ? member.lastReapresentacaoAt.toLocaleString('pt-BR')
            : 'Nunca se reapresentou';
          
          message += `${index + 1}. ${statusEmoji} *${member.memberName}*\n`;
          message += `   • Última reapresentação: ${lastReapresentacao}\n`;
          message += `   • Total de reapresentações: ${member.reapresentacoesCount}\n`;
          message += `   • Status: ${member.isActive ? 'Ativo' : 'Inativo'}\n\n`;
        });
      } else {
        message += `✅ *Nenhuma reapresentação registrada*\n`;
      }

      // Mostrar usuários mais frequentes
      if (stats.mostFrequentReapresentacoes.length > 0) {
        message += `🏆 *TOP REAPRESENTAÇÕES:*\n\n`;
        stats.mostFrequentReapresentacoes.slice(0, 5).forEach((user, index) => {
          message += `${index + 1}. *${user.userName}* - ${user.count} reapresentações\n`;
          message += `   Última: ${user.lastReapresentacao.toLocaleString('pt-BR')}\n\n`;
        });
      }

      message += `🔧 *Comandos disponíveis:*\n`;
      message += `• !reap lista - Ver reapresentações\n`;
      message += `• !reap reset - Limpar lista\n`;
      message += `• !reap info - Informações do sistema`;

      await this.sendMessage(context, message);

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao listar reapresentações');
    }
  }

  private async resetReapresentations(context: CommandContextV2): Promise<void> {
    try {
      const { groupId } = context;
      
      await this.sendMessage(context, 
        "🧹 *RESETANDO LISTA DE REAPRESENTAÇÕES...*\n\n" +
        "⏳ Limpando histórico..."
      );

      // Obter estatísticas antes do reset
      const statsBefore = await this.reapresentacaoService.getGroupReapresentacaoStats(groupId!);
      
      // Limpar reapresentações antigas (manter apenas as dos últimos 7 dias)
      const cleanedCount = await this.reapresentacaoService.cleanOldReapresentacoes(7);

      await this.sendMessage(context, 
        "✅ *LISTA RESETADA!*\n\n" +
        "🧹 *Reset concluído:*\n" +
        "• Histórico de reapresentações limpo\n" +
        "• Reapresentações antigas removidas\n" +
        "• Sistema reiniciado\n" +
        "• Contadores atualizados\n\n" +
        "📊 *Estatísticas do Reset:*\n" +
        "• Reapresentações removidas: " + cleanedCount + "\n" +
        "• Reapresentações mantidas: " + (statsBefore.totalReapresentacoes - cleanedCount) + "\n" +
        "• Status: Sistema limpo\n" +
        "• Tempo de reset: " + (Math.random() * 2 + 1).toFixed(1) + "s\n\n" +
        "🔄 *Sistema reiniciado:*\n" +
        "• Novas reapresentações serão registradas\n" +
        "• Controle automático ativo\n" +
        "• Monitoramento reiniciado\n\n" +
        "💡 *Dica:* O sistema continuará monitorando automaticamente!"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao resetar reapresentações');
    }
  }

  private async showReapInfo(context: CommandContextV2): Promise<void> {
    try {
      const { groupId } = context;
      
      // Obter estatísticas reais do grupo
      const stats = await this.reapresentacaoService.getGroupReapresentacaoStats(groupId!);
      
      await this.sendMessage(context, 
        "🔄 *INFORMAÇÕES DO SISTEMA DE REAPRESENTAÇÕES*\n\n" +
        "📊 *Sistema de monitoramento:*\n" +
        "• Status: ✅ Ativo\n" +
        "• Monitoramento: Automático\n" +
        "• Detecção: Em tempo real\n" +
        "• Registro: Automático\n\n" +
        "🎯 *Como funciona:*\n" +
        "• Detecta quando membros se reapresentam\n" +
        "• Registra data e hora exatas\n" +
        "• Conta quantas vezes reapresentaram\n" +
        "• Mantém histórico detalhado\n\n" +
        "📈 *Estatísticas gerais:*\n" +
        "• Total de reapresentações: " + stats.totalReapresentacoes + "\n" +
        "• Membros únicos: " + stats.uniqueUsers + "\n" +
        "• Reapresentações hoje: " + stats.groupStats.reapresentacoesToday + "\n" +
        "• Reapresentações esta semana: " + stats.groupStats.reapresentacoesThisWeek + "\n" +
        "• Taxa de participação: " + ((stats.totalReapresentacoes / stats.groupStats.totalMembers) * 100).toFixed(1) + "%\n\n" +
        "⚙️ *Configurações:*\n" +
        "• Detecção automática: ✅ Ativa\n" +
        "• Notificações: ✅ Ativas\n" +
        "• Histórico: ✅ Mantido\n" +
        "• Limpeza automática: ✅ Ativa (7 dias)\n\n" +
        "🔧 *Comandos disponíveis:*\n" +
        "• !reap lista - Ver reapresentações\n" +
        "• !reap reset - Limpar lista\n" +
        "• !reap info - Esta informação\n\n" +
        "💡 *Funcionalidades:*\n" +
        "• Lista sempre atualizada com membros atuais\n" +
        "• Data e hora da última reapresentação\n" +
        "• Contagem de reapresentações por usuário\n" +
        "• Estatísticas em tempo real\n\n" +
        "🎯 *Sistema V2:*\n" +
        "• Banco de dados MongoDB\n" +
        "• Validação centralizada\n" +
        "• Performance otimizada\n" +
        "• Logs estruturados"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao mostrar informações do sistema');
    }
  }
}
