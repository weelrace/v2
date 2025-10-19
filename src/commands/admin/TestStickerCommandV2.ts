/**
 * 🧪 COMANDO TESTE STICKER - Amanda v5.0
 * Comando para testar e verificar figurinhas salvas
 */

import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupStickerServiceV2 } from '@/services/v2/GroupStickerServiceV2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

@injectable()
export class TestStickerCommandV2 extends BaseCommandV2 {
  readonly name = 'teststicker';
  readonly description = '🧪 Testa e verifica figurinhas salvas do grupo';
  readonly category = 'admin' as const;
  readonly usage = '!teststicker';
  readonly aliases = ['testfig', 'verificarfig'];
  readonly examples = [
    '!teststicker - Verifica figurinhas salvas'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0
  };

  private validationPipeline!: ValidationPipeline;

  constructor(
    @inject(TYPES.GroupStickerServiceV2) private groupStickerService: GroupStickerServiceV2,
    @inject(TYPES.GroupServiceV2) groupService: any,
    @inject(TYPES.MemberServiceV2) memberService: any,
    @inject(TYPES.MessageServiceV2) messageService: any,
    @inject(TYPES.CommandLogServiceV2) commandLogService: any,
    @inject(TYPES.StatsServiceV2) statsService: any,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: any,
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
        command: 'teststicker'
      });

      if (!validation.ok) {
        console.log(`❌ [TestStickerCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [TestStickerCommandV2] Validação centralizada aprovada');
      
      const { groupJid } = context;

      if (!groupJid) {
        await this.sendMessage(context, '❌ *Erro: Grupo não encontrado!*');
        return;
      }

      // Obter todas as figurinhas personalizadas do grupo
      const customStickers = await this.groupStickerService.getAllCustomStickers(groupJid);
      
      console.log(`🧪 [TestStickerCommandV2] Figurinhas encontradas para grupo ${groupJid}:`, customStickers);

      let message = '🧪 *TESTE DE FIGURINHAS PERSONALIZADAS*\n\n';
      
      if (customStickers.banSticker) {
        message += '✅ *Figurinha de Banimento:*\n';
        message += `• ID: ${customStickers.banSticker}\n`;
        message += `• Status: Configurada\n\n`;
      } else {
        message += '⚠️ *Figurinha de Banimento:*\n';
        message += `• Status: Não configurada\n\n`;
      }

      if (customStickers.removeSticker) {
        message += '✅ *Figurinha de Remoção:*\n';
        message += `• ID: ${customStickers.removeSticker}\n`;
        message += `• Status: Configurada\n\n`;
      } else {
        message += '⚠️ *Figurinha de Remoção:*\n';
        message += `• Status: Não configurada\n\n`;
      }

      if (customStickers.muteSticker) {
        message += '✅ *Figurinha de Mute:*\n';
        message += `• ID: ${customStickers.muteSticker}\n`;
        message += `• Status: Configurada\n\n`;
      } else {
        message += '⚠️ *Figurinha de Mute:*\n';
        message += `• Status: Não configurada\n\n`;
      }

      message += '💡 *Comandos para configurar:*\n';
      message += '• !banirfig (respondendo figurinha)\n';
      message += '• !removerfig (respondendo figurinha)\n';
      message += '• !banfig (respondendo figurinha)';

      await this.sendMessage(context, message);

    } catch (error) {
      await this.handleError(context, error, 'Erro ao testar figurinhas');
    }
  }
}
