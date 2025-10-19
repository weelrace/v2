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
export class GatoometroCommandV2 extends BaseCommandV2 {
  readonly name = 'gatoometro';
  readonly description = '😍 Mede o nível de "gostosura" ou atratividade de um usuário';
  readonly category = 'user' as const;
  readonly usage = '!gatoometro @usuario';
  readonly aliases = ['gato', 'gostoso', 'atratividade'];
  readonly examples = ['!gatoometro @usuario', '!gato @usuario', '!gostoso @usuario'];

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
        command: 'gatoometrocommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [GatoometroCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [GatoometroCommandV2] Validação centralizada aprovada');
      const { isGroup, args } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      if (!args || args.length === 0) {
        await this.sendMessage(context, '❌ *Usuário não especificado!*\n\n📝 *Como usar:*\n• !gatoometro @usuario');
        return;
      }

      const usuario = args[0];
      await this.reactMessage(context, '😍');

      // Simular análise
      await new Promise(resolve => setTimeout(resolve, 1500));

      const nivelGostosura = Math.floor(Math.random() * 100);
      const emoji = nivelGostosura >= 80 ? '🔥' : nivelGostosura >= 60 ? '😍' : nivelGostosura >= 40 ? '😘' : '😊';

      // ✅ IMPLEMENTAÇÃO SIMPLIFICADA COM MENTIONUTILS
      await MentionUtils.sendMentionMessage(
        context.sock,
        context.groupJid || context.chatId || '',
        `😍 *GATOOMETRO* ${emoji}\n\n@usr está ${nivelGostosura}% gato ${emoji}`,
        usuario
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao analisar atratividade');
    }
  }
}
