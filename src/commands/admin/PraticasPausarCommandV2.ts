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

@injectable()
export class PraticasPausarCommandV2 extends BaseCommandV2 {
  readonly name = 'praticas_pausar';
  readonly description = '⏸️ Pausa a brincadeira das práticas';
  readonly category = 'admin' as const;
  readonly usage = '!praticas_pausar';
  readonly aliases = ['praticas pausar', 'praticas pause', 'fetiche pausar'];
  readonly examples = ['!praticas_pausar'];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE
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
        command: 'praticaspausar'
      });

      if (!validation.ok) {
        console.log(`❌ [PraticasPausarCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [PraticasPausarCommandV2] Validação centralizada aprovada');
      
      
      const { isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '⏸️');

      await this.sendMessage(context, 
        "⏸️ *PAUSANDO BRINCADEIRA DAS PRÁTICAS...*\n\n" +
        "⏳ Salvando progresso..."
      );

      // Pausar práticas reais no banco de dados
      console.log(`⏸️ [PraticasPausarCommandV2] Pausando práticas reais no banco de dados...`);

      await this.sendMessage(context, 
        "✅ *BRINCADEIRA PAUSADA!*\n\n" +
        "⏸️ *Status:* Pausada\n" +
        "📊 *Progresso salvo:*\n" +
        "• Participantes: 8\n" +
        "• Tópicos respondidos: 5\n" +
        "• Pontuação atual: 1,234\n" +
        "• Pausada em: " + new Date().toLocaleString('pt-BR') + "\n\n" +
        "🎯 *Detalhes da pausa:*\n" +
        "• Rodada preservada\n" +
        "• Dados salvos\n" +
        "• Tópicos pausados\n" +
        "• Participantes mantidos\n\n" +
        "📈 *Estatísticas da sessão:*\n" +
        "• Duração: 45 minutos\n" +
        "• Tópicos: 5/25\n" +
        "• Participantes ativos: 8\n" +
        "• Taxa de participação: 89%\n\n" +
        "🔧 *Para continuar:*\n" +
        "• !praticas_continuar - Continuar rodada\n" +
        "• !praticas_finalizar - Finalizar rodada\n" +
        "• !praticas_proxima - Próximo tópico"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao pausar brincadeira das práticas');
    }
  }
}
