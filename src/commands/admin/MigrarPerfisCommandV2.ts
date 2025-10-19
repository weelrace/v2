import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { existsSync } from 'fs';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🔄 COMANDO MIGRAR PERFIS - VERSÃO REFATORADA
 * 
 * Comando para migrar perfis da estrutura antiga para a nova estrutura.
 * Converte dados de raw.caption para raw.profile.bio.
 */

@injectable()
export class MigrarPerfisCommandV2 extends BaseCommandV2 {
  readonly name = 'migrarperfis'
  readonly description = 'Migra perfis da estrutura antiga para a nova estrutura';
  readonly category = 'admin' as const;
  readonly usage = '!migrarperfis';
  readonly aliases = ['migrarperfil', 'migrar', 'migrate'];
  readonly examples = [
    '!migrarperfis - Migra todos os perfis para nova estrutura'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: false,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0
  };

  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupServiceV2) groupService: any,
    @inject(TYPES.MemberServiceV2) memberService: any,
    @inject(TYPES.MessageServiceV2) messageService: any,
    @inject(TYPES.CommandLogServiceV2) commandLogService: any,
    @inject(TYPES.StatsServiceV2) statsService: any,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: any,
    @inject(TYPES.MemberServiceV2) private memberServiceV2: MemberServiceV2,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'migrarperfis'
      });

      if (!validation.ok) {
        console.log(`❌ [MigrarPerfisCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [MigrarPerfisCommandV2] Validação centralizada aprovada');
      
      
      console.log(`🔄 [MigrarPerfisCommand] Comando executado por ${context.senderJid}`);

      await this.sendMessage(context, '🔄 Iniciando migração de perfis...');

      // Buscar todos os membros que precisam de migração
      const membersToMigrate = await this.findMembersToMigrate();
      
      if (membersToMigrate.length === 0) {
        await this.sendMessage(context, '✅ Nenhum perfil precisa ser migrado!');
        return;
      }

      let migratedCount = 0;
      let errorCount = 0;

      for (const member of membersToMigrate) {
        try {
          const success = await this.migrateMemberProfile(member);
          if (success) {
            migratedCount++;
          } else {
            errorCount++;
          }
        } catch (error) {
          console.error(`❌ [MigrarPerfisCommand] Erro ao migrar ${member.id}:`, error);
          errorCount++;
        }
      }

      // Enviar relatório final
      const report = `🔄 *MIGRAÇÃO CONCLUÍDA*\n\n` +
                   `✅ Migrados: ${migratedCount}\n` +
                   `❌ Erros: ${errorCount}\n` +
                   `📊 Total processados: ${membersToMigrate.length}\n\n` +
                   `💡 Use \`!testeperfilsistema\` para verificar o resultado.`;

      await this.sendMessage(context, report);
      await this.reactMessage(context, '✅');

    } catch (error) {
      console.error('❌ [MigrarPerfisCommand] Erro ao executar migração:', error);
      await this.sendMessage(context, '❌ Erro ao executar migração de perfis.');
    }
  }

  /**
   * 🔍 Busca membros que precisam de migração
   */
  private async findMembersToMigrate(): Promise<any[]> {
    try {
      // Buscar membros que têm raw.caption mas não têm raw.profile
      const members = await this.memberServiceV2.findMembers({
        'raw.caption': { $exists: true },
        'raw.profile': { $exists: false }
      });

      console.log(`🔍 [MigrarPerfisCommand] Encontrados ${members.length} membros para migrar`);
      return members;
    } catch (error) {
      console.error('❌ [MigrarPerfisCommand] Erro ao buscar membros para migrar:', error);
      return [];
    }
  }

  /**
   * 🔄 Migra perfil de um membro específico
   */
  private async migrateMemberProfile(member: any): Promise<boolean> {
    try {
      const oldCaption = member.raw?.caption;
      const oldHasImage = member.raw?.hasImage;
      const oldImagePath = member.raw?.imagePath;

      if (!oldCaption && !oldHasImage) {
        console.log(`⚠️ [MigrarPerfisCommand] Membro ${member.id} não tem dados para migrar`);
        return false;
      }

      // Criar nova estrutura de perfil
      const newProfileData = {
        bio: oldCaption || '',
        hasImage: oldHasImage || false,
        imagePath: oldImagePath || member.profilePicUrl,
        createdBy: 'migration',
        messageId: member.raw?.messageId || '',
        createdAt: member.raw?.profileCreatedAt || member.createdAt || new Date(),
        updatedAt: new Date()
      };

      // Atualizar membro com nova estrutura
      const updateData = {
        raw: {
          ...member.raw,
          profile: newProfileData
        }
      };

      const success = await this.memberServiceV2.updateMember(member.id, updateData);
      
      if (success) {
        console.log(`✅ [MigrarPerfisCommand] Membro ${member.id} migrado com sucesso`);
      } else {
        console.log(`❌ [MigrarPerfisCommand] Falha ao migrar membro ${member.id}`);
      }

      return success;
    } catch (error) {
      console.error(`❌ [MigrarPerfisCommand] Erro ao migrar membro ${member.id}:`, error);
      return false;
    }
  }
}
