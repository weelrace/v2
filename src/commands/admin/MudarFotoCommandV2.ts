import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 🖼️ COMANDO MUDAR FOTO - VERSÃO REFATORADA
 * 
 * Muda a foto de perfil do grupo.
 * Sistema de alteração de foto com validações.
 */
@injectable()
export class MudarFotoCommandV2 extends BaseCommandV2 {
  readonly name = 'mudarfoto';
  readonly description = '🖼️ Muda a foto de perfil do grupo';
  readonly category = 'admin' as const;
  readonly usage = '!mudarfoto [com imagem]';
  readonly aliases = ['mudarfoto', 'setpp', 'setphoto', 'changephoto'];
  readonly examples = [
    '!mudarfoto (com imagem)',
    '!setpp (com imagem)',
    '!setphoto (com imagem)'
  ];

  readonly permissions = {
    level: 'admin' as const,
    requiresGroup: true,
    requiresUserAdmin: true,
    requiresBotAdmin: false,
    cooldown: 0 // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 🚀 COOLDOWN REMOVIDO - EXECUÇÃO LIVRE // 60 segundos de cooldown
  };
  constructor(
    @inject(TYPES.GroupServiceV2) groupService: GroupServiceV2,
    @inject(TYPES.MemberServiceV2) memberService: MemberServiceV2,
    @inject(TYPES.MessageServiceV2) messageService: MessageServiceV2,
    @inject(TYPES.CommandLogServiceV2) commandLogService: CommandLogServiceV2,
    @inject(TYPES.StatsServiceV2) statsService: StatsServiceV2,
    @inject(TYPES.PerformanceMonitor) performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationPipeline) private validationPipeline: ValidationPipeline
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
        command: 'mudarfoto'
      });

      if (!validation.ok) {
        console.log(`❌ [MudarFotoCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [MudarFotoCommandV2] Validação centralizada aprovada');
      
      
      const { hasMedia, mediaType, isGroup } = context;

      if (!isGroup) {
        await this.sendMessage(context, 
          '❌ *Este comando só funciona em grupos!*'
        );
        return;
      }

      // Verificar se há uma imagem na mensagem
      if (!hasMedia || mediaType !== 'image') {
        await this.sendMessage(context, 
          '❌ *Imagem não encontrada!*\n\n' +
          '📸 *Como usar:*\n' +
          '1. Envie uma imagem\n' +
          '2. Use o comando !mudarfoto\n' +
          '3. Aguarde a alteração\n\n' +
          '💡 *Dica:* Use imagens quadradas para melhor resultado!'
        );
        return;
      }

      // Enviar reação de processamento
      await this.reactMessage(context, '🖼️');

      // Alterar foto do grupo via API do WhatsApp
      const { sock, groupJid, message } = context;
      try {
        // Obter a imagem da mensagem
        const imageMessage = message.message?.imageMessage;
        if (!imageMessage) {
          await this.reactMessage(context, '❌');
          return;
        }

        // Baixar a imagem
        const imageBuffer = await downloadMediaMessage(message, 'buffer', {});
        if (!imageBuffer) {
          await this.reactMessage(context, '❌');
          return;
        }

        // Alterar foto do grupo
        await sock.updateProfilePicture(groupJid || '', imageBuffer);
        
        // Reação de sucesso
        await this.reactMessage(context, '✅');
        console.log(`🖼️ [MudarFotoCommand] Foto do grupo ${groupJid} alterada com sucesso`);
      } catch (error) {
        await this.reactMessage(context, '❌');
        console.error('[MudarFotoCommandV2] Erro ao alterar foto do grupo:', error);
      }

    } catch (error) {
      await this.handleError(context, error, 'Erro ao alterar foto do grupo');
    }
  }
}
