import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { SimpleStickerUtil } from '@/utils/SimpleStickerUtil';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { GroupServiceV2 } from '@/services/v2/GroupServiceV2';
import { MemberServiceV2 } from '@/services/v2/MemberServiceV2';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';
import { StatsServiceV2 } from '@/services/v2/StatsServiceV2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationPipeline } from '@/validators/ValidationPipeline';

/**
 * 🖼️ COMANDO SIMG - CONVERTER STICKER EM IMAGEM
 * 
 * Converte stickers de volta para imagens PNG
 * Funciona respondendo a qualquer sticker
 * 
 * Uso: !simg (respondendo a sticker)
 */
@injectable()
export class SimgCommandV2 extends BaseCommandV2 {
  readonly name = 'simg';
  readonly description = '🖼️ Converte sticker em imagem';
  readonly category = 'utils' as const;
  readonly usage = '!simg (respondendo a sticker)';
  readonly aliases = ['stickerimg', 'stickerimage', 'simage'];
  readonly examples = [
    '!simg (respondendo a sticker)',
    '!stickerimg (respondendo a sticker)',
    '!simage (respondendo a sticker)'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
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
        command: 'simgcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [SimgCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [SimgCommandV2] Validação centralizada aprovada');
      // Verificar se está respondendo a uma mensagem
      if (!context.quotedMessage) {
        await this.sendMessage(context, 
          '❌ *Sticker não encontrado!*\n\n' +
          '📝 *Como usar:*\n' +
          '• Responda a um sticker\n' +
          '• Use !simg\n' +
          '• Receba a imagem PNG\n\n' +
          '💡 *Exemplos:*\n' +
          '• Responda a qualquer sticker\n' +
          '• Digite !simg\n' +
          '• Receba a imagem convertida\n\n' +
          '🎨 *FUNCIONALIDADES:*\n' +
          '• Converte WebP para PNG\n' +
          '• Mantém qualidade original\n' +
          '• Funciona com qualquer sticker\n' +
          '• Processamento rápido\n\n' +
          '📸 *FORMATOS SUPORTADOS:*\n' +
          '• Stickers estáticos (WebP)\n' +
          '• Stickers animados (WebP)\n' +
          '• Qualidade: Até 512x512\n' +
          '• Saída: PNG transparente'
        );
        return;
      }

      // Verificar se é um sticker
      if (!context.quotedMessage.message?.stickerMessage) {
        await this.sendMessage(context, 
          '❌ *Não é um sticker!*\n\n' +
          '📝 *Como usar:*\n' +
          '• Este comando funciona apenas com stickers\n' +
          '• Responda a um sticker primeiro\n' +
          '• Depois use !simg\n\n' +
          '💡 *O que são stickers:*\n' +
          '• Arquivos WebP especiais\n' +
          '• Enviados como sticker no WhatsApp\n' +
          '• Podem ser estáticos ou animados\n\n' +
          '🎯 *Como identificar:*\n' +
          '• Stickers aparecem com ícone especial\n' +
          '• Não são fotos normais\n' +
          '• Têm fundo transparente'
        );
        return;
      }

      // Reação de processamento
      await this.sendReaction(context, '🖼️');

      await this.sendMessage(context, 
        "🖼️ *CONVERTENDO STICKER...*\n\n" +
        "⏳ Convertendo sticker WebP para imagem PNG..."
      );

      try {
        // Baixar sticker
        const stickerBuffer = await downloadMediaMessage(
          context.quotedMessage.wa_message, 
          "buffer", 
          {}
        );

        if (!stickerBuffer) {
          throw new Error('Erro ao baixar sticker');
        }

        // Converter sticker para imagem
        const imageBuffer = await SimpleStickerUtil.stickerToImage(stickerBuffer);

        // Enviar imagem
        await context.sock.sendMessage(context.chatId || '', {
          image: imageBuffer,
          mimetype: 'image/png'
        });

        // Reação de sucesso
        await this.sendReaction(context, '✅');

        console.log(`🖼️ [SimgCommandV2] Sticker convertido para imagem por ${context.senderJid}`);

      } catch (conversionError) {
        console.error('[SimgCommandV2] Erro na conversão:', conversionError);
        await this.sendReaction(context, '❌');
        await this.sendMessage(context, 
          '❌ *Erro na conversão!*\n\n' +
          '🔧 *Possíveis causas:*\n' +
          '• Sticker corrompido\n' +
          '• Formato não suportado\n' +
          '• Erro de processamento\n\n' +
          '💡 *Soluções:*\n' +
          '• Tente com outro sticker\n' +
          '• Verifique se é um sticker válido\n' +
          '• Aguarde e tente novamente'
        );
      }

    } catch (error) {
      console.error('❌ [SimgCommandV2] Erro geral:', error);
      await this.sendReaction(context, '❌');
      
      let errorMessage = '❌ *Erro ao converter sticker!*';
      
      if (error instanceof Error) {
        if (error.message.includes('sticker')) {
          errorMessage += '\n\n⚠️ *Problema com o sticker:*\n' + error.message;
        } else if (error.message.includes('timeout')) {
          errorMessage += '\n\n⏱️ *Timeout:* Tente novamente.';
        } else {
          errorMessage += '\n\n🔧 *Erro técnico:* ' + error.message;
        }
      }
      
      await this.sendMessage(context, errorMessage);
    }
  }
}
