/**
 * 💾 COMANDO BACKUP - VERSÃO REFATORADA
 * 
 * Comando para gerenciar backups do sistema,
 * incluindo criação, restauração e listagem de backups.
 */

import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { BackupService } from '@/backup/BackupService';

@injectable()
export class BackupCommandV2 extends BaseCommandV2 {
  readonly name = 'backup';
  readonly description = '💾 Gerencia backups do sistema (criar, restaurar, listar)';
  readonly category = 'owner' as const;
  readonly usage = '!backup [criar|restaurar|listar|status] [backup_id]';
  readonly aliases = ['backup', 'backupdata', 'dados'];
  readonly examples = [
    '!backup criar',
    '!backup listar',
    '!backup restaurar backup_1234567890_abc123',
    '!backup status'
  ];

  readonly permissions = {
    level: 'owner' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
  };

  private validationPipeline!: ValidationPipeline;
  private backupService: BackupService;

  constructor(
    @inject(TYPES.GroupServiceV2) public groupService: any,
    @inject(TYPES.MemberServiceV2) public memberService: any,
    @inject(TYPES.MessageServiceV2) public messageService: any,
    @inject(TYPES.CommandLogServiceV2) public commandLogService: any,
    @inject(TYPES.StatsServiceV2) public statsService: any,
    @inject(TYPES.PerformanceMonitor) public performanceMonitor: any,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline,
    @inject(TYPES.BackupService) backupService: BackupService
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
    this.backupService = backupService;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: false, // Comando de owner não precisa de grupo
        member: true,
        admin: false, // Owner não precisa ser admin
        blacklist: true,
        command: 'backup'
      });

      if (!validation.ok) {
        console.log(`❌ [BackupCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [BackupCommand] Validação centralizada aprovada');
      
      // Enviar reação de processamento
      await this.reactMessage(context, '💾');

      // Analisar argumentos
      const args = context.args || [];
      const action = args[0]?.toLowerCase();

      switch (action) {
        case 'criar':
        case 'create':
          await this.handleCreateBackup(context);
          break;
        case 'restaurar':
        case 'restore':
          await this.handleRestoreBackup(context, args[1]);
          break;
        case 'listar':
        case 'list':
          await this.handleListBackups(context);
          break;
        case 'status':
          await this.handleBackupStatus(context);
          break;
        default:
          await this.showHelp(context);
          break;
      }

    } catch (error) {
      console.error('❌ [BackupCommand] Erro ao executar comando:', error);
      await this.handleError(context, error, 'Erro interno ao executar comando de backup');
    }
  }

  /**
   * Cria um novo backup
   */
  private async handleCreateBackup(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, '💾 *CRIANDO BACKUP DO SISTEMA*\n\n⏳ Iniciando processo de backup...\n📊 Coletando dados...\n🗜️ Comprimindo arquivos...');

      const backupInfo = await this.backupService.createBackup();

      if (backupInfo.status === 'success') {
        const sizeMB = Math.round(backupInfo.size / 1024 / 1024);
        const duration = Math.round(backupInfo.duration / 1000);

        await this.sendMessage(context, 
          `✅ *BACKUP CRIADO COM SUCESSO*\n\n` +
          `🆔 **ID:** \`${backupInfo.id}\`\n` +
          `📅 **Data:** ${backupInfo.timestamp.toLocaleString('pt-BR')}\n` +
          `📊 **Tamanho:** ${sizeMB} MB\n` +
          `⏱️ **Duração:** ${duration}s\n` +
          `📁 **Coleções:** ${backupInfo.collections.length}\n\n` +
          `💾 Backup salvo com sucesso!`
        );
      } else {
        await this.sendMessage(context, 
          `❌ *ERRO AO CRIAR BACKUP*\n\n` +
          `🆔 **ID:** \`${backupInfo.id}\`\n` +
          `❌ **Erro:** ${backupInfo.error}\n` +
          `⏱️ **Duração:** ${Math.round(backupInfo.duration / 1000)}s\n\n` +
          `Verifique os logs para mais detalhes.`
        );
      }
    } catch (error) {
      await this.sendMessage(context, `❌ Erro ao criar backup: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Restaura um backup
   */
  private async handleRestoreBackup(context: CommandContextV2, backupId?: string): Promise<void> {
    if (!backupId) {
      await this.sendMessage(context, 
        '❌ *BACKUP ID NECESSÁRIO*\n\n' +
        'Use: `!backup restaurar <backup_id>`\n' +
        'Para listar backups: `!backup listar`'
      );
      return;
    }

    try {
      await this.sendMessage(context, 
        `🔄 *RESTAURANDO BACKUP*\n\n` +
        `🆔 **ID:** \`${backupId}\`\n` +
        `⏳ Iniciando restauração...\n` +
        `⚠️ **ATENÇÃO:** Esta operação irá sobrescrever os dados atuais!`
      );

      const success = await this.backupService.restoreBackup(backupId);

      if (success) {
        await this.sendMessage(context, 
          `✅ *BACKUP RESTAURADO COM SUCESSO*\n\n` +
          `🆔 **ID:** \`${backupId}\`\n` +
          `📅 **Data:** ${new Date().toLocaleString('pt-BR')}\n\n` +
          `🔄 Dados restaurados com sucesso!`
        );
      } else {
        await this.sendMessage(context, 
          `❌ *ERRO AO RESTAURAR BACKUP*\n\n` +
          `🆔 **ID:** \`${backupId}\`\n` +
          `❌ **Erro:** Falha na restauração\n\n` +
          `Verifique se o backup existe e tente novamente.`
        );
      }
    } catch (error) {
      await this.sendMessage(context, `❌ Erro ao restaurar backup: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Lista todos os backups
   */
  private async handleListBackups(context: CommandContextV2): Promise<void> {
    try {
      const backups = await this.backupService.listBackups();

      if (backups.length === 0) {
        await this.sendMessage(context, '📭 *NENHUM BACKUP ENCONTRADO*\n\nNão há backups disponíveis.');
        return;
      }

      let message = '📋 *LISTA DE BACKUPS*\n\n';
      
      backups.slice(0, 10).forEach((backup, index) => {
        const sizeMB = Math.round(backup.size / 1024 / 1024);
        const date = backup.timestamp.toLocaleString('pt-BR');
        
        message += `${index + 1}. **${backup.id}**\n`;
        message += `   📅 ${date}\n`;
        message += `   📊 ${sizeMB} MB\n`;
        message += `   📁 ${backup.collections.length} coleções\n\n`;
      });

      if (backups.length > 10) {
        message += `... e mais ${backups.length - 10} backups`;
      }

      await this.sendMessage(context, message);
    } catch (error) {
      await this.sendMessage(context, `❌ Erro ao listar backups: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Mostra status do serviço de backup
   */
  private async handleBackupStatus(context: CommandContextV2): Promise<void> {
    try {
      const stats = this.backupService.getBackupStats();
      
      const status = stats.isRunning ? '🟢 Ativo' : '🔴 Inativo';
      const lastBackup = stats.lastBackup 
        ? `📅 ${stats.lastBackup.timestamp.toLocaleString('pt-BR')}`
        : '❌ Nenhum backup';
      const nextBackup = stats.nextBackup 
        ? `⏰ ${stats.nextBackup.toLocaleString('pt-BR')}`
        : '❌ Não agendado';

      await this.sendMessage(context, 
        `📊 *STATUS DO SERVIÇO DE BACKUP*\n\n` +
        `🔄 **Status:** ${status}\n` +
        `📈 **Total de backups:** ${stats.totalBackups}\n` +
        `📅 **Último backup:** ${lastBackup}\n` +
        `⏰ **Próximo backup:** ${nextBackup}\n\n` +
        `💾 Sistema de backup funcionando normalmente!`
      );
    } catch (error) {
      await this.sendMessage(context, `❌ Erro ao obter status: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Mostra ajuda do comando
   */
  private async showHelp(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context, 
      '💾 *COMANDO DE BACKUP*\n\n' +
      '**Uso:** `!backup [ação] [parâmetros]`\n\n' +
      '**Ações disponíveis:**\n' +
      '• `criar` - Cria um novo backup\n' +
      '• `listar` - Lista todos os backups\n' +
      '• `restaurar <id>` - Restaura um backup\n' +
      '• `status` - Mostra status do serviço\n\n' +
      '**Exemplos:**\n' +
      '• `!backup criar`\n' +
      '• `!backup listar`\n' +
      '• `!backup restaurar backup_1234567890_abc123`\n' +
      '• `!backup status`'
    );
  }
}