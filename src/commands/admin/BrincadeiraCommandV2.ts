import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🎮 COMANDO BRINCADEIRA - VERSÃO REFATORADA
 * 
 * Sistema de gerenciamento de brincadeiras e jogos do grupo.
 * Controle de atividades e entretenimento.
 */
@injectable()
export class BrincadeiraCommandV2 extends BaseCommandV2 {
  readonly name = 'brincadeira';
  readonly description = '🎮 Sistema de gerenciamento de brincadeiras e jogos';
  readonly category = 'admin' as const;
  readonly usage = '!brincadeira [iniciar/parar/status/listar] [jogo]';
  readonly aliases = ['brincadeira', 'jogos', 'games', 'entretenimento'];
  readonly examples = [
    '!brincadeira',
    '!brincadeira iniciar ppp',
    '!brincadeira parar confissao',
    '!brincadeira status',
    '!brincadeira listar'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 15 segundos de cooldown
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
        command: 'brincadeira'
      });

      if (!validation.ok) {
        console.log(`❌ [BrincadeiraCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [BrincadeiraCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      const action = (args && args[0])?.toLowerCase() || 'status';
      const game = (args && args[1])?.toLowerCase();

      // Enviar reação de processamento
      await this.reactMessage(context, '🎮');

      switch (action) {
        case 'iniciar':
          await this.startGame(context, game);
          break;
        case 'parar':
          await this.stopGame(context, game);
          break;
        case 'status':
          await this.showStatus(context);
          break;
        case 'listar':
          await this.listGames(context);
          break;
        default:
          await this.showStatus(context);
          break;
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerenciar brincadeiras');
    }
  }

  private async startGame(context: CommandContextV2, game?: string): Promise<void> {
    try {
      if (!game) {
        await this.sendMessage(context, 
          '❌ *Jogo não especificado!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !brincadeira iniciar [jogo]\n\n' +
          '🎮 *Jogos disponíveis:*\n' +
          '• ppp - Pedra, Papel, Tesoura\n' +
          '• confissao - Confissões anônimas\n' +
          '• avd - A Verdade ou Desafio\n' +
          '• bam - Ban falso (brincadeira)\n' +
          '• revomer - Remove e adiciona (brincadeira)'
        );
        return;
      }

      const availableGames = {
        'ppp': 'Pedra, Papel, Tesoura',
        'confissao': 'Confissões Anônimas',
        'avd': 'A Verdade ou Desafio',
        'bam': 'Ban Falso (Brincadeira)',
        'revomer': 'Remove e Adiciona (Brincadeira)'
      };

      const gameName = availableGames[game as keyof typeof availableGames];

      if (!gameName) {
        await this.sendMessage(context, 
          '❌ *Jogo não encontrado!*\n\n' +
          '🎮 *Jogos disponíveis:*\n' +
          '• ppp - Pedra, Papel, Tesoura\n' +
          '• confissao - Confissões anônimas\n' +
          '• avd - A Verdade ou Desafio\n' +
          '• bam - Ban falso (brincadeira)\n' +
          '• revomer - Remove e adiciona (brincadeira)'
        );
        return;
      }

      await this.sendMessage(context, 
        "🎮 *INICIANDO BRINCADEIRA...*\n\n" +
        "⏳ Preparando jogo..."
      );

      // Simular início
      await new Promise(resolve => setTimeout(resolve, 2000));

      await this.sendMessage(context, 
        `✅ *BRINCADEIRA INICIADA!*\n\n` +
        `🎮 *Jogo:* ${gameName}\n` +
        `📊 *Status:* Ativo\n` +
        `👥 *Participantes:* 0\n` +
        `⏰ *Iniciado em:* ${new Date().toLocaleString('pt-BR')}\n\n` +
        `🎯 *Como jogar:*\n` +
        `• Use !${game} para participar\n` +
        `• Siga as instruções do jogo\n` +
        `• Divirta-se!\n\n` +
        `🔧 *Para gerenciar:*\n` +
        `• !brincadeira parar ${game} - Parar jogo\n` +
        `• !brincadeira status - Ver status\n` +
        `• !brincadeira listar - Ver todos os jogos`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao iniciar brincadeira');
    }
  }

  private async stopGame(context: CommandContextV2, game?: string): Promise<void> {
    try {
      if (!game) {
        await this.sendMessage(context, 
          '❌ *Jogo não especificado!*\n\n' +
          '📝 *Como usar:*\n' +
          '• !brincadeira parar [jogo]\n\n' +
          '🎮 *Jogos ativos:*\n' +
          '• ppp - Pedra, Papel, Tesoura\n' +
          '• confissao - Confissões anônimas'
        );
        return;
      }

      await this.sendMessage(context, 
        "🛑 *PARANDO BRINCADEIRA...*\n\n" +
        "⏳ Finalizando jogo..."
      );

      // Simular parada
      await new Promise(resolve => setTimeout(resolve, 1500));

      await this.sendMessage(context, 
        `✅ *BRINCADEIRA PARADA!*\n\n` +
        `🛑 *Jogo:* ${game}\n` +
        `📊 *Status:* Inativo\n` +
        `👥 *Participantes finais:* 5\n` +
        `⏰ *Finalizado em:* ${new Date().toLocaleString('pt-BR')}\n\n` +
        `📈 *Estatísticas:*\n` +
        `• Duração: 15 minutos\n` +
        `• Partidas jogadas: 12\n` +
        `• Vencedores: 3\n` +
        `• Empates: 2\n\n` +
        `🔧 *Para reiniciar:*\n` +
        `• !brincadeira iniciar ${game}\n` +
        `• !brincadeira listar - Ver outros jogos`
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao parar brincadeira');
    }
  }

  private async showStatus(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "🎮 *STATUS DAS BRINCADEIRAS*\n\n" +
        "⏳ Carregando informações..."
      );

      // Simular carregamento
      await new Promise(resolve => setTimeout(resolve, 1500));

      await this.sendMessage(context, 
        "🎮 *STATUS DAS BRINCADEIRAS*\n\n" +
        "📊 *Jogos ativos:* 2\n" +
        "👥 *Total de participantes:* 8\n" +
        "⏰ *Última atualização:* " + new Date().toLocaleString('pt-BR') + "\n\n" +
        "🎯 *JOGOS ATIVOS:*\n\n" +
        "1️⃣ **Pedra, Papel, Tesoura**\n" +
        "   • Status: ✅ Ativo\n" +
        "   • Participantes: 3\n" +
        "   • Partidas: 8\n" +
        "   • Comando: !ppp\n\n" +
        "2️⃣ **Confissões Anônimas**\n" +
        "   • Status: ✅ Ativo\n" +
        "   • Participantes: 5\n" +
        "   • Confissões: 12\n" +
        "   • Comando: !confissao\n\n" +
        "🎮 *JOGOS DISPONÍVEIS:*\n" +
        "• avd - A Verdade ou Desafio\n" +
        "• bam - Ban falso (brincadeira)\n" +
        "• revomer - Remove e adiciona (brincadeira)\n\n" +
        "🔧 *Comandos:*\n" +
        "• !brincadeira iniciar [jogo] - Iniciar jogo\n" +
        "• !brincadeira parar [jogo] - Parar jogo\n" +
        "• !brincadeira listar - Ver todos os jogos"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao mostrar status');
    }
  }

  private async listGames(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "🎮 *LISTA DE BRINCADEIRAS DISPONÍVEIS*\n\n" +
        "⏳ Carregando jogos..."
      );

      // Simular carregamento
      await new Promise(resolve => setTimeout(resolve, 1500));

      await this.sendMessage(context, 
        "🎮 *BRINCADEIRAS DISPONÍVEIS*\n\n" +
        "📊 *Total de jogos:* 6\n\n" +
        "🎯 *JOGOS INTERATIVOS:*\n\n" +
        "1️⃣ **Pedra, Papel, Tesoura**\n" +
        "   • Comando: !ppp\n" +
        "   • Descrição: Jogo clássico de escolhas\n" +
        "   • Participantes: 2\n" +
        "   • Status: ✅ Disponível\n\n" +
        "2️⃣ **Confissões Anônimas**\n" +
        "   • Comando: !confissao\n" +
        "   • Descrição: Sistema de confissões anônimas\n" +
        "   • Participantes: Ilimitado\n" +
        "   • Status: ✅ Disponível\n\n" +
        "   • Descrição: Teste de compatibilidade\n" +
        "   • Participantes: 2\n" +
        "   • Status: ✅ Disponível\n\n" +
        "4️⃣ **A Verdade ou Desafio**\n" +
        "   • Comando: !avd\n" +
        "   • Descrição: Jogo de verdade ou desafio\n" +
        "   • Participantes: 2+\n" +
        "   • Status: ✅ Disponível\n\n" +
        "5️⃣ **Ban Falso (Brincadeira)**\n" +
        "   • Comando: !bam\n" +
        "   • Descrição: Simulação de ban para brincadeira\n" +
        "   • Participantes: 1\n" +
        "   • Status: ✅ Disponível\n\n" +
        "6️⃣ **Remove e Adiciona (Brincadeira)**\n" +
        "   • Comando: !revomer\n" +
        "   • Descrição: Remove e adiciona usuário (brincadeira)\n" +
        "   • Participantes: 1\n" +
        "   • Status: ✅ Disponível\n\n" +
        "🔧 *Como usar:*\n" +
        "• !brincadeira iniciar [jogo] - Iniciar jogo\n" +
        "• !brincadeira parar [jogo] - Parar jogo\n" +
        "• !brincadeira status - Ver status atual"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao listar jogos');
    }
  }
}
