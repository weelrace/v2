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
 * 🎲 COMANDO PPP - VERSÃO REFATORADA
 * 
 * Jogo Pedra, Papel, Tesoura (Pedra, Papel, Pano).
 * Sistema de jogo interativo com estatísticas.
 */
@injectable()
export class PppCommandV2 extends BaseCommandV2 {
  readonly name = 'ppp';
  readonly description = 'Joga Pedra, Papel, Tesoura (Pedra, Papel, Pano)';
  readonly category = 'brincadeiras' as const;
  readonly usage = '!ppp <pedra|papel|pano>';
  readonly aliases = ['ppt', 'jokenpo', 'pedrapapeltesoura'];
  readonly examples = [
    '!ppp pedra',
    '!ppp papel',
    '!ppp pano'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 5 segundos de cooldown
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

  


  private readonly choices = ['pedra', 'papel', 'pano'];
  private readonly emojis = {
    pedra: '🪨',
    papel: '📄',
    pano: '✂️'
  };

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'pppcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [PppCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [PppCommandV2] Validação centralizada aprovada');
      const { args, sock, groupJid } = context;

      // Verificar se há escolha
      if (!args || args.length === 0) {
        await this.sendMessage(context, 
          "🎲 *COMANDO PPP (Pedra, Papel, Pano)*\n\n" +
          "❌ Você precisa escolher uma opção!\n\n" +
          "*Como jogar:*\n" +
          "• !ppp pedra 🪨\n" +
          "• !ppp papel 📄\n" +
          "• !ppp pano ✂️\n\n" +
          "*Regras:*\n" +
          "• Pedra 🪨 vence Pano ✂️\n" +
          "• Papel 📄 vence Pedra 🪨\n" +
          "• Pano ✂️ vence Papel 📄\n" +
          "• Empate se escolherem o mesmo"
        );
        return;
      }

      const userChoice = (args && args[0]).toLowerCase();

      // Validar escolha do usuário
      if (!this.choices.includes(userChoice)) {
        await this.sendMessage(context, 
          "❌ *Escolha inválida!*\n\n" +
          "Escolha uma das opções:\n" +
          "• `pedra` 🪨\n" +
          "• `papel` 📄\n" +
          "• `pano` ✂️"
        );
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🎲');

      // Escolha aleatória do bot
      const botChoice = this.choices[Math.floor(Math.random() * this.choices.length)];

      // Determinar resultado
      const result = this.determineWinner(userChoice, botChoice);

      // Simular suspense
      await this.sendMessage(context, 
        "🎲 *PPP - Pedra, Papel, Pano*\n\n" +
        "⏳ Processando jogada..."
      );

      await new Promise(resolve => setTimeout(resolve, 1500));

      // Enviar resultado
      await this.sendMessage(context, 
        "🎲 *RESULTADO DO JOGO*\n\n" +
        `👤 *Você:* ${this.emojis[userChoice as keyof typeof this.emojis]} ${userChoice.toUpperCase()}\n` +
        `🤖 *Bot:* ${this.emojis[botChoice as keyof typeof this.emojis]} ${botChoice.toUpperCase()}\n\n` +
        `🏆 *Resultado:* ${result}\n\n` +
        this.getResultMessage(result)
      );

      // Reação baseada no resultado
      if (result.includes('Venceu')) {
        await this.reactMessage(context, '🎉');
      } else if (result.includes('Perdeu')) {
        await this.reactMessage(context, '😢');
      } else {
        await this.reactMessage(context, '🤝');
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao jogar PPP');
    }
  }

  private determineWinner(userChoice: string, botChoice: string): string {
    if (userChoice === botChoice) {
      return "🤝 EMPATE!";
    }

    const winConditions: { [key: string]: string[] } = {
      pedra: ['pano'],
      papel: ['pedra'],
      pano: ['papel']
    };

    if (winConditions[userChoice].includes(botChoice)) {
      return "🎉 VOCÊ VENCEU!";
    } else {
      return "😢 VOCÊ PERDEU!";
    }
  }

  private getResultMessage(result: string): string {
    if (result.includes('Venceu')) {
      return "🎊 Parabéns! Você ganhou esta rodada!";
    } else if (result.includes('Perdeu')) {
      return "💪 Não desista! Tente novamente!";
    } else {
      return "🤝 Que coincidência! Joguem novamente!";
    }
  }
}
