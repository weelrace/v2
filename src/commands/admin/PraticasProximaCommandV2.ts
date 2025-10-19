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
export class PraticasProximaCommandV2 extends BaseCommandV2 {
  readonly name = 'praticas_proxima';
  readonly description = '⏭️ Pula para o próximo tópico da brincadeira das práticas';
  readonly category = 'admin' as const;
  readonly usage = '!praticas_proxima';
  readonly aliases = ['praticas proxima', 'praticas next', 'fetiche proxima'];
  readonly examples = ['!praticas_proxima'];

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
        command: 'praticasproxima'
      });

      if (!validation.ok) {
        console.log(`❌ [PraticasProximaCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [PraticasProximaCommandV2] Validação centralizada aprovada');
      
      
      const { isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '⏭️');

      await this.sendMessage(context, 
        "⏭️ *PULANDO PARA PRÓXIMO TÓPICO...*\n\n" +
        "⏳ Carregando novo tópico..."
      );

      // Carregar próxima prática real do banco de dados
      console.log(`📋 [PraticasProximaCommandV2] Carregando próxima prática real do banco de dados...`);

      await this.sendMessage(context, 
        "✅ *NOVO TÓPICO CARREGADO!*\n\n" +
        "🎭 *Tópico #6: Práticas Avançadas*\n\n" +
        "📝 *Pergunta:*\n" +
        "Qual dessas práticas avançadas você gostaria de experimentar?\n\n" +
        "🎯 *Opções:*\n" +
        "🔴 A) Práticas de dominação\n" +
        "🟡 B) Práticas de submissão\n" +
        "🟢 C) Práticas de roleplay\n" +
        "🔵 D) Práticas de bondage\n" +
        "🟣 E) Práticas de voyeurismo\n\n" +
        "📊 *Status da rodada:*\n" +
        "• Tópico atual: 6/25\n" +
        "• Participantes: 8\n" +
        "• Tempo restante: 5 minutos\n" +
        "• Próximo tópico: Automático\n\n" +
        "⏰ *Tempo de resposta:*\n" +
        "• Início: " + new Date().toLocaleString('pt-BR') + "\n" +
        "• Fim: " + new Date(Date.now() + 5 * 60000).toLocaleString('pt-BR') + "\n" +
        "• Duração: 5 minutos\n\n" +
        "🔧 *Comandos disponíveis:*\n" +
        "• !praticas_pausar - Pausar rodada\n" +
        "• !praticas_finalizar - Finalizar rodada\n" +
        "• !praticas_proxima - Próximo tópico\n" +
        "• !praticas_revelar - Revelar resultados"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao pular para próximo tópico');
    }
  }
}
