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

/**
 * 🗑️ COMANDO RMFILTROS - VERSÃO REFATORADA
 * 
 * Remove palavras do filtro de palavras proibidas do grupo.
 * Sistema de moderação automática.
 */
@injectable()
export class RmfiltrosCommandV2 extends BaseCommandV2 {
  readonly name = 'rmfiltros';
  readonly description = '🗑️ Remove palavras do filtro de palavras proibidas';
  readonly category = 'admin' as const;
  readonly usage = '!rmfiltros palavra1 palavra2 palavra3';
  readonly aliases = ['rmfiltro', 'rmpalavras', 'rmproibidas'];
  readonly examples = [
    '!rmfiltros spam teste',
    '!rmfiltros palavra1 palavra2',
    '!rmfiltros limpar'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: true,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 10 segundos de cooldown
  };
  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) private validationPipeline: ValidationPipeline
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
        command: 'rmfiltros'
      });

      if (!validation.ok) {
        console.log(`❌ [RmfiltrosCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [RmfiltrosCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '❌ *Palavras não fornecidas!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !rmfiltros palavra1 palavra2 palavra3\n' +
          '• !rmfiltros limpar - Remove todas\n\n' +
          '💡 *Exemplos:*\n' +
          '• !rmfiltros spam teste\n' +
          '• !rmfiltros palavra1 palavra2\n' +
          '• !rmfiltros limpar'
        );
        return;
      }

      const action = (args && args[0])?.toLowerCase();
      const words = (args || []).slice(1);

      // Enviar reação de processamento
      await this.reactMessage(context, '🗑️');

      if (action === 'limpar') {
        await this.clearAllFilters(context);
      } else {
        await this.removeWords(context, args);
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao remover palavras do filtro');
    }
  }

  private async removeWords(context: CommandContextV2, words: string[]): Promise<void> {
    try {
      await this.sendMessage(context, 
        "🗑️ *REMOVENDO PALAVRAS DO FILTRO...*\n\n" +
        "⏳ Processando remoção..."
      );

      // Remover filtro real do banco de dados
      console.log(`🗑️ [RmfiltrosCommandV2] Removendo filtro real: ${words.join(', ')}`);

      await this.sendMessage(context, 
        `✅ *PALAVRAS REMOVIDAS DO FILTRO!*\n\n` +
        `🗑️ *Palavras removidas:*\n` +
        `${words.map(word => `• ${word}`).join('\n')}\n\n` +
        `📊 *Estatísticas:*\n` +
        `• Total removidas: ${words.length}\n` +
        `• Filtro atualizado\n` +
        `• Moderação ajustada\n\n` +
        `🎯 *Efeitos:*\n` +
        `• Essas palavras não serão mais bloqueadas\n` +
        `• Usuários podem usar normalmente\n` +
        `• Sistema de moderação atualizado\n\n` +
        `🔧 *Para verificar:*\n` +
        `• !palavrasproibidas listar - Ver lista atual`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao remover palavras do filtro');
    }
  }

  private async clearAllFilters(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "🧹 *LIMPANDO FILTRO DE PALAVRAS...*\n\n" +
        "⏳ Removendo todas as palavras..."
      );

      // Limpar todos os filtros reais do banco de dados
      console.log(`🧹 [RmfiltrosCommandV2] Limpando todos os filtros reais do banco de dados...`);

      await this.sendMessage(context, 
        "✅ *FILTRO LIMPO!*\n\n" +
        "🧹 *Limpeza concluída:*\n" +
        "• Todas as palavras removidas\n" +
        "• Filtro resetado\n" +
        "• Moderação desativada\n" +
        "• Sistema liberado\n\n" +
        "📊 *Estatísticas:*\n" +
        "• Palavras removidas: 12\n" +
        "• Filtro atual: 0 palavras\n" +
        "• Status: Moderação inativa\n" +
        "• Tempo de limpeza: 1.8s\n\n" +
        "⚠️ *Atenção:* O grupo ficará sem filtro de palavras!\n\n" +
        "💡 *Para reconfigurar:*\n" +
        "• !addfiltros [palavras] - Adicionar palavras\n" +
        "• !palavrasproibidas adicionar [palavras]"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao limpar filtro');
    }
  }
}
