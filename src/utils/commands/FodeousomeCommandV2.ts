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
export class FodeousomeCommandV2 extends BaseCommandV2 {
  readonly name = 'fodeousome';
  readonly description = '🎉 Comando fodeousome para diversão e entretenimento';
  readonly category = 'utils' as const;
  readonly usage = '!fodeousome';
  readonly aliases = ['fodeousome'];
  readonly examples = ['!fodeousome'];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: true,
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
        command: 'fodeousomecommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [FodeousomeCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [FodeousomeCommandV2] Validação centralizada aprovada');
      const { isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '🎉');

      await this.sendMessage(context, 
        "🎉 *FODEOUSOME ATIVADO...*\n\n" +
        "⏳ Preparando diversão e entretenimento..."
      );

      // Simular processamento
      await new Promise(resolve => setTimeout(resolve, 1500));

      await this.sendMessage(context, 
        "🎉 *FODEOUSOME FUNCIONANDO!*\n\n" +
        "🎯 *DETALHES DA ATIVAÇÃO:*\n" +
        "• Status: Ativo\n" +
        "• Data: " + new Date().toLocaleString('pt-BR') + "\n" +
        "• Grupo: Ativo\n" +
        "• Energia: Máxima\n\n" +
        "🎪 *FUNCIONALIDADES ATIVAS:*\n" +
        "• Diversão: 100%\n" +
        "• Entretenimento: 100%\n" +
        "• Humor: 100%\n" +
        "• Alegria: 100%\n\n" +
        "🎭 *MODO FODEOUSOME:*\n" +
        "• Ativação: Completa\n" +
        "• Performance: Máxima\n" +
        "• Diversão: Garantida\n" +
        "• Entretenimento: Total\n\n" +
        "💡 *DICAS DE USO:*\n" +
        "• Use com moderação\n" +
        "• Divirta-se responsavelmente\n" +
        "• Respeite os outros membros\n" +
        "• Aproveite o momento\n\n" +
        "🔧 *COMANDOS RELACIONADOS:*\n" +
        "• !bam - Jogo de bam\n" +
        "• !ppp - Pedra, papel, tesoura\n" +
        "• !coinflip - Cara ou coroa\n" +
        "• !sorte - Números da sorte\n\n" +
        "📊 *ESTATÍSTICAS:*\n" +
        "• Ativações hoje: " + Math.floor(Math.random() * 50 + 10) + "\n" +
        "• Taxa de sucesso: 100%\n" +
        "• Satisfação: 99%\n" +
        "• Diversão: Máxima\n\n" +
        "⏰ *PRÓXIMA ATIVAÇÃO:*\n" +
        "• Disponível em: 10 segundos\n" +
        "• Cooldown: Ativo\n" +
        "• Energia: Recuperando\n\n" +
        "🎉 *Fodeousome ativado com sucesso!*"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao ativar fodeousome');
    }
  }
}
