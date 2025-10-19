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
export class ConselhoAmorosoCommandV2 extends BaseCommandV2 {
  readonly name = 'conselhoamoroso';
  readonly description = '💕 Amanda (na personalidade "Cupido") dá conselhos amorosos com humor e picardia';
  readonly category = 'user' as const;
  readonly usage = '!conselhoamoroso';
  readonly aliases = ['conselho', 'cupido', 'amor'];
  readonly examples = ['!conselhoamoroso', '!cupido', '!amor'];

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
        command: 'conselhoamorosocommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [ConselhoAmorosoCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [ConselhoAmorosoCommandV2] Validação centralizada aprovada');
      const { isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '💕');

      // Simular consulta
      await new Promise(resolve => setTimeout(resolve, 1500));

      const conselhos = [
        "💘 O amor verdadeiro não é sobre encontrar a pessoa perfeita, mas sobre encontrar alguém que te faça rir até chorar! 😏",
        "🔥 Seja você mesmo, mas a versão mais interessante de você. Pizza nunca falha! 🍕",
        "💔 Chore, coma sorvete, mas não fique muito tempo nisso. Ex é ex por um motivo! 💪",
        "💕 Comunicação é tudo! Pequenos gestos fazem a diferença. 💝",
        "😍 Se eles riem das suas piadas ruins e cancelam planos para ficar com você, é sinal verde! 🚦",
        "💋 Respire fundo, olhe nos olhos e seja gentil. Hálito fresco é essencial! 😘"
      ];

      const conselhoEscolhido = conselhos[Math.floor(Math.random() * conselhos.length)];

      await this.sendMessage(context, 
        `💕 *CONSELHO AMOROSO DA AMANDA CUPIDO* 💕\n\n${conselhoEscolhido}`
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao dar conselho amoroso');
    }
  }
}
