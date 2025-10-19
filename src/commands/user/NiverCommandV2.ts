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
export class NiverCommandV2 extends BaseCommandV2 {
  readonly name = 'niver';
  readonly description = '🎂 Configura sua data de aniversário no grupo';
  readonly category = 'user' as const;
  readonly usage = '!niver DD/MM ou !niver.excluir';
  readonly aliases = ['aniversario', 'birthday', 'bday'];
  readonly examples = ['!niver 15/03', '!aniversario 22/12', '!birthday 10/07'];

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
    @inject(TYPES.AniversarioServiceV2) private aniversarioService: AniversarioServiceV2
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      const { isGroup, args, userJid, groupId } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      // Reação de processamento
      await this.reactMessage(context, '🎂');

      if (!args || args.length === 0) {
        // Mostrar lista de aniversariantes do grupo
        const result = await this.aniversarioService.getGroupBirthdays(groupId!);
        await this.sendMessage(context, result.message);
        return;
      }

      const data = (args || []).join(' ').toLowerCase();

      // Verificar se é comando de exclusão
      if (data.includes('excluir') || data.includes('remover') || data.includes('delete')) {
        const result = await this.aniversarioService.removeBirthday(userJid, groupId!);
        await this.sendMessage(context, result.message);
        
        if (result.success) {
          await this.reactMessage(context, '✅');
        } else {
          await this.reactMessage(context, '❌');
        }
        return;
      }

      // Verificar se é comando de ajuda
      if (data.includes('ajuda') || data.includes('help') || data.includes('info')) {
        await this.sendMessage(context, 
          '🎂 *SISTEMA DE ANIVERSÁRIOS* 🎂\n\n' +
          '📝 *Como usar:*\n' +
          '• !niver DD/MM - Configurar aniversário\n' +
          '• !niver - Ver aniversariantes do grupo\n' +
          '• !niver.excluir - Remover seu aniversário\n\n' +
          '💡 *Exemplos:*\n' +
          '• !niver 15/03 (15 de março)\n' +
          '• !aniversario 22/12 (22 de dezembro)\n' +
          '• !birthday 10/07 (10 de julho)\n\n' +
          '🎂 *FUNCIONALIDADES:*\n' +
          '• ✅ Configura sua data de aniversário\n' +
          '• ✅ Lista aniversariantes do grupo\n' +
          '• ✅ Calcula idade automaticamente\n' +
          '• ✅ Mostra próximos aniversários\n' +
          '• ✅ Integração com sistema de perfis\n\n' +
          '🗑️ *PARA EXCLUIR:*\n' +
          '• !niver.excluir\n' +
          '• !aniversario.excluir\n' +
          '• !birthday.excluir\n\n' +
          '🎉 *Em breve:* Parabéns automáticos!'
        );
        return;
      }

      // Processar data de aniversário
      const result = await this.aniversarioService.saveBirthday(userJid, groupId!, data);
      
      if (result.success) {
        await this.reactMessage(context, '🎂');
      } else {
        await this.sendMessage(context, result.message);
        await this.reactMessage(context, '❌');
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao configurar aniversário');
    }
  }
}
