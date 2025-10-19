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
export class SorteCommandV2 extends BaseCommandV2 {
  readonly name = 'sorte';
  readonly description = '🍀 Sistema de sorte com números da sorte e previsões';
  readonly category = 'utils' as const;
  readonly usage = '!sorte';
  readonly aliases = ['lucky', 'fortuna'];
  readonly examples = ['!sorte'];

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
        command: 'sortecommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [SorteCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [SorteCommandV2] Validação centralizada aprovada');
      await this.reactMessage(context, '🍀');

      await this.sendMessage(context, 
        "🍀 *ANALISANDO SUA SORTE...*\n\n" +
        "⏳ Consultando as estrelas e o destino..."
      );

      // Simular análise
      await new Promise(resolve => setTimeout(resolve, 3000));

      const luckyNumbers = Array.from({ length: 6 }, () => Math.floor(Math.random() * 60 + 1));
      const luckyColor = ['Vermelho', 'Azul', 'Verde', 'Amarelo', 'Roxo', 'Laranja'][Math.floor(Math.random() * 6)];
      const luckyDay = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'][Math.floor(Math.random() * 7)];
      const luckyTime = Math.floor(Math.random() * 24) + ':00';

      await this.sendMessage(context, 
        "🍀 *ANÁLISE DE SORTE COMPLETA*\n\n" +
        "👤 *Analisado:* @usuario\n" +
        "📅 *Data:* " + new Date().toLocaleString('pt-BR') + "\n\n" +
        "🔢 *NÚMEROS DA SORTE:*\n" +
        "• " + luckyNumbers.join(' - ') + "\n" +
        "• Número principal: " + luckyNumbers[0] + "\n" +
        "• Número secundário: " + luckyNumbers[1] + "\n\n" +
        "🎨 *COR DA SORTE:*\n" +
        "• Cor: " + luckyColor + "\n" +
        "• Energia: " + (Math.random() * 100).toFixed(0) + "%\n" +
        "• Influência: " + (Math.random() * 100).toFixed(0) + "%\n\n" +
        "📅 *DIA DA SORTE:*\n" +
        "• Dia: " + luckyDay + "\n" +
        "• Horário: " + luckyTime + "\n" +
        "• Atividade: " + (Math.random() * 100).toFixed(0) + "%\n\n" +
        "🌟 *NÍVEL DE SORTE:*\n" +
        "• Sorte geral: " + (Math.random() * 100).toFixed(0) + "%\n" +
        "• Sorte no amor: " + (Math.random() * 100).toFixed(0) + "%\n" +
        "• Sorte no trabalho: " + (Math.random() * 100).toFixed(0) + "%\n" +
        "• Sorte financeira: " + (Math.random() * 100).toFixed(0) + "%\n\n" +
        "🔮 *PREVISÕES:*\n" +
        "• Hoje: " + (Math.random() * 100).toFixed(0) + "% de sorte\n" +
        "• Esta semana: " + (Math.random() * 100).toFixed(0) + "% de sorte\n" +
        "• Este mês: " + (Math.random() * 100).toFixed(0) + "% de sorte\n" +
        "• Este ano: " + (Math.random() * 100).toFixed(0) + "% de sorte\n\n" +
        "💎 *ELEMENTOS DA SORTE:*\n" +
        "• Pedra da sorte: " + ['Quartzo', 'Ametista', 'Citrino', 'Turmalina', 'Topázio'][Math.floor(Math.random() * 5)] + "\n" +
        "• Símbolo: " + ['Trevo', 'Ferradura', 'Coração', 'Estrela', 'Lua'][Math.floor(Math.random() * 5)] + "\n" +
        "• Animal: " + ['Gato', 'Cachorro', 'Pássaro', 'Borboleta', 'Libélula'][Math.floor(Math.random() * 5)] + "\n" +
        "• Planta: " + ['Trevo', 'Manjericão', 'Alecrim', 'Lavanda', 'Hortelã'][Math.floor(Math.random() * 5)] + "\n\n" +
        "🎯 *DICAS PARA AUMENTAR A SORTE:*\n" +
        "• Use a cor " + luckyColor + " hoje\n" +
        "• Ative-se mais nas " + luckyTime + "\n" +
        "• Seja positivo e otimista\n" +
        "• Ajude outras pessoas\n\n" +
        "⏰ *PRÓXIMA ANÁLISE:*\n" +
        "• Disponível em: 30 segundos\n" +
        "• Cooldown: Ativo\n" +
        "• Energia: Recuperando\n\n" +
        "🍀 *Que a sorte esteja sempre com você!*"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao analisar sorte');
    }
  }
}
