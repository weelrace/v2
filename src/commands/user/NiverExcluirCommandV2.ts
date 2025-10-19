import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { AniversarioServiceV2 } from '@/services/v2/AniversarioServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

@injectable()
export class NiverExcluirCommandV2 extends BaseCommandV2 {
  readonly name = 'niverexcluir';
  readonly description = '🎂 Remove sua data de aniversário do grupo';
  readonly category = 'user' as const;
  readonly usage = '!niverexcluir';
  readonly aliases = ['aniversarioexcluir', 'birthdayexcluir', 'niverremover', 'aniversarioremover'];
  readonly examples = [
    '!niverexcluir - Remove seu aniversário',
    '!aniversarioexcluir - Alias para remover aniversário'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
  };

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.AniversarioServiceV2) private aniversarioService: AniversarioServiceV2
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { isGroup, userJid, groupId } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      // Reação de processamento
      await this.reactMessage(context, '🗑️');

      const result = await this.aniversarioService.removeBirthday(userJid, groupId!);
      await this.sendMessage(context, result.message);
      
      if (result.success) {
        await this.reactMessage(context, '✅');
      } else {
        await this.reactMessage(context, '❌');
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao excluir aniversário');
    }
  }
}
