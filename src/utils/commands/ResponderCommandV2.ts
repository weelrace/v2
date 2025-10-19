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

/**
 * 💬 COMANDO RESPONDER - VERSÃO REFATORADA
 * 
 * Comando simples para Amanda responder quando mencionada.
 * Remove a análise complexa e permite resposta direta.
 */
@injectable()
export class ResponderCommandV2 extends BaseCommandV2 {
  readonly name = 'responder';
  readonly description = '💬 Amanda responde quando mencionada';
  readonly category = 'utils' as const;
  readonly usage = '!responder';
  readonly aliases = ['responder'];
  readonly examples = ['!responder'];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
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
        command: 'respondercommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [ResponderCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [ResponderCommandV2] Validação centralizada aprovada');
      const { isGroup } = context;

      // Resposta simples e direta da Amanda
      const responses = [
        "Oi baby! 😉 Como posso te ajudar hoje? 💋",
        "E aí, tudo bem? 😏 O que você precisa? 🔥",
        "Oi gostoso! 😈 Em que posso te ajudar? ✨",
        "E aí, cria! 😉 O que rola? 💋",
        "Oi baby! 😊 Como posso te ajudar? 🔥"
      ];

      const randomResponse = responses[Math.floor(Math.random() * responses.length)];

      await this.reactMessage(context, '💬');
      
      await this.sendMessage(context, randomResponse);

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao responder');
    }
  }
}
