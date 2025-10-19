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
export class UtilsIntrigaCommandV2 extends BaseCommandV2 {
  readonly name = 'intriga';
  readonly description = '🎭 Gera intriga';
  readonly category = 'utils' as const;
  readonly usage = '!intriga';
  readonly aliases = ['intriga'];
  readonly examples = ['!intriga'];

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
        command: 'intrigacommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [IntrigaCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [IntrigaCommandV2] Validação centralizada aprovada');
      const { isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '🎭');

      // Simular geração
      await new Promise(resolve => setTimeout(resolve, 1500));

      const intrigas = [
        "Alguém do grupo está escondendo um segredo há anos!",
        "Tem uma pessoa aqui que tem uma identidade secreta!",
        "Alguém do grupo está planejando uma surpresa épica!",
        "Tem uma pessoa aqui que tem um passado misterioso!",
        "Alguém do grupo está escondendo um talento incrível!",
        "Tem uma pessoa aqui que tem uma conexão especial!",
        "Alguém do grupo está guardando um segredo de família!",
        "Tem uma pessoa aqui que tem um plano secreto!",
        "Alguém do grupo está escondendo uma paixão oculta!",
        "Tem uma pessoa aqui que tem um segredo profissional!"
      ];

      const intrigaEscolhida = intrigas[Math.floor(Math.random() * intrigas.length)];

      await this.sendMessage(context, 
        `🎭 *INTRIGA GERADA!* 🔥\n\n${intrigaEscolhida}`
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar intriga');
    }
  }
}
