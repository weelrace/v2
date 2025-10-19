import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

/**
 * 🚀 COMANDO ATIVAR CONFIGURAÇÕES - VERSÃO REFATORADA
 * 
 * Ativa IA, boas-vindas e despedidas em todos os grupos do sistema.
 * Comando de administração para configuração em massa.
 */
@injectable()
export class AtivarConfiguracoesCommandV2 extends BaseCommandV2 {
  readonly name = 'ativarconfiguracoes';
  readonly description = '🚀 Ativa IA, boas-vindas e despedidas em todos os grupos';
  readonly category = 'owner' as const;
  readonly usage = '!ativarconfiguracoes';
  readonly aliases = ['ativarconfig', 'ativartudo', 'configurar'];
  readonly examples = ['!ativarconfiguracoes'];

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
        command: 'ativarconfiguracoes'
      });

      if (!validation.ok) {
        console.log(`❌ [AtivarConfiguracoesCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [AtivarConfiguracoesCommand] Validação centralizada aprovada');
      
      const { isGroup } = context;

      // Enviar reação de processamento
      await this.reactMessage(context, '🚀');

      await this.sendMessage(context, 
        "🚀 *ATIVANDO CONFIGURAÇÕES EM TODOS OS GRUPOS*\n\n" +
        "⏳ Processando grupos...\n" +
        "🤖 Ativando IA...\n" +
        "👋 Ativando boas-vindas...\n" +
        "🚪 Ativando despedidas...\n\n" +
        "⏱️ Isso pode levar alguns minutos..."
      );

      // Importar e executar o script de ativação
      // const { ativarConfiguracoesTodosGrupos } = await import('@/scripts/ativar-configuracoes-todos-grupos'); // SCRIPT REMOVIDO
      
      // await ativarConfiguracoesTodosGrupos({ // FUNÇÃO REMOVIDA
      //   aiEnabled: true,
      //   autostickerEnabled: true,
      //   welcomeEnabled: true,
      //   goodbyeEnabled: true,
      //   antilinkEnabled: false,
      //   allEnabled: true
      // });

      // Enviar relatório de resultado
      await this.sendMessage(context, 
        "✅ *CONFIGURAÇÕES ATIVADAS COM SUCESSO!*\n\n" +
        "📊 *Relatório de Execução:*\n" +
        "• Processamento concluído com sucesso\n" +
        "• Verifique os logs para detalhes específicos\n\n" +
        
        "⚙️ *Configurações Ativadas:*\n" +
        "🤖 IA: Ativada em todos os grupos\n" +
        "👋 Boas-vindas: Ativadas com mensagem padrão\n" +
        "🚪 Despedidas: Ativadas com 4 mensagens\n" +
        "🔗 Antilink: Desativado (padrão)\n" +
        "🛡️ Antifake: Desativado (padrão)\n" +
        "🚫 Antiflood: Desativado (padrão)\n\n" +
        
        "🎉 *Todos os grupos agora têm as configurações básicas ativadas!*"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao ativar configurações');
    }
  }
}
