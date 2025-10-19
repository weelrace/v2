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
export class UtilsFofocaCommandV2 extends BaseCommandV2 {
  readonly name = 'fofoca';
  readonly description = '🗣️ Gera fofoca';
  readonly category = 'utils' as const;
  readonly usage = '!fofoca';
  readonly aliases = ['fofoca'];
  readonly examples = ['!fofoca'];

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
        command: 'fofocacommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [FofocaCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [FofocaCommandV2] Validação centralizada aprovada');
      const { isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '🗣️');

      // Simular geração
      await new Promise(resolve => setTimeout(resolve, 1500));

      const fofocas = [
        "Alguém do grupo está namorando secretamente há 3 meses!",
        "Tem uma pessoa aqui que já foi famosa no TikTok!",
        "Alguém do grupo tem um irmão gêmeo que ninguém conhece!",
        "Tem uma pessoa aqui que já ganhou na loteria!",
        "Alguém do grupo já foi modelo profissional!",
        "Tem uma pessoa aqui que tem 3 empregos diferentes!",
        "Alguém do grupo já apareceu na TV!",
        "Tem uma pessoa aqui que tem um canal no YouTube!",
        "Alguém do grupo já viajou para 15 países!",
        "Tem uma pessoa aqui que tem um talento secreto!"
      ];

      const fofocaEscolhida = fofocas[Math.floor(Math.random() * fofocas.length)];

      await this.sendMessage(context, 
        `🗣️ *FOFOCA GERADA!* 🔥\n\n${fofocaEscolhida}`
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar fofoca');
    }
  }
}
