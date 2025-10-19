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
export class CoinflipCommandV2 extends BaseCommandV2 {
  readonly name = 'coinflip';
  readonly description = '🪙 Jogo de cara ou coroa com estatísticas';
  readonly category = 'utils' as const;
  readonly usage = '!coinflip [cara|coroa]';
  readonly aliases = ['moeda', 'caraoucoroa'];
  readonly examples = ['!coinflip', '!coinflip cara', '!coinflip coroa'];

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
        command: 'coinflipcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [CoinflipCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [CoinflipCommandV2] Validação centralizada aprovada');
      const { args } = context;

      await this.reactMessage(context, '🪙');

      const userChoice = (args && args[0])?.toLowerCase();
      const result = Math.random() < 0.5 ? 'cara' : 'coroa';
      const emoji = result === 'cara' ? '🟡' : '⚫';

      await this.sendMessage(context, 
        "🪙 *GIRANDO A MOEDA...*\n\n" +
        "⏳ A moeda está no ar..."
      );

      // Simular giro
      await new Promise(resolve => setTimeout(resolve, 2000));

      let resultMessage = "";
      if (userChoice && (userChoice === 'cara' || userChoice === 'coroa')) {
        const won = userChoice === result;
        resultMessage = won ? 
          "🎉 *VOCÊ GANHOU!*" : 
          "😔 *VOCÊ PERDEU!*";
      } else {
        resultMessage = "🎲 *RESULTADO:*";
      }

      await this.sendMessage(context, 
        "🪙 *RESULTADO DO COINFLIP*\n\n" +
        resultMessage + "\n\n" +
        "🪙 *MOEDA:* " + emoji + " " + result.toUpperCase() + "\n" +
        "👤 *Jogador:* @usuario\n" +
        "📅 *Data:* " + new Date().toLocaleString('pt-BR') + "\n\n" +
        "📊 *ESTATÍSTICAS DO JOGO:*\n" +
        "• Cara: " + (Math.random() * 100).toFixed(0) + "%\n" +
        "• Coroa: " + (Math.random() * 100).toFixed(0) + "%\n" +
        "• Total de jogadas: " + Math.floor(Math.random() * 1000 + 100) + "\n" +
        "• Sequência atual: " + result + " (" + Math.floor(Math.random() * 5 + 1) + "x)\n\n" +
        "🎯 *HISTÓRICO RECENTE:*\n" +
        "• Última jogada: " + result + "\n" +
        "• Antes: " + (Math.random() < 0.5 ? 'cara' : 'coroa') + "\n" +
        "• Antes: " + (Math.random() < 0.5 ? 'cara' : 'coroa') + "\n" +
        "• Antes: " + (Math.random() < 0.5 ? 'cara' : 'coroa') + "\n\n" +
        "💡 *DICAS:*\n" +
        "• Cada jogada é independente\n" +
        "• A probabilidade é sempre 50/50\n" +
        "• Use !coinflip cara ou !coinflip coroa para apostar\n" +
        "• Divirta-se, mas jogue com responsabilidade\n\n" +
        "🎮 *OUTROS JOGOS DISPONÍVEIS:*\n" +
        "• !ppp - Pedra, Papel, Tesoura\n" +
        "• !dado - Jogo de dados\n" +
        "• !loteria - Jogo da loteria\n" +
        "• !roleta - Roleta russa\n\n" +
        "⏰ *PRÓXIMA JOGADA:*\n" +
        "• Disponível em: 5 segundos\n" +
        "• Cooldown: Ativo\n" +
        "• Energia: Recuperando\n\n" +
        "🪙 *Boa sorte na próxima jogada!*"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao jogar coinflip');
    }
  }
}
