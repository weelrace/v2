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
export class CuriosidadeCommandV2 extends BaseCommandV2 {
  readonly name = 'curiosidade';
  readonly description = '🤔 Envia uma curiosidade aleatória e interessante';
  readonly category = 'utils' as const;
  readonly usage = '!curiosidade';
  readonly aliases = ['fact', 'fato', 'interessante'];
  readonly examples = ['!curiosidade'];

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
        command: 'curiosidadecommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [CuriosidadeCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [CuriosidadeCommandV2] Validação centralizada aprovada');
      await this.reactMessage(context, '🤔');

      const curiosidades = [
        {
          category: "🧠 Ciência",
          fact: "O cérebro humano pode processar até 11 milhões de bits por segundo, mas só está consciente de 40.",
          source: "Neurociência"
        },
        {
          category: "🐘 Animais",
          fact: "Os elefantes são os únicos mamíferos que não conseguem pular.",
          source: "Zoologia"
        },
        {
          category: "🍯 Natureza",
          fact: "O mel nunca estraga. Arqueólogos encontraram potes de mel de 3.000 anos ainda comestíveis.",
          source: "Arqueologia"
        },
        {
          category: "🦒 Anatomia",
          fact: "As girafas têm a mesma quantidade de vértebras no pescoço que os humanos: 7.",
          source: "Biologia"
        },
        {
          category: "🌊 Geografia",
          fact: "O oceano Atlântico está ficando maior e o Pacífico menor a cada ano.",
          source: "Geologia"
        },
        {
          category: "🦋 Biologia",
          fact: "As borboletas provam com os pés.",
          source: "Entomologia"
        },
        {
          category: "🍌 Física",
          fact: "Bananas são radioativas devido ao potássio-40.",
          source: "Física Nuclear"
        },
        {
          category: "🌍 Astronomia",
          fact: "Um dia em Vênus é mais longo que um ano em Vênus.",
          source: "Astronomia"
        },
        {
          category: "💧 Química",
          fact: "A água quente congela mais rápido que a água fria (Efeito Mpemba).",
          source: "Física"
        },
        {
          category: "🎵 Música",
          fact: "O som mais alto já registrado foi a erupção do vulcão Krakatoa em 1883.",
          source: "Acústica"
        }
      ];

      const randomCuriosidade = curiosidades[Math.floor(Math.random() * curiosidades.length)];

      await this.sendMessage(context, 
        "🤔 *CURIOSIDADE DO DIA*\n\n" +
        "🎯 *Categoria:* " + randomCuriosidade.category + "\n" +
        "📚 *Fonte:* " + randomCuriosidade.source + "\n\n" +
        "💡 *CURIOSIDADE:*\n" +
        randomCuriosidade.fact + "\n\n" +
        "🌟 *Mantenha-se sempre curioso!*"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerar curiosidade');
    }
  }
}
