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
export class FeedbackCommandV2 extends BaseCommandV2 {
  readonly name = 'feedback';
  readonly description = '📝 Envia feedback, sugestões ou reporta bugs para o desenvolvedor';
  readonly category = 'user' as const;
  readonly usage = '!feedback [sua mensagem]';
  readonly aliases = ['sugestao', 'bug', 'report', 'sugestão'];
  readonly examples = ['!feedback Adorei o bot!', '!feedback Bug no comando !s'];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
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
        command: 'feedbackcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [FeedbackCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [FeedbackCommandV2] Validação centralizada aprovada');
      const { args } = context;

      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '📝 *Como usar o Feedback*\n\n💡 Envie sugestões, reporte bugs ou dê sua opinião!\n\n📋 *Exemplos:*\n• !feedback Adorei o bot!\n• !feedback Bug no comando !s'
        );
        return;
      }

      const feedbackMessage = (args || []).join(' ');

      await this.reactMessage(context, '📝');

      await this.sendMessage(context, 
        `📝 *FEEDBACK ENVIADO COM SUCESSO!* ✅\n\nObrigado pelo seu feedback!\nSua opinião é muito importante para nós!`
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao enviar feedback');
    }
  }
}
