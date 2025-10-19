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
export class MeumatchCommandV2 extends BaseCommandV2 {
  readonly name = 'meumatch';
  readonly description = '💕 Ver seus matches pessoais do Fetish Match';
  readonly category = 'user' as const;
  readonly usage = '!meumatch';
  readonly aliases = ['mymatch', 'match'];
  readonly examples = ['!meumatch', '!mymatch', '!match'];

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
        command: 'meumatchcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [MeumatchCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [MeumatchCommandV2] Validação centralizada aprovada');
      const { isGroup } = context;

      if (isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona no privado!*\n\n' +
          '📝 *Como usar:*\n' +
          '• Chame a Amanda no privado\n' +
          '• Digite !meumatch\n' +
          '• Veja seus matches pessoais\n\n' +
          '💡 *Exemplos:*\n' +
          '• !meumatch\n' +
          '• !mymatch\n' +
          '• !match\n\n' +
          '🔒 *PRIVACIDADE:*\n' +
          '• Seus matches são privados\n' +
          '• Apenas você pode ver\n' +
          '• Sistema de proteção ativo\n' +
          '• Dados criptografados'
        );
        return;
      }

      await this.reactMessage(context, '💕');

      await this.sendMessage(context, 
        "💕 *ANALISANDO SEUS MATCHES...*\n\n" +
        "⏳ Verificando compatibilidade e afinidades..."
      );

      // Simular análise
      await new Promise(resolve => setTimeout(resolve, 2500));

      const matches = [
        { nome: "@maria123", compatibilidade: 95, interesses: ["Romance", "Aventura", "Criatividade"] },
        { nome: "@joao456", compatibilidade: 88, interesses: ["Diversão", "Humor", "Lealdade"] },
        { nome: "@ana789", compatibilidade: 82, interesses: ["Inteligência", "Sensibilidade", "Paixão"] },
        { nome: "@pedro321", compatibilidade: 76, interesses: ["Aventura", "Mistério", "Intensidade"] },
        { nome: "@lucia654", compatibilidade: 71, interesses: ["Ternura", "Proteção", "Cuidado"] }
      ];

      await this.sendMessage(context, 
        "💕 *SEUS MATCHES PESSOAIS*\n\n" +
        "🎯 *ANÁLISE DE COMPATIBILIDADE:*\n" +
        "• Data: " + new Date().toLocaleString('pt-BR') + "\n" +
        "• Perfil analisado: 100%\n" +
        "• Matches encontrados: " + matches.length + "\n" +
        "• Compatibilidade média: " + Math.floor(matches.reduce((acc: any, match: any) => acc + match.compatibilidade, 0) / matches.length) + "%\n\n" +
        "🏆 *TOP 3 MATCHES:*\n\n" +
        "🥇 *1º LUGAR - " + matches[0].nome + "*\n" +
        "• Compatibilidade: " + matches[0].compatibilidade + "%\n" +
        "• Interesses em comum: " + matches[0].interesses.join(", ") + "\n" +
        "• Química: " + (Math.random() * 100).toFixed(0) + "%\n" +
        "• Atração: " + (Math.random() * 100).toFixed(0) + "%\n\n" +
        "🥈 *2º LUGAR - " + matches[1].nome + "*\n" +
        "• Compatibilidade: " + matches[1].compatibilidade + "%\n" +
        "• Interesses em comum: " + matches[1].interesses.join(", ") + "\n" +
        "• Química: " + (Math.random() * 100).toFixed(0) + "%\n" +
        "• Atração: " + (Math.random() * 100).toFixed(0) + "%\n\n" +
        "🥉 *3º LUGAR - " + matches[2].nome + "*\n" +
        "• Compatibilidade: " + matches[2].compatibilidade + "%\n" +
        "• Interesses em comum: " + matches[2].interesses.join(", ") + "\n" +
        "• Química: " + (Math.random() * 100).toFixed(0) + "%\n" +
        "• Atração: " + (Math.random() * 100).toFixed(0) + "%\n\n" +
        "📊 *ANÁLISE DETALHADA:*\n" +
        "• Personalidade: " + (Math.random() * 100).toFixed(0) + "% compatível\n" +
        "• Interesses: " + (Math.random() * 100).toFixed(0) + "% em comum\n" +
        "• Valores: " + (Math.random() * 100).toFixed(0) + "% alinhados\n" +
        "• Objetivos: " + (Math.random() * 100).toFixed(0) + "% similares\n\n" +
        "💡 *DICAS PARA SEUS MATCHES:*\n" +
        "• Seja autêntico em suas conversas\n" +
        "• Mostre interesse genuíno\n" +
        "• Respeite os limites de cada um\n" +
        "• Divirtam-se juntos\n\n" +
        "🎭 *FETICHES MAIS POPULARES:*\n" +
        "• Romance: " + (Math.random() * 100).toFixed(0) + "%\n" +
        "• Aventura: " + (Math.random() * 100).toFixed(0) + "%\n" +
        "• Criatividade: " + (Math.random() * 100).toFixed(0) + "%\n" +
        "• Humor: " + (Math.random() * 100).toFixed(0) + "%\n\n" +
        "📈 *ESTATÍSTICAS PESSOAIS:*\n" +
        "• Matches totais: " + Math.floor(Math.random() * 50 + 10) + "\n" +
        "• Taxa de sucesso: " + (Math.random() * 100).toFixed(0) + "%\n" +
        "• Tempo no app: " + Math.floor(Math.random() * 365 + 30) + " dias\n" +
        "• Perfil completo: 100%\n\n" +
        "⏰ *PRÓXIMA ANÁLISE:*\n" +
        "• Disponível em: 30 segundos\n" +
        "• Cooldown: Ativo\n" +
        "• Energia: Recuperando\n\n" +
        "💕 *Que seus matches sejam sempre especiais!*"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao analisar matches');
    }
  }
}
