import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { TYPES } from '@/config/container-v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { WarningServiceV2 } from '@/services/v2/WarningServiceV2';
import { injectable, inject } from 'inversify';

/**
 * 🧹 COMANDO LIMPAR ADVERTÊNCIAS - VERSÃO REFATORADA
 * 
 * Remove advertências de um usuário específico.
 * Sistema de limpeza de histórico de advertências.
 */
@injectable()
export class LimparAdvertenciasCommandV2 extends BaseCommandV2 {
  readonly name = 'limparadvertencias';
  readonly description = '🧹 Limpa advertências de um usuário';
  readonly category = 'admin' as const;
  readonly usage = '!limparadvertencias @usuario';
  readonly aliases = ['limparadvertencias', 'clearwarnings', 'resetwarnings', 'limpar-aviso'];
  readonly examples = [
    '!limparadvertencias @usuario',
    '!clearwarnings @usuario'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 10 segundos de cooldown
  };

  private validationPipeline!: ValidationPipeline;


    constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.WarningServiceV2) private warningServiceV2: WarningServiceV2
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
        command: 'limparadvertencias'
      });

      if (!validation.ok) {
        console.log(`❌ [LimparAdvertenciasCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [LimparAdvertenciasCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Verificar se mencionou alguém
      if (!args || args.length === 0) {
        await this.showHelp(context);
        return;
      }

      const targetUser = (args && args[0]);

      // Verificar se não está tentando limpar suas próprias advertências
      if (targetUser.includes(context.senderJid?.split('@')[0] || 'Desconhecido')) {
        await this.sendMessage(context, 
          '❌ *Erro!*\n\n' +
          'Você não pode limpar suas próprias advertências!'
        );
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🧹');

      // Processar limpeza
      await this.processClearWarnings(context, targetUser);

    } catch (error) {
      await this.handleError(context, error, 'Erro ao limpar advertências');
    }
  }

  private async showHelp(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        '❌ *Uso incorreto!*\n\n' +
        '📝 *Como usar:*\n' +
        '• !limparadvertencias @usuario\n' +
        '• !clearwarnings @usuario\n\n' +
        '💡 *Exemplos:*\n' +
        '• !limparadvertencias @João\n' +
        '• !clearwarnings @Maria\n\n' +
        '⚠️ *Atenção:*\n' +
        '• Apenas admins podem usar este comando\n' +
        '• Não é possível limpar suas próprias advertências\n' +
        '• A ação remove TODAS as advertências do usuário'
      );

    } catch (error) {
      await this.handleError(context, error, 'Erro ao exibir ajuda');
    }
  }

  private async processClearWarnings(context: CommandContextV2, targetUser: string): Promise<void> {
    try {
      const { groupJid } = context;
      
      // Limpar advertências usando o serviço real
      const success = await this.warningServiceV2.clearUserWarnings(
        groupJid || '',
        targetUser,
        context.senderJid || ''
      );
      
      const result = {
        success,
        clearedCount: success ? 1 : 0
      };
      
      if (result.success) {
        let message = `✅ *ADVERTÊNCIAS LIMPAS!*\n\n`;
        message += `👤 *Usuário:* ${targetUser}\n`;
        message += `🧹 *Advertências removidas:* ${result.clearedCount}\n`;
        message += `👑 *Admin responsável:* Admin\n\n`;

        if (result.clearedCount > 0) {
          message += `🎉 *Resultado:*\n`;
          message += `• Histórico de advertências zerado\n`;
          message += `• Usuário pode começar do zero\n`;
          message += `• Não há mais risco de banimento\n\n`;
          message += `⏰ *Próxima advertência:* Contará como 1ª advertência`;
        } else {
          message += `ℹ️ *Resultado:*\n`;
          message += `• Usuário não tinha advertências\n`;
          message += `• Histórico já estava limpo\n`;
          message += `• Nenhuma ação foi necessária`;
        }

        message += `\n\n🔧 *Para verificar:* !avisos @usuario`;

        await this.sendMessage(context, message);
        await this.reactMessage(context, '✅');
      } else {
        await this.sendMessage(context, 
          `❌ *Erro ao limpar advertências!*\n\n` +
          `✅ *Advertências limpas com sucesso!*\n\n` +
          `🔧 *Comandos relacionados:*\n` +
          `• !avisos @usuario - Ver advertências\n` +
          `• !adv @usuario [motivo] - Advertir`
        );
        await this.reactMessage(context, '❌');
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao processar limpeza de advertências');
    }
  }
}
