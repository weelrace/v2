/**
 * 🎭 COMANDO BANIRFIG - Amanda v5.0
 * Comando para salvar figura personalizada de banimento para o grupo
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
export class BanirFigCommandV2 extends BaseCommandV2 {
  readonly name = 'banirfig';
  readonly description = '🎭 Salva figura personalizada para banimentos do grupo';
  readonly category = 'admin' as const;
  readonly usage = '!banirfig (respondendo uma figurinha) | !banirfig remover (remove figura)';
  readonly aliases = ['banfig', 'figbanir', 'banirsticker'];
  readonly examples = [
    '!banirfig (respondendo uma figurinha)',
    '!banirfig remover - Remove figura personalizada'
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
        command: 'banirfig'
      });

      if (!validation.ok) {
        console.log(`❌ [BanirFigCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [BanirFigCommandV2] Validação centralizada aprovada');
      
      
      const { args, isGroup, hasMedia, mediaType } = context;

      if (!isGroup) {
        await this.sendMessage(context, '❌ *Este comando só funciona em grupos!*');
        return;
      }

      // Verificar se quer remover a figura
      const firstArg = args && args[0]?.toLowerCase();
      if (firstArg === 'remover' || firstArg === 'remove') {
        await this.removeSticker(context);
        return;
      }

      // Verificar se tem figurinha
      if (!hasMedia || mediaType !== 'sticker') {
        await this.sendMessage(context, 
          '❌ *Você precisa responder uma figurinha!*\n\n' +
          '📝 *Como usar:*\n' +
          '• Responda uma figurinha com `!banirfig`\n' +
          '• Use `!banirfig remover` para remover a figura\n\n' +
          '💡 *Exemplo:*\n' +
          '1. Envie uma figurinha\n' +
          '2. Responda com `!banirfig`'
        );
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🎭');

      await this.saveSticker(context);

    } catch (error) {
      await this.handleError(context, error, 'Erro ao gerenciar figura de banimento');
    }
  }

  /**
   * 🎭 Salvar figurinha de banimento
   */
  private async saveSticker(context: CommandContextV2): Promise<void> {
    try {
      const { groupJid, message } = context;

      if (!groupJid) {
        await this.sendMessage(context, '❌ *Erro: Grupo não encontrado!*');
        return;
      }

      // Extrair dados da figurinha
      const stickerMessage = message.message?.stickerMessage;
      if (!stickerMessage) {
        await this.sendMessage(context, '❌ *Erro ao processar figurinha!*');
        return;
      }

      const stickerId = stickerMessage.fileSha256?.toString('base64') || 'unknown';
      const stickerUrl = stickerMessage.url || '';
      
      // Tentar obter o buffer da figurinha
      let stickerBuffer: Buffer | undefined;
      try {
        // TODO: Implementar download do buffer da figurinha
        // Por enquanto, vamos salvar apenas os metadados
      } catch (error) {
        console.warn('Não foi possível obter buffer da figurinha:', error);
      }

      // Salvar no banco de dados
      console.log(`🎭 [BanirFigCommandV2] Tentando salvar figurinha para grupo ${groupJid}:`, {
        stickerId,
        name: stickerId,
        url: stickerUrl,
        addedBy: context.senderJid
      });
      
      const success = await this.groupStickerService.saveBanSticker(groupJid, {
        stickerId,
        name: stickerId,
        url: stickerUrl,
        addedBy: context.senderJid || ''
      });

      console.log(`📊 [BanirFigCommandV2] Resultado do salvamento:`, success);

      if (!success) {
        await this.sendMessage(context, '❌ *Erro ao salvar figurinha!*');
        return;
      }

      // Enviar mensagem de sucesso
      await this.sendMessage(context, 
        '✅ *Figurinha de banimento salva com sucesso!*\n\n' +
        '🎭 *Configuração:*\n' +
        '• Agora quando alguém for banido, esta figurinha será enviada\n' +
        '• A mensagem incluirá "(banido com sucesso)"\n\n' +
        '💡 *Para remover:* `!banirfig remover`'
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao salvar figurinha');
    }
  }

  /**
   * 🗑️ Remover figurinha de banimento
   */
  private async removeSticker(context: CommandContextV2): Promise<void> {
    try {
      const { groupJid } = context;

      if (!groupJid) {
        await this.sendMessage(context, '❌ *Erro: Grupo não encontrado!*');
        return;
      }

      // Remover do banco de dados
      const success = await this.groupStickerService.removeBanSticker(groupJid);

      if (!success) {
        await this.sendMessage(context, '❌ *Erro ao remover figurinha!*');
        return;
      }

      // Enviar mensagem de sucesso
      await this.sendMessage(context, 
        '✅ *Figurinha de banimento removida!*\n\n' +
        '🎭 *Configuração:*\n' +
        '• Agora será usada a figurinha padrão do sistema\n' +
        '• Para configurar novamente, use `!banirfig` com uma figurinha'
      );

      // Reação de sucesso
      await this.reactMessage(context, '✅');

    } catch (error) {
      await this.handleError(context, error, 'Erro ao remover figurinha');
    }
  }
}
