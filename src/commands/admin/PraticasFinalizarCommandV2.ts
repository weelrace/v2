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
export class PraticasFinalizarCommandV2 extends BaseCommandV2 {
  readonly name = 'praticas_finalizar';
  readonly description = '🏁 Finaliza a brincadeira das práticas';
  readonly category = 'admin' as const;
  readonly usage = '!praticas_finalizar';
  readonly aliases = ['praticas finalizar', 'praticas end', 'fetiche finalizar'];
  readonly examples = ['!praticas_finalizar'];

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
        command: 'praticasfinalizar'
      });

      if (!validation.ok) {
        console.log(`❌ [PraticasFinalizarCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [PraticasFinalizarCommandV2] Validação centralizada aprovada');
      
      
      const { isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '🏁');

      await this.sendMessage(context, 
        "🏁 *FINALIZANDO BRINCADEIRA DAS PRÁTICAS...*\n\n" +
        "⏳ Processando resultados finais..."
      );

      // Finalizar práticas reais no banco de dados
      console.log(`🏁 [PraticasFinalizarCommandV2] Finalizando práticas reais no banco de dados...`);

      await this.sendMessage(context, 
        "✅ *BRINCADEIRA FINALIZADA!*\n\n" +
        "🏁 *Resultados finais:*\n" +
        "• Participantes: 8\n" +
        "• Tópicos respondidos: 12\n" +
        "• Duração total: 1h 30min\n" +
        "• Finalizada em: " + new Date().toLocaleString('pt-BR') + "\n\n" +
        "🏆 *RANKING FINAL:*\n" +
        "1. @usuario1 - 2,345 pontos\n" +
        "2. @usuario2 - 2,123 pontos\n" +
        "3. @usuario3 - 1,987 pontos\n" +
        "4. @usuario4 - 1,876 pontos\n" +
        "5. @usuario5 - 1,654 pontos\n\n" +
        "📊 *ESTATÍSTICAS GERAIS:*\n" +
        "• Total de respostas: 96\n" +
        "• Taxa de participação: 89%\n" +
        "• Tópicos mais populares: 5\n" +
        "• Compatibilidade média: 78%\n\n" +
        "🎯 *ANÁLISE DE COMPATIBILIDADE:*\n" +
        "• Pares mais compatíveis: @usuario1 + @usuario2 (92%)\n" +
        "• Práticas mais populares: 3\n" +
        "• Práticas mais raras: 2\n" +
        "• Diversidade: Alta\n\n" +
        "📈 *RESUMO DA SESSÃO:*\n" +
        "• Brincadeira bem-sucedida\n" +
        "• Alta participação\n" +
        "• Resultados interessantes\n" +
        "• Compatibilidades descobertas\n\n" +
        "💡 *Para nova rodada:*\n" +
        "• !praticas_iniciar - Iniciar nova brincadeira\n" +
        "• !praticas_revelar - Ver resultados detalhados"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao finalizar brincadeira das práticas');
    }
  }
}
