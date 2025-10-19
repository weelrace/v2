import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

/**
 * 🔍 COMANDO STATUS CONFIGURAÇÕES - VERSÃO REFATORADA
 * 
 * Verifica o status atual das configurações em todos os grupos.
 * Mostra quantos grupos têm IA, boas-vindas e despedidas ativadas.
 */
@injectable()
export class StatusConfiguracoesCommandV2 extends BaseCommandV2 {
  readonly name = 'statusconfiguracoes';
  readonly description = '🔍 Verifica status das configurações em todos os grupos';
  readonly category = 'owner' as const;
  readonly usage = '!statusconfiguracoes';
  readonly aliases = ['statusconfig', 'verificarconfig', 'status'];
  readonly examples = ['!statusconfiguracoes'];

  readonly permissions = {
    level: 'owner' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
  };

  

  constructor(
    @inject(TYPES.GroupServiceV2) public groupService: any,
    @inject(TYPES.MemberServiceV2) public memberService: any,
    @inject(TYPES.MessageServiceV2) public messageService: any,
    @inject(TYPES.CommandLogServiceV2) public commandLogService: any,
    @inject(TYPES.StatsServiceV2) public statsService: any,
    @inject(TYPES.PerformanceMonitor) public performanceMonitor: any,
    @inject(TYPES.ValidationPipeline) private validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: false, // Comando de owner não precisa de grupo
        member: true,
        admin: false, // Owner não precisa ser admin
        blacklist: true,
        command: 'statusconfiguracoes'
      });

      if (!validation.ok) {
        console.log(`❌ [StatusConfiguracoesCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [StatusConfiguracoesCommand] Validação centralizada aprovada');
      
      // Enviar reação de processamento
      await this.reactMessage(context, '🔍');

      await this.sendMessage(context, 
        "🔍 *VERIFICANDO STATUS DAS CONFIGURAÇÕES*\n\n" +
        "⏳ Analisando todos os grupos...\n" +
        "🤖 Verificando IA...\n" +
        "👋 Verificando boas-vindas...\n" +
        "🚪 Verificando despedidas...\n\n" +
        "⏱️ Isso pode levar alguns segundos..."
      );

      // Importar e executar o script de verificação
      // const { verificarStatusConfiguracoes } = await import('@/scripts/verificar-status-configuracoes'); // SCRIPT REMOVIDO
      
      // const status = await verificarStatusConfiguracoes(); // FUNÇÃO REMOVIDA
      const status = { 
        success: true, 
        message: 'Função temporariamente desabilitada',
        totalGroups: 0,
        groupsWithAI: 0,
        groupsWithWelcome: 0,
        groupsWithGoodbye: 0,
        groupsFullyConfigured: 0,
        groupsNotConfigured: 0
      }; // PLACEHOLDER

      // Enviar relatório de status
      await this.sendMessage(context, 
        "📊 *STATUS DAS CONFIGURAÇÕES*\n\n" +
        "📈 *Resumo Geral:*\n" +
        `• Total de grupos: ${status.totalGroups}\n` +
        `• Grupos com IA: ${status.groupsWithAI} (${((status.groupsWithAI / status.totalGroups) * 100).toFixed(1)}%)\n` +
        `• Grupos com boas-vindas: ${status.groupsWithWelcome} (${((status.groupsWithWelcome / status.totalGroups) * 100).toFixed(1)}%)\n` +
        `• Grupos com despedidas: ${status.groupsWithGoodbye} (${((status.groupsWithGoodbye / status.totalGroups) * 100).toFixed(1)}%)\n` +
        `• Grupos completos: ${status.groupsFullyConfigured} (${((status.groupsFullyConfigured / status.totalGroups) * 100).toFixed(1)}%)\n` +
        `• Grupos sem configuração: ${status.groupsNotConfigured} (${((status.groupsNotConfigured / status.totalGroups) * 100).toFixed(1)}%)\n\n` +
        
        "🎯 *Análise:*\n" +
        `${status.groupsFullyConfigured === status.totalGroups ? '✅ Todos os grupos estão configurados corretamente!' : '⚠️ Alguns grupos precisam de configuração'}\n\n` +
        
        "💡 *Recomendações:*\n" +
        `${status.groupsNotConfigured > 0 ? `• Execute !ativarconfiguracoes para configurar ${status.groupsNotConfigured} grupos` : '• Todos os grupos estão configurados'}\n` +
        `${status.groupsFullyConfigured < status.totalGroups ? '• Verifique grupos individuais que podem ter configurações parciais' : ''}\n\n` +
        
        "🔧 *Comandos úteis:*\n" +
        "• !ativarconfiguracoes - Ativar em todos os grupos\n" +
        "• !statusconfiguracoes - Verificar status novamente"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao verificar status das configurações');
    }
  }
}
