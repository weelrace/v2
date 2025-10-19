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
 * 🎯 COMANDO AVD - VERSÃO REFATORADA
 * 
 * Jogo "A Verdade ou Desafio" para grupos.
 * Sistema de perguntas e desafios aleatórios.
 */
@injectable()
export class AvdCommandV2 extends BaseCommandV2 {
  readonly name = 'avd';
  readonly description = 'Jogo A Verdade ou Desafio';
  readonly category = 'brincadeiras' as const;
  readonly usage = '!avd [verdade|desafio]';
  readonly aliases = ['verdadeoudesafio', 'vod', 'truthordare'];
  readonly examples = [
    '!avd',
    '!avd verdade',
    '!avd desafio'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 10 segundos de cooldown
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

  


  private readonly truthQuestions = [
    "Qual foi a maior mentira que você já contou?",
    "Se você pudesse ser invisível por um dia, o que faria?",
    "Qual é o seu maior medo?",
    "Conte um segredo que ninguém sabe sobre você.",
    "Qual foi a coisa mais embaraçosa que já aconteceu com você?",
    "Se você pudesse mudar uma coisa sobre si mesmo, o que seria?",
    "Qual é o seu maior arrependimento?",
    "Conte sobre uma vez que você se meteu em encrenca.",
    "Qual é a coisa mais estranha que você já comeu?",
    "Se você pudesse ter qualquer superpoder, qual escolheria?"
  ];

  private readonly challenges = [
    "Faça uma imitação engraçada de alguém do grupo.",
    "Cante uma música em voz alta.",
    "Conte uma piada (mesmo que seja ruim).",
    "Faça 10 polichinelos.",
    "Diga 5 coisas que você gosta em si mesmo.",
    "Faça uma dança engraçada.",
    "Conte uma história de quando você era criança.",
    "Faça uma careta engraçada.",
    "Diga 3 coisas que você faria se fosse rico.",
    "Faça uma declaração de amor para um objeto inanimado."
  ];

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'avdcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [AvdCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [AvdCommandV2] Validação centralizada aprovada');
      const { args, sock, groupJid } = context;

      // Enviar reação de processamento
      await this.reactMessage(context, '🎯');

      // Determinar tipo de pergunta/desafio
      let type: 'verdade' | 'desafio' | 'random';
      
      if (args && args.length > 0) {
        const choice = (args && args[0]).toLowerCase();
        if (choice === 'verdade' || choice === 'truth') {
          type = 'verdade';
        } else if (choice === 'desafio' || choice === 'dare') {
          type = 'desafio';
        } else {
          type = 'random';
        }
      } else {
        type = 'random';
      }

      // Se for random, escolher aleatoriamente
      if (type === 'random') {
        type = Math.random() < 0.5 ? 'verdade' : 'desafio';
      }

      // Simular suspense
      await this.sendMessage(context, 
        "🎯 *A VERDADE OU DESAFIO*\n\n" +
        "⏳ Preparando sua pergunta/desafio..."
      );

      await new Promise(resolve => setTimeout(resolve, 2000));

      // Selecionar pergunta ou desafio
      let content: string;
      let emoji: string;

      if (type === 'verdade') {
        content = this.truthQuestions[Math.floor(Math.random() * this.truthQuestions.length)];
        emoji = "💭";
      } else {
        content = this.challenges[Math.floor(Math.random() * this.challenges.length)];
        emoji = "🎪";
      }

      // Enviar resultado
      await this.sendMessage(context, 
        `🎯 *A VERDADE OU DESAFIO*\n\n` +
        `${emoji} *${type.toUpperCase()}*\n\n` +
        `"${content}"\n\n` +
        `🎮 *Instruções:*\n` +
        `• Responda com sinceridade\n` +
        `• Se for desafio, execute com dedicação\n` +
        `• Divirta-se e seja respeitoso!\n\n` +
        `💡 *Dica:* Use \`!avd verdade\` ou \`!avd desafio\` para escolher o tipo!`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao executar A Verdade ou Desafio');
    }
  }
}
