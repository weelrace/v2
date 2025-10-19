import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { RobustMediaDownloader } from '@/utils/RobustMediaDownloader';
import { EnhancedMediaDownloader } from '@/utils/EnhancedMediaDownloader';
import { SimpleStickerUtil } from '@/utils/SimpleStickerUtil';

/**
 * 🎨 COMANDO STICKER SIMPLES
 * 
 * Cria stickers de:
 * - Fotos (imagens)
 * - Vídeos curtos
 * - GIFs
 * - Texto
 * 
 * Uso: !s [texto] ou !s (respondendo a mídia)
 */
export class SimpleStickerCommand extends BaseCommandV2 {
  readonly name = 's';
  readonly description = 'Cria sticker de foto, vídeo, gif ou texto';
  readonly category = 'utils' as const;
  readonly usage = '!s [texto] ou !s (respondendo a mídia)';
  readonly aliases = ['sticker', 'figurinha', 's1', 's2', 's3'];
  readonly examples = [
    '!s Olá mundo!',
    '!s (respondendo a foto)',
    '!s (respondendo a vídeo)',
    '!s (respondendo a gif)'
  ];

  readonly permissions = {
    level: 'member' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
  };

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // Verificar se há mídia na mensagem ou mensagem respondida
      const hasMedia = this.hasMedia(context);
      const hasText = context.args && context.args.length > 0;
      
      // Verificar se está respondendo a uma mensagem
      const quotedMessage = context.message?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const isReplying = !!quotedMessage;
      
      // Determinar tipo de sticker baseado no comando
      let stickerType: 'default' | 'circle' | 'contain' | 'resize' = 'default';
      
      // Debug: Log informações do comando
      console.log('🔍 [SimpleStickerCommand] DEBUG - Comando detectado:');
      console.log('🔍 [SimpleStickerCommand] commandName:', context.commandName);
      console.log('🔍 [SimpleStickerCommand] args:', context.args);
      console.log('🔍 [SimpleStickerCommand] hasMedia:', hasMedia);
      console.log('🔍 [SimpleStickerCommand] hasText:', hasText);
      console.log('🔍 [SimpleStickerCommand] isReplying:', isReplying);
      
      // Verificar se o comando é !s1, !s2, !s3
      if (context.commandName === 's1') {
        stickerType = 'circle';
        console.log('🔍 [SimpleStickerCommand] Tipo detectado: circle (s1)');
      } else if (context.commandName === 's2') {
        stickerType = 'contain';
        console.log('🔍 [SimpleStickerCommand] Tipo detectado: contain (s2)');
      } else if (context.commandName === 's3') {
        stickerType = 'resize';
        console.log('🔍 [SimpleStickerCommand] Tipo detectado: resize (s3)');
      } else if (context.commandName === 's' && context.args && context.args.length > 0) {
        // Comando !s com argumento numérico
        const typeArg = context.args[0];
        if (typeArg === '1') {
          stickerType = 'circle';
        } else if (typeArg === '2') {
          stickerType = 'contain';
        } else if (typeArg === '3') {
          stickerType = 'resize';
        }
      }

      // Se não há mídia nem texto nem está respondendo, mostrar menu
      if (!hasMedia && !hasText && !isReplying) {
        await this.showMenu(context);
        return;
      }

      // Se há mídia mas não há texto, e o comando é !s (não !s1, !s2, !s3), usar tipo padrão
      if (hasMedia && !hasText && context.commandName === 's') {
        stickerType = 'default';
      }

      // Reação de processamento
      await this.sendReaction(context, '🎨');

      let stickerBuffer: Buffer;

