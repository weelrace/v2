import { WASocket, downloadMediaMessage } from '@whiskeysockets/baileys';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

/**
 * 📱 MEDIA DOWNLOADER UTILITY
 * 
 * Utilitário para download de mídia do WhatsApp usando Baileys.
 * Suporta imagens, vídeos, áudios e documentos.
 */

export interface MediaDownloadResult {
  success: boolean;
  filePath?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  error?: string;
}

export class MediaDownloader {
  private static readonly MEDIA_DIR = path.join(process.cwd(), 'media');
  private static readonly MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
  private static readonly ALLOWED_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'audio/mpeg',
    'audio/ogg',
    'audio/wav'
  ];

  /**
   * 📥 Baixa mídia de uma mensagem
   */
  static async downloadMedia(
    sock: WASocket,
    message: any,
    userId: string,
    mediaType: 'profile' | 'sticker' | 'general' = 'general'
  ): Promise<MediaDownloadResult> {
    try {
      console.log(`📥 [MediaDownloader] Iniciando download para ${userId}, tipo: ${mediaType}`);
      
      // Log detalhado da estrutura da mensagem
      const messageStructure = {
        hasImageMessage: !!message.message?.imageMessage,
        hasVideoMessage: !!message.message?.videoMessage,
        hasAudioMessage: !!message.message?.audioMessage,
        hasDocumentMessage: !!message.message?.documentMessage,
        messageKeys: message.message ? Object.keys(message.message) : 'no message',
        hasCaption: !!(message.message?.imageMessage?.caption || message.message?.videoMessage?.caption || message.message?.documentMessage?.caption)
      };
      console.log(`📥 [MediaDownloader] Estrutura da mensagem:`, messageStructure);

      // Verificar se a mensagem tem mídia - CORRIGIDO
      const mediaMessage = message.message?.imageMessage || 
                          message.message?.videoMessage || 
                          message.message?.audioMessage ||
                          message.message?.documentMessage;

      // 🔧 CORREÇÃO: Verificação adicional para casos edge
      if (!mediaMessage) {
        console.error(`📥 [MediaDownloader] Nenhuma mídia encontrada na mensagem`);
        console.log(`📥 [MediaDownloader] DEBUG - Estrutura da mensagem:`, {
          hasMessage: !!message.message,
          messageKeys: message.message ? Object.keys(message.message) : 'no message',
          hasImageMessage: !!message.message?.imageMessage,
          hasVideoMessage: !!message.message?.videoMessage,
          hasDocumentMessage: !!message.message?.documentMessage
        });
        
        return {
          success: false,
          error: 'Mensagem não contém mídia'
        };
      }

      console.log(`📥 [MediaDownloader] Mídia encontrada:`, {
        type: message.message?.imageMessage ? 'image' : 
              message.message?.videoMessage ? 'video' : 
              message.message?.audioMessage ? 'audio' : 'document',
        hasMediaKey: !!mediaMessage.mediaKey,
        hasUrl: !!mediaMessage.url,
        caption: mediaMessage.caption || 'no caption'
      });

      // Extrair informações da mídia
      const mimeType = mediaMessage.mimetype || 'application/octet-stream';
      const fileSize = mediaMessage.fileLength || 0;

      // Validar tipo de arquivo
      if (!this.ALLOWED_TYPES.includes(mimeType)) {
        return {
          success: false,
          error: `Tipo de arquivo não suportado: ${mimeType}`
        };
      }

      // Validar tamanho do arquivo
      if (fileSize > this.MAX_FILE_SIZE) {
        return {
          success: false,
          error: `Arquivo muito grande: ${Math.round(fileSize / 1024 / 1024)}MB (máximo: 50MB)`
        };
      }

      // Criar diretório se não existir
      const mediaDir = path.join(this.MEDIA_DIR, mediaType);
      if (!existsSync(mediaDir)) {
        await mkdir(mediaDir, { recursive: true });
        console.log(`📁 [MediaDownloader] Diretório criado: ${mediaDir}`);
      }

      // Gerar nome do arquivo
      const timestamp = Date.now();
      const extension = this.getFileExtension(mimeType);
      const fileName = `${userId}_${timestamp}${extension}`;
      const filePath = path.join(mediaDir, fileName);

      // Baixar mídia usando a abordagem correta do Baileys
      console.log(`📥 [MediaDownloader] Baixando mídia: ${fileName}`);
      console.log(`📥 [MediaDownloader] Mídia details:`, {
        mimeType,
        fileSize,
        hasMediaKey: !!mediaMessage.mediaKey,
        hasUrl: !!mediaMessage.url
      });
      
      let buffer: Buffer;
      try {
        console.log(`📥 [MediaDownloader] Chamando downloadMediaMessage...`);
        const mediaData = await downloadMediaMessage(message, 'buffer', {});
        
        console.log(`📥 [MediaDownloader] Resultado do download:`, {
          hasData: !!mediaData,
          isBuffer: Buffer.isBuffer(mediaData),
          size: mediaData ? mediaData.length : 0
        });
        
        if (!mediaData || !Buffer.isBuffer(mediaData)) {
          console.error('❌ [MediaDownloader] Dados inválidos retornados pelo downloadMediaMessage');
          return {
            success: false,
            error: 'Falha ao baixar mídia - dados inválidos'
          };
        }
        buffer = mediaData;
      } catch (downloadError) {
        console.error('❌ [MediaDownloader] Erro no download:', downloadError);
        console.error('❌ [MediaDownloader] Stack trace:', downloadError instanceof Error ? downloadError.stack : 'No stack trace');
        return {
          success: false,
          error: `Erro ao baixar mídia: ${downloadError instanceof Error ? downloadError.message : 'Erro desconhecido'}`
        };
      }

      // Salvar arquivo
      await writeFile(filePath, buffer);

      console.log(`✅ [MediaDownloader] Mídia salva: ${filePath}`);

      return {
        success: true,
        filePath,
        fileName,
        fileSize: buffer.length,
        mimeType
      };

    } catch (error) {
      console.error('❌ [MediaDownloader] Erro ao baixar mídia:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
    }
  }

  /**
   * 🖼️ Baixa imagem de perfil
   */
  static async downloadProfileImage(
    sock: WASocket,
    message: any,
    userId: string
  ): Promise<MediaDownloadResult> {
    return this.downloadMedia(sock, message, userId, 'profile');
  }

  /**
   * 📄 Obtém extensão do arquivo baseado no MIME type
   */
  private static getFileExtension(mimeType: string): string {
    const extensions: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
      'video/mp4': '.mp4',
      'video/webm': '.webm',
      'audio/mpeg': '.mp3',
      'audio/ogg': '.ogg',
      'audio/wav': '.wav'
    };

    return extensions[mimeType] || '.bin';
  }

  /**
   * 🧹 Limpa arquivos antigos (opcional)
   */
  static async cleanupOldFiles(daysOld: number = 30): Promise<void> {
    try {
      // TODO: Implementar limpeza de arquivos antigos
      console.log(`🧹 [MediaDownloader] Limpeza de arquivos antigos (${daysOld} dias) - TODO`);
    } catch (error) {
      console.error('❌ [MediaDownloader] Erro na limpeza:', error);
    }
  }
}
