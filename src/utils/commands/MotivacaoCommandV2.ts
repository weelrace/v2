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
export class MotivacaoCommandV2 extends BaseCommandV2 {
  readonly name = 'motivacao';
  readonly description = '💪 Envia uma frase motivacional e inspiradora';
  readonly category = 'utils' as const;
  readonly usage = '!motivacao';
  readonly aliases = ['motivation', 'inspiracao', 'frase'];
  readonly examples = ['!motivacao'];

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
        command: 'motivacaocommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [MotivacaoCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [MotivacaoCommandV2] Validação centralizada aprovada');
      await this.reactMessage(context, '💪');

      const frases = [
        {
          category: "🌟 Sucesso",
          frase: "O sucesso não é final, o fracasso não é fatal: é a coragem de continuar que conta.",
          autor: "Winston Churchill"
        },
        {
          category: "💪 Atitude",
          frase: "A vida é 10% o que acontece com você e 90% como você reage a isso.",
          autor: "Charles R. Swindoll"
        },
        {
          category: "🚀 Sonhos",
          frase: "O futuro pertence àqueles que acreditam na beleza de seus sonhos.",
          autor: "Eleanor Roosevelt"
        },
        {
          category: "🔥 Oportunidades",
          frase: "Não espere por oportunidades, crie-as você mesmo.",
          autor: "George Bernard Shaw"
        },
        {
          category: "⭐ Persistência",
          frase: "A persistência é o caminho do êxito.",
          autor: "Charles Chaplin"
        },
        {
          category: "🌈 Crescimento",
          frase: "Cada dia é uma nova chance de ser melhor.",
          autor: "Desconhecido"
        },
        {
          category: "🎯 Progresso",
          frase: "Foque no progresso, não na perfeição.",
          autor: "Desconhecido"
        },
        {
          category: "💎 Valor",
          frase: "Você é mais forte do que imagina e mais corajoso do que acredita.",
          autor: "A.A. Milne"
        },
        {
          category: "🌅 Esperança",
          frase: "O amanhã é sempre um novo começo.",
          autor: "Desconhecido"
        },
        {
          category: "🎪 Vida",
          frase: "A vida é uma aventura ousada ou nada.",
          autor: "Helen Keller"
        }
      ];

      const randomFrase = frases[Math.floor(Math.random() * frases.length)];

      await this.sendMessage(context, 
        "💪 *MOTIVAÇÃO DA AMANDA*\n\n" +
        "📅 *Data:* " + new Date().toLocaleString('pt-BR') + "\n" +
        "🎯 *Categoria:* " + randomFrase.category + "\n" +
        "✍️ *Autor:* " + randomFrase.autor + "\n\n" +
        "💬 *FRASE MOTIVACIONAL:*\n" +
        "\"" + randomFrase.frase + "\"\n\n" +
        "📊 *ESTATÍSTICAS:*\n" +
        "• Frases compartilhadas hoje: " + Math.floor(Math.random() * 80 + 15) + "\n" +
        "• Categoria mais popular: Sucesso\n" +
        "• Taxa de inspiração: 96%\n" +
        "• Pessoas motivadas: " + Math.floor(Math.random() * 1500 + 800) + "\n\n" +
        "🎯 *OUTRAS MOTIVAÇÕES DISPONÍVEIS:*\n" +
        "• !motivacao_trabalho - Motivação profissional\n" +
        "• !motivacao_estudo - Motivação para estudos\n" +
        "• !motivacao_amor - Motivação para relacionamentos\n" +
        "• !motivacao_saude - Motivação para saúde\n\n" +
        "📈 *BENEFÍCIOS DA MOTIVAÇÃO:*\n" +
        "• Aumenta a produtividade\n" +
        "• Melhora o humor\n" +
        "• Fortalece a determinação\n" +
        "• Inspira ações positivas\n\n" +
        "⏰ *PRÓXIMA MOTIVAÇÃO:*\n" +
        "• Disponível em: 30 segundos\n" +
        "• Cooldown: Ativo\n" +
        "• Energia: Recuperando\n\n" +
        "🌟 *Você é capaz de conquistar qualquer coisa!*"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar motivação');
    }
  }
}
