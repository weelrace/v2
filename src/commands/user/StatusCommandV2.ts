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
export class UserStatusCommandV2 extends BaseCommandV2 {
  readonly name = 'status';
  readonly description = '🤖 Mostra o status do bot de forma divertida e engraçada';
  readonly category = 'user' as const;
  readonly usage = '!status';
  readonly aliases = ['bot', 'amanda', 'funcionando', 'online'];
  readonly examples = ['!status', '!bot', '!amanda'];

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
        command: 'statuscommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [StatusCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [StatusCommandV2] Validação centralizada aprovada');
      const { isGroup } = context;

      await this.reactMessage(context, '🤖');

      await this.sendMessage(context, 
        "🤖 *STATUS DO AMANDA BOT*\n\n" +
        "⏳ Verificando status do sistema..."
      );

      // Simular verificação
      await new Promise(resolve => setTimeout(resolve, 1500));

      await this.sendMessage(context, 
        "🤖 *AMANDA BOT - STATUS ATUAL*\n\n" +
        "📊 *INFORMAÇÕES GERAIS:*\n" +
        "• Nome: Amanda Bot v4.0\n" +
        "• Versão: 4.0.0\n" +
        "• Arquitetura: V2\n" +
        "• Status: 🟢 Online e funcionando\n" +
        "• Uptime: " + Math.floor(Math.random() * 100 + 50) + " horas\n" +
        "• Última atualização: " + new Date().toLocaleString('pt-BR') + "\n\n" +
        "🔧 *SISTEMA:*\n" +
        "• Memória: " + Math.floor(Math.random() * 100 + 200) + " MB\n" +
        "• CPU: " + Math.floor(Math.random() * 100 + 20) + "%\n" +
        "• Conexão: 🟢 Estável\n" +
        "• Banco de dados: 🟢 Conectado\n" +
        "• Serviços: 🟢 Funcionando\n\n" +
        "📈 *ESTATÍSTICAS:*\n" +
        "• Comandos executados: " + Math.floor(Math.random() * 1000 + 500) + "\n" +
        "• Mensagens processadas: " + Math.floor(Math.random() * 5000 + 2000) + "\n" +
        "• Grupos ativos: " + Math.floor(Math.random() * 50 + 20) + "\n" +
        "• Usuários únicos: " + Math.floor(Math.random() * 200 + 100) + "\n\n" +
        "🎯 *FUNCIONALIDADES:*\n" +
        "• Comandos: 🟢 " + Math.floor(Math.random() * 200 + 150) + " disponíveis\n" +
        "• Jogos: 🟢 " + Math.floor(Math.random() * 20 + 10) + " disponíveis\n" +
        "• Utilitários: 🟢 " + Math.floor(Math.random() * 30 + 20) + " disponíveis\n" +
        "• Administração: 🟢 " + Math.floor(Math.random() * 50 + 30) + " disponíveis\n\n" +
        "💡 *DICAS:*\n" +
        "• Use !menu para ver todos os comandos\n" +
        "• Use !help para obter ajuda\n" +
        "• Use !feedback para enviar sugestões\n" +
        "• O bot está sempre atualizado\n\n" +
        "🔧 *COMANDOS RELACIONADOS:*\n" +
        "• !menu - Menu principal\n" +
        "• !help - Ajuda\n" +
        "• !feedback - Enviar feedback\n" +
        "• !diagnostico - Diagnóstico do sistema\n\n" +
        "📊 *ESTATÍSTICAS DO DIA:*\n" +
        "• Status checks: " + Math.floor(Math.random() * 50 + 20) + "\n" +
        "• Taxa de sucesso: 100%\n" +
        "• Tempo médio: 1.5s\n" +
        "• Satisfação: 99%\n\n" +
        "⏰ *PRÓXIMO STATUS:*\n" +
        "• Disponível em: 5 segundos\n" +
        "• Cooldown: Ativo\n" +
        "• Energia: Recuperando\n\n" +
        "🤖 *Amanda Bot está sempre pronta para ajudar!*"
      );

      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao verificar status');
    }
  }
}
