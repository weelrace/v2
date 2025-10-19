import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { GroupHandlerV2 } from '@/handlers/v2/GroupHandlerV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 🔗 COMANDO ANTILINK - VERSÃO REFATORADA
 * 
 * Ativa/desativa detecção automática de links no grupo.
 * Sistema de proteção contra spam de links.
 */
@injectable()
export class AntilinkCommandV2 extends BaseCommandV2 {
  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.GroupHandlerV2) private groupHandler: GroupHandlerV2
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
  }
  readonly name = 'antilink';
  readonly description = '🔗 Ativa/desativa detecção automática de links';
  readonly category = 'admin' as const;
  readonly usage = '!antilink [on/off]';
  readonly aliases = ['antilink', 'linkfilter', 'linkblock'];
  readonly examples = [
    '!antilink on',
    '!antilink off',
    '!antilink'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 30 segundos de cooldown
  };

  private validationPipeline!: ValidationPipeline;


  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: true,
        member: true,
        admin: true,
        blacklist: true,
        command: 'antilink'
      });

      if (!validation.ok) {
        console.log(`❌ [AntilinkCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [AntilinkCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Se não passou argumentos, mostrar status atual
      if (!args || args.length === 0) {
        await this.showStatus(context);
        return;
      }

      const action = (args && args[0]).toLowerCase();

      if (action !== 'on' && action !== 'off') {
        await this.sendMessage(context, 
          '❌ *Argumento inválido!*\n\n' +
          'Use "on" ou "off".\n\n' +
          '📝 *Exemplos:*\n' +
          '• !antilink on - Ativa o sistema\n' +
          '• !antilink off - Desativa o sistema'
        );
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🔗');

      if (action === 'on') {
        await this.activateAntilink(context);
      } else {
        await this.deactivateAntilink(context);
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao configurar antilink');
    }
  }

  private async showStatus(context: CommandContextV2): Promise<void> {
    try {
      // ✅ IMPLEMENTAÇÃO REAL COM DADOS DO BANCO
      // ✅ NOVO: Buscar status real do antilink em groups_unified (sistema principal)
      const { GroupUnified } = await import('@/database/models/v2');
      
      let group = await GroupUnified.findOne({ groupId: context.groupId });
      
      if (!group) {
        // Fallback: buscar em groups_v2
        const { GroupUnified, GroupV2 } = await import('@/database/models/v2');
        group = await GroupV2.findOne({ groupId: context.groupId });
      }
      
      const isActive = group?.settings?.antilinkEnabled || false;
      
      const status = isActive ? '✅ ATIVO' : '❌ INATIVO';
      const emoji = isActive ? '🔗' : '🔓';
      
      await this.sendMessage(context, 
        `${emoji} *STATUS DO ANTILINK*\n\n` +
        `📊 *Status:* ${status}\n` +
        `🛡️ *Proteção:* ${isActive ? 'Links bloqueados' : 'Links permitidos'}\n\n` +
        `💡 *Como usar:*\n` +
        `• !antilink on - Ativar proteção\n` +
        `• !antilink off - Desativar proteção\n\n` +
        `⚠️ *Atenção:* Apenas admins podem usar este comando!`
      );

    } catch (error) {
      await this.handleError(context, error, 'Erro ao verificar status do antilink');
    }
  }

  private async activateAntilink(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "🔗 *ATIVANDO ANTILINK...*\n\n" +
        "⏳ Configurando proteção contra links..."
      );

      // ✅ NOVO: Ativar antilink real em groups_unified (sistema principal)
      const { GroupUnified, GroupV2 } = await import('@/database/models/v2');
      
      const groupId = context.groupId;
      if (groupId) {
        // ✅ NOVO: Atualizar em groups_unified (sistema principal)
        let result = await GroupUnified.findOneAndUpdate(
          { groupId: groupId },
          { 
            $set: { 
              antilink: true,
              antilinkAtivadoEm: new Date(),
              antilinkAtivadoPor: context.senderJid
            }
          },
          { upsert: true, new: true }
        );
      
        if (!result) {
        // Fallback: tentar em groups_v2
        result = await GroupV2.findOneAndUpdate(
          { groupId: groupId },
          { 
            $set: { 
              'settings.antilinkEnabled': true,
              'settings.antilinkConfig': {
                enabled: true,
                exceptions: [],
                action: 'delete', // delete, warn, mute
                whitelist: []
              }
            }
          },
          { upsert: true, new: true }
        );
        }
      }

      await this.sendMessage(context, 
        "✅ *ANTILINK ATIVADO!*\n\n" +
        "🛡️ *Proteção ativa:*\n" +
        "• Links serão detectados automaticamente\n" +
        "• Mensagens com links serão removidas\n" +
        "• Usuários receberão avisos\n\n" +
        "⚠️ *Exceções:*\n" +
        "• Admins podem enviar links\n" +
        "• Links de mídia são permitidos\n\n" +
        "🔧 *Para desativar:* !antilink off"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao ativar antilink');
    }
  }

  private async deactivateAntilink(context: CommandContextV2): Promise<void> {
    try {
      await this.sendMessage(context, 
        "🔓 *DESATIVANDO ANTILINK...*\n\n" +
        "⏳ Removendo proteção contra links..."
      );

      // ✅ NOVO: Desativar antilink real em groups_unified (sistema principal)
      const { GroupUnified, GroupV2 } = await import('@/database/models/v2');
      
      const groupId = context.groupId;
      if (groupId) {
        let result = await GroupUnified.findOneAndUpdate(
          { groupId: groupId },
          { 
            $set: { 
              'settings.antilinkEnabled': false,
              'settings.antilinkConfig.enabled': false,
              updatedAt: new Date()
            }
          },
          { upsert: true, new: true }
        );
        
        if (!result) {
          // Fallback: tentar em groups_v2
          result = await GroupV2.findOneAndUpdate(
            { groupId: groupId },
            { 
              $set: { 
                'settings.antilinkEnabled': false,
                'settings.antilinkConfig.enabled': false,
                updatedAt: new Date()
              }
            },
            { upsert: true, new: true }
          );
        }
      }

      await this.sendMessage(context, 
        "❌ *ANTILINK DESATIVADO!*\n\n" +
        "🔓 *Proteção removida:*\n" +
        "• Links são permitidos no grupo\n" +
        "• Não há mais detecção automática\n" +
        "• Usuários podem enviar links livremente\n\n" +
        "⚠️ *Atenção:* O grupo fica desprotegido!\n\n" +
        "🔧 *Para reativar:* !antilink on"
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao desativar antilink');
    }
  }
}
