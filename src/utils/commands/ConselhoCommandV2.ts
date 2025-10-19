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
export class ConselhoCommandV2 extends BaseCommandV2 {
  readonly name = 'conselho';
  readonly description = '💡 Oferece um conselho aleatório e inspirador';
  readonly category = 'utils' as const;
  readonly usage = '!conselho';
  readonly aliases = ['advice', 'dica', 'tip'];
  readonly examples = ['!conselho'];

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
        command: 'conselhocommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [ConselhoCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [ConselhoCommandV2] Validação centralizada aprovada');
      await this.reactMessage(context, '💡');

      const conselhos = [
        {
          category: "📚 Vida e Aprendizado",
          advice: "Nunca pare de aprender. O conhecimento é a melhor herança que você pode deixar.",
          tip: "Leia pelo menos 30 minutos por dia"
        },
        {
          category: "💪 Motivação",
          advice: "Acredite em si mesmo, você é mais capaz do que imagina.",
          tip: "Faça uma lista das suas conquistas"
        },
        {
          category: "🤝 Relacionamentos",
          advice: "Trate os outros como gostaria de ser tratado.",
          tip: "Pratique a empatia diariamente"
        },
        {
          category: "🎯 Metas e Objetivos",
          advice: "Defina metas claras e trabalhe por elas todos os dias.",
          tip: "Use a técnica SMART para suas metas"
        },
        {
          category: "💧 Saúde",
          advice: "Beba água, seu corpo agradece!",
          tip: "Mantenha uma garrafa de água sempre por perto"
        },
        {
          category: "😴 Bem-estar",
          advice: "Durma bem, o descanso é essencial para a saúde.",
          tip: "Mantenha um horário regular de sono"
        },
        {
          category: "💰 Finanças",
          advice: "Gaste menos do que ganha e invista o resto.",
          tip: "Regra 50-30-20: necessidades, desejos, poupança"
        },
        {
          category: "🌱 Crescimento",
          advice: "Saia da sua zona de conforto regularmente.",
          tip: "Tente algo novo a cada mês"
        },
        {
          category: "😊 Felicidade",
          advice: "A felicidade é uma escolha, não uma consequência.",
          tip: "Pratique a gratidão diariamente"
        },
        {
          category: "⏰ Tempo",
          advice: "O tempo é o recurso mais valioso que você tem.",
          tip: "Use técnicas de produtividade como Pomodoro"
        }
      ];

      const randomConselho = conselhos[Math.floor(Math.random() * conselhos.length)];

      await this.sendMessage(context, 
        "💡 *CONSELHO DA AMANDA*\n\n" +
        "🎯 *Categoria:* " + randomConselho.category + "\n\n" +
        "💬 *CONSELHO:*\n" +
        randomConselho.advice + "\n\n" +
        "💡 *DICA PRÁTICA:*\n" +
        randomConselho.tip + "\n\n" +
        "🌟 *Lembre-se: Você é capaz de grandes coisas!*"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar conselho');
    }
  }
}
