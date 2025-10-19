import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { BackgroundRemovalUtil } from '@/utils/BackgroundRemovalUtil';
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
 * 🎨 COMANDO SSF - STICKER SEM FUNDO
 * 
 * Remove o fundo da imagem automaticamente e cria um sticker
 * Usa IA para remoção de background
 * 
 * Uso: !ssf (respondendo a uma imagem)
 */
@injectable()
export class SsfCommandV2 extends BaseCommandV2 {
  readonly name = 'ssf';
  readonly description = '🎨 Cria sticker removendo fundo';
  readonly category = 'utils' as const;
  readonly usage = '!ssf (respondendo a uma imagem)';
  readonly aliases = ['sticker_sem_fundo', 'semfundo', 'removefundo'];
  readonly examples = ['!ssf (respondendo a uma imagem)', '!semfundo (respondendo a uma imagem)'];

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
        command: 'ssfcommandv2'
      });

      if (!validation.ok) {
        console.log(`❌ [SsfCommandV2] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [SsfCommandV2] Validação centralizada aprovada');
      
      // Verificar se está respondendo a uma mensagem com imagem
      if (!context.quotedMessage) {
        await this.sendMessage(context, 
          '❌ *Imagem não encontrada!*\n\n' +
          '📝 *Como usar:*\n' +
          '• Responda a uma imagem\n' +
          '• Use !ssf\n\n' +
          '💡 *Exemplos:*\n' +
          '• Responda a uma foto\n' +
          '• Digite !ssf\n' +
          '• O fundo será removido automaticamente\n\n' +
          '🎨 *FUNCIONALIDADES:*\n' +
          '• Remove fundo automaticamente\n' +
          '• Cria sticker sem fundo\n' +
          '• Qualidade otimizada\n' +
          '• Suporte a vários formatos\n\n' +
          '📸 *FORMATOS SUPORTADOS:*\n' +
          '• JPG, PNG, WEBP\n' +
          '• Qualidade: Até 4K\n' +
          '• Tamanho: Até 10MB\n' +
          '• Transparência: Automática'
        );
        return;
      }

      // Verificar se é uma imagem
      if (!context.quotedMessage.message?.imageMessage) {
        await this.sendMessage(context, 
          '❌ *Não é uma imagem!*\n\n' +
          '📝 *Como usar:*\n' +
          '• Este comando funciona apenas com imagens\n' +
          '• Responda a uma imagem primeiro\n' +
          '• Depois use !ssf\n\n' +
          '💡 *O que são imagens:*\n' +
          '• Fotos enviadas no WhatsApp\n' +
          '• Arquivos JPG, PNG, WEBP\n' +
          '• Não são stickers ou vídeos\n\n' +
          '🎯 *Como identificar:*\n' +
          '• Imagens aparecem como fotos\n' +
          '• Podem ter fundo colorido\n' +
          '• São diferentes de stickers'
        );
        return;
      }

      await this.reactMessage(context, '🎨');

      await this.sendMessage(context, 
        "🎨 *REMOVENDO FUNDO...*\n\n" +
        "⏳ Processando imagem e removendo fundo..."
      );

      try {
        // Baixar imagem
        const imageBuffer = await downloadMediaMessage(
          context.message?.wa_message || context.quotedMessage?.wa_message!, 
          "buffer", 
          {}
        );

        if (!imageBuffer) {
          throw new Error('Erro ao baixar imagem');
        }

        // Remover fundo usando IA
        const imageWithoutBackground = await BackgroundRemovalUtil.removeBackground(imageBuffer);

        // Criar sticker sem fundo
        const stickerBuffer = await SimpleStickerUtil.createSticker(imageWithoutBackground, {
          pack: 'Amanda Bot - Sem Fundo',
          author: 'Amanda',
          quality: 90,
          type: 'resize'
        });

        // Enviar sticker
        await context.sock.sendMessage(context.chatId || '', {
          sticker: stickerBuffer
        });

        // Reação de sucesso
        await this.sendReaction(context, '✅');

        console.log(`🎨 [SsfCommandV2] Sticker sem fundo criado por ${context.senderJid}`);

      } catch (processingError) {
        console.error('[SsfCommandV2] Erro no processamento:', processingError);
        await this.sendReaction(context, '❌');
        await this.sendMessage(context, 
          '❌ *Erro ao remover fundo!*\n\n' +
          '🔧 *Possíveis causas:*\n' +
          '• Imagem muito complexa\n' +
          '• Serviço de IA indisponível\n' +
          '• Erro de processamento\n\n' +
          '💡 *Soluções:*\n' +
          '• Tente com outra imagem\n' +
          '• Use imagem com fundo simples\n' +
          '• Aguarde e tente novamente\n\n' +
          '🎯 *Dicas para melhor resultado:*\n' +
          '• Use imagens com fundo contrastante\n' +
          '• Evite fundos muito complexos\n' +
          '• Imagens com boa iluminação'
        );
      }

    } catch (error) {
      console.error('❌ [SsfCommandV2] Erro geral:', error);
      await this.sendReaction(context, '❌');
      
      let errorMessage = '❌ *Erro ao processar comando!*';
      
      if (error instanceof Error) {
        if (error.message.includes('imagem')) {
          errorMessage += '\n\n⚠️ *Problema com a imagem:*\n' + error.message;
        } else if (error.message.includes('timeout')) {
          errorMessage += '\n\n⏱️ *Timeout:* O processamento demorou muito.';
        } else {
          errorMessage += '\n\n🔧 *Erro técnico:* ' + error.message;
        }
      }
      
      await this.sendMessage(context, errorMessage);
    }
  }
}