      // Verificar se está respondendo a uma mensagem e processar adequadamente
      if (isReplying) {
        // Processar mensagem respondida
        const quotedText = quotedMessage?.conversation || quotedMessage?.extendedTextMessage?.text;
        const quotedImage = quotedMessage?.imageMessage;
        const quotedVideo = quotedMessage?.videoMessage;
        
        console.log('🔍 [SimpleStickerCommand] Processando mensagem respondida:');
        console.log('🔍 [SimpleStickerCommand] quotedText:', !!quotedText);
        console.log('🔍 [SimpleStickerCommand] quotedImage:', !!quotedImage);
        console.log('🔍 [SimpleStickerCommand] quotedVideo:', !!quotedVideo);
        
        if (quotedText) {
          // Criar sticker de texto da mensagem respondida
          stickerBuffer = await SimpleStickerUtil.createTextSticker(quotedText, {
            pack: 'Amanda Bot',
            author: 'Amanda',
            quality: 80
          });
        } else if (quotedImage || quotedVideo) {
          // Processar mídia da mensagem respondida
          const mediaBuffer = await this.downloadQuotedMedia(context);
          if (!mediaBuffer) {
            await this.sendError(context, '❌ *Erro ao baixar mídia da mensagem respondida!*');
            return;
          }
          
          stickerBuffer = await SimpleStickerUtil.createSticker(mediaBuffer, {
            pack: 'Amanda Bot',
            author: 'Amanda',
            quality: 80,
            type: stickerType,
            fps: 9
          });
        } else {
          await this.sendError(context, '❌ *Tipo de mensagem não suportado!*\n\nResponda a uma mensagem de texto, imagem ou vídeo.');
          return;
        }
      } else if (hasText && !hasMedia) {
        // Criar sticker de texto (só se não for um tipo de sticker)
        let text: string;
        
        // Se o comando é !s com argumentos, tratar como texto
        if (context.commandName === 's' && context.args) {
          // Verificar se o primeiro argumento não é um número (tipo de sticker)
          const firstArg = context.args[0];
          if (firstArg !== '1' && firstArg !== '2' && firstArg !== '3') {
            text = context.args.join(' ');
          } else {
            // Se é um número, não é texto, é tipo de sticker sem mídia
            await this.sendError(context, '❌ *Tipo de sticker sem mídia!*\n\nUse !s1, !s2 ou !s3 respondendo a uma foto.');
            return;
          }
        } else {
          text = context.args!.join(' ');
        }
        
        stickerBuffer = await SimpleStickerUtil.createTextSticker(text, {
          pack: 'Amanda Bot',
          author: 'Amanda',
          quality: 80
        });
      } else if (hasMedia) {
        // Debug: Log informações da mídia
        console.log('🔍 [SimpleStickerCommand] DEBUG - Informações da mídia:');
        console.log('🔍 [SimpleStickerCommand] hasMedia:', hasMedia);
        console.log('🔍 [SimpleStickerCommand] context.hasMedia:', context.hasMedia);
        console.log('🔍 [SimpleStickerCommand] context.mediaType:', context.mediaType);
        console.log('🔍 [SimpleStickerCommand] message keys:', Object.keys(context.message?.message || {}));
        
        // Debug: Verificar se é mensagem respondida
        const quotedMessage = context.message?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        console.log('🔍 [SimpleStickerCommand] quotedMessage:', !!quotedMessage);
        if (quotedMessage) {
          console.log('🔍 [SimpleStickerCommand] quotedMessage keys:', Object.keys(quotedMessage));
          console.log('🔍 [SimpleStickerCommand] quotedMessage has imageMessage:', !!quotedMessage.imageMessage);
          console.log('🔍 [SimpleStickerCommand] quotedMessage has videoMessage:', !!quotedMessage.videoMessage);
        }
        
        // Validar tipo de mídia
        const mediaType = this.getMediaType(context);
        console.log('🔍 [SimpleStickerCommand] mediaType detectado:', mediaType);
        
        if (!mediaType) {
          console.log('❌ [SimpleStickerCommand] Tipo de mídia não suportado');
          await this.sendError(context, '❌ *Tipo de mídia não suportado!*\n\nUse apenas imagens ou vídeos.');
          return;
        }

        // Verificar limite de tempo para vídeos
        if (mediaType === 'video') {
          const seconds = this.getVideoSeconds(context);
          if (seconds && seconds > 9) {
            await this.sendError(context, '❌ *Vídeo muito longo!*\n\nO vídeo deve ter no máximo 8 segundos.');
            return;
          }
        }

        // Criar sticker de mídia
        console.log('🔍 [SimpleStickerCommand] Iniciando download da mídia...');
        const mediaBuffer = await this.downloadMedia(context);
        console.log('🔍 [SimpleStickerCommand] Download concluído. Buffer size:', mediaBuffer?.length || 'null');
        
        if (!mediaBuffer) {
          console.log('❌ [SimpleStickerCommand] Buffer de mídia é null ou undefined');
          await this.sendError(context, '❌ *Erro ao baixar mídia!*\n\nTente enviar uma nova mídia.');
          return;
        }
        
        if (mediaBuffer.length === 0) {
          console.log('❌ [SimpleStickerCommand] Buffer de mídia está vazio');
          await this.sendError(context, '❌ *Mídia vazia!*\n\nA mídia pode ter expirado ou estar corrompida.');
          return;
        }

        stickerBuffer = await SimpleStickerUtil.createSticker(mediaBuffer, {
          pack: 'Amanda Bot',
          author: 'Amanda',
          quality: 80,
          type: stickerType,
          fps: 9
        });
      } else {
        await this.sendError(context, '❌ *Erro inesperado!*\n\nTente novamente.');
        return;
      }

