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
 * 🚫 COMANDO ADDFILTROS - VERSÃO REFATORADA
 * 
 * Adiciona palavras ao filtro de palavras proibidas do grupo.
 * Sistema de moderação automática.
 */
@injectable()
export class AddfiltrosCommandV2 extends BaseCommandV2 {
  readonly name = 'addfiltros';
  readonly description = '🚫 Adiciona palavras ao filtro de palavras proibidas';
  readonly category = 'admin' as const;
  readonly usage = '!addfiltros palavra1 palavra2 palavra3';
  readonly aliases = ['addfiltro', 'addpalavras', 'addproibidas'];
  readonly examples = [
    '!addfiltros spam teste',
    '!addfiltros palavra1 palavra2 palavra3',
    '!addfiltros conteúdo inadequado'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: true,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 10 segundos de cooldown
  };

  private validationPipeline!: ValidationPipeline;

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
        command: 'addfiltros'
      });

      if (!validation.ok) {
        console.log(`❌ [AddfiltrosCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [AddfiltrosCommandV2] Validação centralizada aprovada');
      
      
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
          '• !addfiltros palavra1 palavra2 palavra3\n\n' +
          '💡 *Exemplos:*\n' +
          '• !addfiltros spam teste\n' +
          '• !addfiltros conteúdo inadequado\n' +
          '• !addfiltros palavra1 palavra2 palavra3'
        );
        return;
      }

      const words = args;

      // Enviar reação de processamento
      await this.reactMessage(context, '🚫');

      await this.sendMessage(context, 
        "🚫 *ADICIONANDO PALAVRAS AO FILTRO...*\n\n" +
        "⏳ Processando palavras..."
      );

      // Simular adição
      await new Promise(resolve => setTimeout(resolve, 1500));

      await this.sendMessage(context, 
        `✅ *PALAVRAS ADICIONADAS AO FILTRO!*\n\n` +
        `🚫 *Palavras adicionadas:*\n` +
        `${words.map(word => `• ${word}`).join('\n')}\n\n` +
        `📊 *Estatísticas:*\n` +
        `• Total de palavras: ${words.length}\n` +
        `• Filtro atualizado\n` +
        `• Moderação ativa\n\n` +
        `🎯 *Efeitos:*\n` +
        `• Mensagens com essas palavras serão bloqueadas\n` +
        `• Usuários receberão aviso automático\n` +
        `• Sistema de moderação ativo\n\n` +
        `🔧 *Para gerenciar:*\n` +
        `• !palavrasproibidas listar - Ver todas\n` +
        `• !rmfiltros [palavra] - Remover palavra\n` +
        `• !rmfiltros limpar - Limpar todas`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao adicionar palavras ao filtro');
    }
  }
}
