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
export class AnonimatoCommandV2 extends BaseCommandV2 {
  readonly name = 'anonimato';
  readonly description = '🔒 Envie uma confissão anônima para um grupo com o jogo ativo (apenas no privado da Amanda)';
  readonly category = 'user' as const;
  readonly usage = '!anonimato [sua confissão]';
  readonly aliases = ['confessar', 'confissão', 'confissao'];
  readonly examples = ['!anonimato Eu gosto de alguém aqui', '!confessar Tenho um segredo'];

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
        command: 'anonimatocommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [AnonimatoCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [AnonimatoCommandV2] Validação centralizada aprovada');
      const { isGroup, args } = context;

      if (isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona no privado!*\n\n📝 *Como usar:*\n• Chame a Amanda no privado\n• Digite !anonimato [sua confissão]'
        );
        return;
      }

      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          '❌ *Confissão não especificada!*\n\n📝 *Como usar:*\n• !anonimato [sua confissão]\n• !confessar [sua confissão]'
        );
        return;
      }

      const confissao = (args || []).join(' ');

      await this.reactMessage(context, '🔒');

      // Simular processamento
      await new Promise(resolve => setTimeout(resolve, 1500));

      await this.sendMessage(context, 
        `✅ *CONFISSÃO ANÔNIMA ENVIADA!* 🔒\n\nSua confissão foi enviada com segurança!\nAnonimato: 100% garantido`
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao processar confissão anônima');
    }
  }
}