      // Enviar sticker
      await context.sock.sendMessage(context.chatId || '', {
        sticker: stickerBuffer
      });

      // Reação de sucesso
      await this.sendReaction(context, '✅');

      console.log(`🎨 [SimpleStickerCommand] Sticker criado por ${context.senderJid} (tipo: ${stickerType})`);

    } catch (error) {
      console.error('❌ [SimpleStickerCommand] Erro ao criar sticker:', error);
      await this.sendReaction(context, '❌');
      
      let errorMessage = '❌ *Erro ao criar sticker!*';
      
      if (error instanceof Error) {
        if (error.message.includes('download')) {
          errorMessage += '\n\n📥 *Erro no download*\nA mídia pode ter expirado.';
        } else if (error.message.includes('convert')) {
          errorMessage += '\n\n🔄 *Erro na conversão*\nFormato não suportado.';
        } else {
          errorMessage += `\n\n⚠️ ${error.message}`;
        }
      }
      
      await this.sendMessage(context, errorMessage + '\n\n💡 *Dica:* Tente com outra mídia ou texto!');
    }
  }

  /**
   * 🔍 Verifica se há mídia na mensagem
   */
  private hasMedia(context: CommandContextV2): boolean {
    console.log('🔍 [SimpleStickerCommand] hasMedia - Verificando mídia...');
    
    // Usar o hasMedia do contexto se disponível (mais confiável)
    if (context.hasMedia !== undefined) {
      console.log('🔍 [SimpleStickerCommand] hasMedia - Usando context.hasMedia:', context.hasMedia);
      return context.hasMedia;
    }

    const message = context.message?.message;
    if (!message) {
      console.log('🔍 [SimpleStickerCommand] hasMedia - Sem mensagem');
      return false;
    }

    console.log('🔍 [SimpleStickerCommand] hasMedia - Chaves da mensagem:', Object.keys(message));

    // Verificar mídia na mensagem atual
    if (message.imageMessage || message.videoMessage || message.stickerMessage) {
      console.log('🔍 [SimpleStickerCommand] hasMedia - Mídia encontrada na mensagem atual');
      return true;
    }

    // Verificar mídia na mensagem respondida
    const quotedMessage = message.extendedTextMessage?.contextInfo?.quotedMessage;
    console.log('🔍 [SimpleStickerCommand] hasMedia - quotedMessage:', !!quotedMessage);
    
    if (quotedMessage) {
      console.log('🔍 [SimpleStickerCommand] hasMedia - Chaves da quotedMessage:', Object.keys(quotedMessage));
      const hasQuotedMedia = !!(quotedMessage.imageMessage || quotedMessage.videoMessage || quotedMessage.stickerMessage);
      console.log('🔍 [SimpleStickerCommand] hasMedia - Mídia na quotedMessage:', hasQuotedMedia);
      return hasQuotedMedia;
    }

    console.log('🔍 [SimpleStickerCommand] hasMedia - Nenhuma mídia encontrada');
    return false;
  }

  /**
   * 📥 Baixa mídia da mensagem
   */
  private async downloadMedia(context: CommandContextV2): Promise<Buffer | null> {
    try {
      console.log('🔍 [SimpleStickerCommand] Iniciando download com EnhancedMediaDownloader...');
      
      // Primeiro tentar com EnhancedMediaDownloader
      const enhancedResult = await EnhancedMediaDownloader.downloadMedia(
        context.message!,
        context.sock,
        {
          allowReupload: true,
          timeout: 30000,
          logger: console
        }
      );

      console.log('🔍 [SimpleStickerCommand] EnhancedMediaDownloader resultado:', {
        success: enhancedResult.success,
        bufferSize: enhancedResult.buffer?.length || 0,
        error: enhancedResult.error
      });

      if (enhancedResult.success && enhancedResult.buffer) {
        console.log('[SimpleStickerCommand] ✅ Download com EnhancedMediaDownloader');
        return enhancedResult.buffer;
      }

      // Fallback para RobustMediaDownloader
      console.warn('[SimpleStickerCommand] EnhancedMediaDownloader falhou, tentando RobustMediaDownloader');
      const robustResult = await RobustMediaDownloader.downloadMedia(
        context.message!,
        context.sock,
        {
          allowReupload: true,
          timeout: 30000,
          logger: console
        }
      );

      console.log('🔍 [SimpleStickerCommand] RobustMediaDownloader resultado:', {
        success: robustResult.success,
        bufferSize: robustResult.buffer?.length || 0,
        error: robustResult.error
      });

      if (!robustResult.success) {
        console.error('[SimpleStickerCommand] Erro no download:', robustResult.error);
        return null;
      }

      return robustResult.buffer || null;

    } catch (error) {
      console.error('[SimpleStickerCommand] Erro ao baixar mídia:', error);
      return null;
    }
  }

  /**
   * 📥 Baixa mídia de mensagem respondida
   */
  private async downloadQuotedMedia(context: CommandContextV2): Promise<Buffer | null> {
    try {
      const quotedMessage = context.message?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      if (!quotedMessage) {
        return null;
      }

      // Criar objeto de mensagem para o RobustMediaDownloader
      const messageObj = {
        message: quotedMessage
      };

      // Usar RobustMediaDownloader para baixar mídia da mensagem respondida
      const result = await RobustMediaDownloader.downloadMedia(
        messageObj as any,
        context.sock,
        { timeout: 30000 }
      );

      if (result.success && result.buffer) {
        console.log('🔍 [SimpleStickerCommand] Mídia baixada com sucesso da mensagem respondida');
        return result.buffer;
      } else {
        console.log('❌ [SimpleStickerCommand] Falha ao baixar mídia da mensagem respondida:', result.error);
        return null;
      }
    } catch (error) {
      console.error('[SimpleStickerCommand] Erro ao baixar mídia da mensagem respondida:', error);
      return null;
    }
  }

  /**
   * 📋 Mostra menu do comando
   */
  private async showMenu(context: CommandContextV2): Promise<void> {
    await this.sendMessage(context, 
      "🎨 *MENU DE STICKERS*\n\n" +
      "📸 *Comandos disponíveis:*\n\n" +
      "🔹 *!s [texto]* - Sticker de texto\n" +
      "🔹 *!s* (respondendo a mídia) - Sticker normal\n" +
      "🔹 *!s1* (respondendo a foto) - Sticker circular\n" +
      "🔹 *!s2* (respondendo a foto) - Sticker sem perder proporção\n" +
      "🔹 *!s3* (respondendo a foto) - Sticker redimensionado\n\n" +
      "🎬 *Stickers animados:*\n" +
      "🔹 *!s* (respondendo a vídeo) - Vídeo animado\n" +
      "🔹 *!s* (respondendo a gif) - GIF animado\n\n" +
      "💬 *Respondendo a mensagens:*\n" +
      "🔹 *!s* (respondendo a texto) - Sticker do texto\n" +
      "🔹 *!s* (respondendo a foto) - Sticker da foto\n" +
      "🔹 *!s* (respondendo a vídeo) - Sticker do vídeo\n\n" +
      "💡 *Como usar:*\n" +
      "1. **Texto:** !s Olá mundo!\n" +
      "2. **Mídia:** Responda foto/vídeo com !s\n" +
      "3. **Tipos:** Use !s1, !s2, !s3 com foto\n" +
      "4. **Responder:** Responda qualquer mensagem com !s\n\n" +
      "🎯 *Suporta:*\n" +
      "• Fotos (JPG, PNG, WebP)\n" +
      "• Vídeos até 8 segundos\n" +
      "• GIFs animados\n" +
      "• Texto qualquer\n" +
      "• Mensagens respondidas\n\n" +
      "✨ *Exemplos:*\n" +
      "• !s Bem vindo!\n" +
      "• !s (respondendo a foto)\n" +
      "• !s1 (respondendo a foto) → Círculo\n" +
      "• !s2 (respondendo a foto) → Proporção mantida\n" +
      "• !s (respondendo a mensagem de texto)"
    );
  }

  /**
   * 🎬 Obtém o tipo de mídia da mensagem
   */
  private getMediaType(context: CommandContextV2): 'image' | 'video' | null {
    if (!this.hasMedia(context)) return null;
    
    // Usar o mediaType do contexto se disponível (mais confiável)
    if (context.mediaType) {
      if (context.mediaType === 'image') return 'image';
      if (context.mediaType === 'video') return 'video';
    }
    
    // Fallback: verificar mensagem atual
    if (context.message?.message?.imageMessage) return 'image';
    if (context.message?.message?.videoMessage) return 'video';
    
    // Fallback: verificar mensagem respondida
    if (context.quotedMessage?.message?.imageMessage) return 'image';
    if (context.quotedMessage?.message?.videoMessage) return 'video';
    
    return null;
  }

  /**
   * ⏱️ Obtém duração do vídeo em segundos
   */
  private getVideoSeconds(context: CommandContextV2): number | null {
    // Verificar mensagem atual
    if (context.message?.message?.videoMessage?.seconds) {
      return context.message.message.videoMessage.seconds;
    }
    
    // Verificar mensagem respondida
    if (context.quotedMessage?.message?.videoMessage?.seconds) {
      return context.quotedMessage.message.videoMessage.seconds;
    }
    
    return null;
  }
}
