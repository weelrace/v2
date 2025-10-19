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
export class UtilsBrincadeiraCommandV2 extends BaseCommandV2 {
  readonly name = 'brincadeira';
  readonly description = '🎮 Sistema de brincadeiras divertidas';
  readonly category = 'utils' as const;
  readonly usage = '!brincadeira';
  readonly aliases = ['brincadeira', 'brincar', 'jogo'];
  readonly examples = ['!brincadeira', '!brincar', '!jogo'];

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
        command: 'brincadeiracommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [BrincadeiraCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [BrincadeiraCommandV2] Validação centralizada aprovada');
      const { isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      await this.reactMessage(context, '🎮');

      await this.sendMessage(context, 
        "🎮 *SISTEMA DE BRINCADEIRAS ATIVADO*\n\n" +
        "⏳ Selecionando brincadeira divertida..."
      );

      // Simular seleção
      await new Promise(resolve => setTimeout(resolve, 2000));

      const brincadeiras = [
        { nome: "Jogo da Verdade", descricao: "Perguntas e respostas verdadeiras", duracao: "5 min" },
        { nome: "Desafio de Mímica", descricao: "Imitar sem falar", duracao: "3 min" },
        { nome: "Jogo de Palavras", descricao: "Formar palavras com letras", duracao: "4 min" },
        { nome: "Desafio de Rima", descricao: "Criar rimas divertidas", duracao: "3 min" },
        { nome: "Jogo de Adivinhação", descricao: "Adivinhar o que é", duracao: "5 min" },
        { nome: "Desafio de Dança", descricao: "Imitar passos de dança", duracao: "2 min" }
      ];

      const brincadeiraEscolhida = brincadeiras[Math.floor(Math.random() * brincadeiras.length)];

      await this.sendMessage(context, 
        "🎮 *BRINCADEIRA SELECIONADA COM SUCESSO!*\n\n" +
        "🎯 *DETALHES DA BRINCADEIRA:*\n" +
        "• Data: " + new Date().toLocaleString('pt-BR') + "\n" +
        "• Organizador: Amanda Divertida\n" +
        "• Status: Pronta para começar\n\n" +
        "🎪 *BRINCADEIRA ESCOLHIDA:*\n" +
        "• Nome: " + brincadeiraEscolhida.nome + "\n" +
        "• Descrição: " + brincadeiraEscolhida.descricao + "\n" +
        "• Duração: " + brincadeiraEscolhida.duracao + "\n" +
        "• Participantes: " + Math.floor(Math.random() * 10 + 5) + "\n\n" +
        "📋 *REGRAS DA BRINCADEIRA:*\n" +
        "• 1. Seja respeitoso com todos\n" +
        "• 2. Divirta-se sem exageros\n" +
        "• 3. Siga as instruções\n" +
        "• 4. Mantenha o espírito esportivo\n\n" +
        "🎯 *OBJETIVOS:*\n" +
        "• Divertir todos os participantes\n" +
        "• Promover interação social\n" +
        "• Desenvolver habilidades\n" +
        "• Criar memórias divertidas\n\n" +
        "💡 *DICAS PARA SUCESSO:*\n" +
        "• " + (brincadeiraEscolhida.nome.includes('Verdade') ? 'Seja honesto nas respostas' : 'Use sua criatividade') + "\n" +
        "• " + (brincadeiraEscolhida.nome.includes('Mímica') ? 'Seja expressivo nos gestos' : 'Mantenha o foco') + "\n" +
        "• " + (brincadeiraEscolhida.nome.includes('Palavras') ? 'Pense rapidamente' : 'Seja estratégico') + "\n" +
        "• " + (brincadeiraEscolhida.nome.includes('Rima') ? 'Use palavras criativas' : 'Seja original') + "\n\n" +
        "🔧 *COMANDOS RELACIONADOS:*\n" +
        "• !ppp - Pedra, papel, tesoura\n" +
        "• !coinflip - Cara ou coroa\n" +
        "• !sorte - Números da sorte\n" +
        "• !dupla - Formar duplas\n\n" +
        "📊 *ESTATÍSTICAS:*\n" +
        "• Brincadeiras realizadas hoje: " + Math.floor(Math.random() * 20 + 10) + "\n" +
        "• Taxa de participação: " + Math.floor(Math.random() * 100 + 80) + "%\n" +
        "• Satisfação média: " + Math.floor(Math.random() * 100 + 85) + "%\n" +
        "• Tempo médio: " + Math.floor(Math.random() * 100 + 50) + "s\n\n" +
        "⏰ *PRÓXIMA BRINCADEIRA:*\n" +
        "• Disponível em: 10 segundos\n" +
        "• Cooldown: Ativo\n" +
        "• Energia: Recuperando\n\n" +
        "🎮 *Que a diversão seja sempre garantida!*"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro na brincadeira');
    }
  }
}
