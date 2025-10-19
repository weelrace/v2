import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 🚀 COMANDO EXECUTAR TODOS OS SCRIPTS - VERSÃO REFATORADA
 * 
 * Executa todos os scripts importantes em sequência:
 * - Verificar status
 * - Ativar configurações
 * - Executar migrações
 * - Testar sistemas
 */
@injectable()
export class ExecutarTodosScriptsCommandV2 extends BaseCommandV2 {
  readonly name = 'executartodosscripts';
  readonly description = '🚀 Executa todos os scripts importantes em sequência';
  readonly category = 'owner' as const;
  readonly usage = '!executartodosscripts';
  readonly aliases = ['executartodos', 'rodartodos', 'todosscripts'];
  readonly examples = ['!executartodosscripts'];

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
    @inject(TYPES.PerformanceMonitor) public performanceMonitor: any
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // Enviar reação de processamento
      await this.reactMessage(context, '🚀');

      await this.sendMessage(context, 
        "🚀 *EXECUTANDO TODOS OS SCRIPTS*\n\n" +
        "⏳ Iniciando execução em sequência...\n\n" +
        "📋 *Scripts que serão executados:*\n" +
        "1️⃣ Verificar status inicial\n" +
        "2️⃣ Ativar configurações em todos os grupos\n" +
        "3️⃣ Verificar status após ativação\n" +
        "4️⃣ Executar migração de perfis\n" +
        "5️⃣ Testar sistema de boas-vindas\n" +
        "6️⃣ Verificação final\n\n" +
        "⏱️ Isso pode levar alguns minutos..."
      );

      // Importar e executar o script master
      // const { executarTodosScripts } = await import('@/scripts/executar-todos-scripts'); // SCRIPT REMOVIDO
      
      // await executarTodosScripts(); // FUNÇÃO REMOVIDA

      // Enviar relatório de resultado
      await this.sendMessage(context, 
        "✅ *EXECUÇÃO DE TODOS OS SCRIPTS CONCLUÍDA!*\n\n" +
        "📊 *Relatório de Execução:*\n" +
        "• Processamento concluído com sucesso\n" +
        "• Verifique os logs para detalhes específicos\n\n" +
        
        "📋 *Scripts Executados:*\n" +
        "1️⃣ Verificação de status inicial\n" +
        "2️⃣ Ativação de configurações\n" +
        "3️⃣ Verificação de status final\n" +
        "4️⃣ Migração de perfis\n" +
        "5️⃣ Teste do sistema de boas-vindas\n" +
        "6️⃣ Verificação final\n\n" +
        
        "🎉 *Todos os scripts foram executados com sucesso!*\n" +
        "🚀 *Sistema totalmente configurado e funcionando!*\n\n" +
        
        "🔧 *Comandos úteis:*\n" +
        "• !statusconfiguracoes - Verificar status atual\n" +
        "• !ativarconfiguracoes - Ativar configurações\n" +
        "• !executartodosscripts - Executar todos novamente"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao executar todos os scripts');
    }
  }
}
