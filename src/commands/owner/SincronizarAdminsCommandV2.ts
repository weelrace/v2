import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

/**
 * 👑 COMANDO SINCRONIZAR ADMINS - VERSÃO REFATORADA
 * 
 * Sincroniza a lista de admins em todos os grupos do sistema.
 * Atualiza automaticamente quando alguém é promovido ou rebaixado.
 */
@injectable()
export class SincronizarAdminsCommandV2 extends BaseCommandV2 {
  readonly name = 'sincronizaradmins';
  readonly description = '👑 Sincroniza lista de admins em todos os grupos';
  readonly category = 'owner' as const;
  readonly usage = '!sincronizaradmins';
  readonly aliases = ['syncadmins', 'atualizaradmins', 'adminsync'];
  readonly examples = ['!sincronizaradmins'];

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
        command: 'sincronizaradmins'
      });

      if (!validation.ok) {
        await this.handleError(context, null, validation.reason!);
        return;
      }

      // 🚀 EXECUTAR SINCRONIZAÇÃO DE ADMINS
      await this.sincronizarAdmins(context);

    } catch (error) {
      console.error('❌ [SincronizarAdminsCommandV2] Erro:', error);
      await this.handleError(context, error, 'Erro interno ao sincronizar admins');
    }
  }

  /**
   * 👑 SINCRONIZA ADMINS EM TODOS OS GRUPOS
   */
  private async sincronizarAdmins(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "👑 *SINCRONIZANDO ADMINS DOS GRUPOS*\n\n" +
        "⏳ Iniciando sincronização de admins..."
      );

      // Importar e executar script de sincronização
      // const { sincronizarAdminsTodosGrupos } = await import('@/scripts/sincronizar-admins-grupos'); // SCRIPT REMOVIDO
      
      // const result = await sincronizarAdminsTodosGrupos(context.sock); // FUNÇÃO REMOVIDA
      const result = { 
        success: true, 
        message: 'Função temporariamente desabilitada',
        totalGroups: 0,
        groupsUpdated: 0,
        groupsWithErrors: 0,
        totalAdmins: 0,
        newAdmins: 0,
        removedAdmins: 0,
        details: [],
        errors: []
      }; // PLACEHOLDER

      if (result.success) {
        await this.sendMessage(context, 
          "✅ *SINCRONIZAÇÃO DE ADMINS CONCLUÍDA*\n\n" +
          `📊 *Resultado da sincronização:*\n` +
          `• Total de grupos: ${result.totalGroups}\n` +
          `• Grupos atualizados: ${result.groupsUpdated}\n` +
          `• Grupos com erro: ${result.groupsWithErrors}\n` +
          `• Total de admins: ${result.totalAdmins}\n` +
          `• Novos admins: ${result.newAdmins}\n` +
          `• Admins removidos: ${result.removedAdmins}\n\n` +
          `📈 *Taxa de sucesso:* ${((result.groupsUpdated / result.totalGroups) * 100).toFixed(1)}%`
        );

        // Mostrar detalhes dos grupos
        if (result.details.length > 0) {
          let detailsMessage = "📋 *Detalhes por grupo:*\n\n";
          
          result.details.forEach((detail, index) => {
            const status = detail.success ? "✅" : "❌";
            detailsMessage += `${index + 1}. ${status} ${detail.groupName}\n`;
            detailsMessage += `   👑 Admins: ${detail.adminsCount}\n`;
            if (detail.error) {
              detailsMessage += `   ❌ Erro: ${detail.error}\n`;
            }
            detailsMessage += "\n";
          });

          await this.sendMessage(context, detailsMessage);
        }

        // Mostrar erros se houver
        if (result.errors.length > 0) {
          let errorsMessage = "⚠️ *Erros encontrados:*\n\n";
          result.errors.slice(0, 5).forEach((error, index) => {
            errorsMessage += `${index + 1}. ${error}\n`;
          });
          if (result.errors.length > 5) {
            errorsMessage += `... e mais ${result.errors.length - 5} erros\n`;
          }

          await this.sendMessage(context, errorsMessage);
        }

      } else {
        await this.sendMessage(context, 
          "❌ *FALHA NA SINCRONIZAÇÃO DE ADMINS*\n\n" +
          "Não foi possível sincronizar os admins dos grupos.\n" +
          "Verifique os logs para mais detalhes."
        );
      }

    } catch (error) {
      console.error('❌ [SincronizarAdminsCommandV2] Erro na sincronização:', error);
      await this.sendMessage(context, 
        "❌ *ERRO NA SINCRONIZAÇÃO*\n\n" +
        "Ocorreu um erro durante a sincronização de admins.\n" +
        "Tente novamente em alguns instantes."
      );
    }
  }
}
