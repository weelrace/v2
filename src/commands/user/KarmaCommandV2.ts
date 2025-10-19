import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

@injectable()
export class KarmaCommandV2 extends BaseCommandV2 {
  readonly name = 'karma';
  readonly description = '🔮 Consulta o oráculo do karma para revelar sorte e destino';
  readonly category = 'user' as const;
  readonly usage = '!karma';
  readonly aliases = ['oraculo', 'destino', 'sorte'];
  readonly examples = ['!karma'];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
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
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  private validationPipeline!: ValidationPipeline;


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'karmacommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [KarmaCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [KarmaCommandV2] Validação centralizada aprovada');
      const { isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '🔮');

      // Simular consulta
      await new Promise(resolve => setTimeout(resolve, 1500));

      const karmaResults = [
        "🌟 Seu karma está brilhando! Boas energias te cercam.",
        "✨ Seu karma está em alta! Energias positivas fluem.",
        "😊 Seu karma está equilibrado e harmonioso.",
        "😐 Seu karma está em equilíbrio, nem bom nem ruim.",
        "😔 Seu karma está carregado de energias negativas.",
        "💀 Seu karma está muito pesado! Cuidado!"
      ];

      const randomResult = karmaResults[Math.floor(Math.random() * karmaResults.length)];

      await this.sendMessage(context, 
        `🔮 *ORÁCULO DO KARMA* 🔮\n\n${randomResult}`
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao consultar o oráculo do karma');
    }
  }
}
