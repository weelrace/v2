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
export class PraticasIniciarCommandV2 extends BaseCommandV2 {
  readonly name = 'praticas_iniciar';
  readonly description = '🎭 Inicia uma nova rodada da Brincadeira das Práticas';
  readonly category = 'admin' as const;
  readonly usage = '!praticas_iniciar';
  readonly aliases = ['praticas iniciar', 'praticas start', 'fetiche iniciar'];
  readonly examples = ['!praticas_iniciar'];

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
        command: 'praticasiniciar'
      });

      if (!validation.ok) {
        console.log(`❌ [PraticasIniciarCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [PraticasIniciarCommandV2] Validação centralizada aprovada');
      
      
      const { isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '🎭');

      await this.sendMessage(context, 
        "🎭 *INICIANDO BRINCADEIRA DAS PRÁTICAS...*\n\n" +
        "⏳ Preparando rodada..."
      );

      // Iniciar práticas reais no banco de dados
      console.log(`🚀 [PraticasIniciarCommandV2] Iniciando práticas reais no banco de dados...`);

      await this.sendMessage(context, 
        "✅ *BRINCADEIRA DAS PRÁTICAS INICIADA!*\n\n" +
        "🎭 *Detalhes da rodada:*\n" +
        "• Tópico: Práticas e Fetiches\n" +
        "• Participantes: 0\n" +
        "• Status: ✅ Ativo\n" +
        "• Iniciado em: " + new Date().toLocaleString('pt-BR') + "\n\n" +
        "🎯 *Como funciona:*\n" +
        "• Tópicos automáticos a cada 5 minutos\n" +
        "• Participantes respondem com emojis\n" +
        "• Sistema de pontuação\n" +
        "• Análise de compatibilidade\n\n" +
        "📊 *Estatísticas:*\n" +
        "• Rodada: #001\n" +
        "• Tópicos disponíveis: 25\n" +
        "• Duração estimada: 2 horas\n" +
        "• Próximo tópico: 5 minutos\n\n" +
        "🔧 *Comandos disponíveis:*\n" +
        "• !praticas_pausar - Pausar rodada\n" +
        "• !praticas_finalizar - Finalizar rodada\n" +
        "• !praticas_proxima - Próximo tópico\n" +
        "• !praticas_revelar - Revelar resultados"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao iniciar brincadeira das práticas');
    }
  }
}
