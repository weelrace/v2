import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { MentionUtils } from '@/utils/MentionUtils';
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
export class GaydometroCommandV2 extends BaseCommandV2 {
  readonly name = 'gaydometro';
  readonly description = '🌈 Medidor de gaydo';
  readonly category = 'utils' as const;
  readonly usage = '!gaydometro';
  readonly aliases = ['gaydometro'];
  readonly examples = ['!gaydometro'];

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
        command: 'gaydometrocommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [GaydometroCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [GaydometroCommandV2] Validação centralizada aprovada');
      const { isGroup, args, sock, groupJid } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      if (!args || args.length === 0) {
        await this.sendMessage(context, '❌ *Usuário não especificado!*\n\n📝 *Como usar:*\n• !gaydometro @usuario');
        return;
      }

      const usuario = args[0];
      await this.reactMessage(context, '🌈');

      // Simular medição
      await new Promise(resolve => setTimeout(resolve, 1500));

      const nivelGaydo = Math.floor(Math.random() * 100);
      const emoji = nivelGaydo >= 80 ? '🌈' : nivelGaydo >= 60 ? '😍' : nivelGaydo >= 40 ? '😊' : '😐';

      // ✅ IMPLEMENTAÇÃO SIMPLIFICADA COM MENTIONUTILS
      await MentionUtils.sendMentionMessage(
        context.sock,
        context.groupJid || context.chatId || '',
        `🌈 *GAYDOMETRO* ${emoji}\n\n@usr está ${nivelGaydo}% gay ${emoji}`,
        usuario
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao medir gaydo');
    }
  }
}
