import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { IProcessedMediaData, IMediaContext, IOptimizedDataService, IMessageSaveData } from '@/types/complete.types';
import { RealDataExtractor } from './RealDataExtractor';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { MessageServiceV2 } from '@/services/v2/MessageServiceV2';
import { ErrorHandlerV2 } from '@/core/v2/ErrorHandlerV2';
import { ValidationManagerV2 } from '@/core/v2/ValidationManagerV2';

/**
 * 📱 MEDIA HANDLER V2
 * 
 * Handler especializado para processamento de mídia no sistema V2.
 * Gerencia imagens, vídeos, áudios, documentos e stickers.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface MediaContext {
  messageId: string;
  chatId: string;
  userId: string;
  groupId?: string;
  mediaType: MediaType;
  mediaData: MediaData;
  metadata: MediaMetadata;
  timestamp: Date;
}

export interface MediaData {
  url?: string;
  buffer?: Buffer;
  base64?: string;
  mimetype: string;
  filename?: string;
  size: number;
  duration?: number; // Para áudios e vídeos
  width?: number;    // Para imagens e vídeos
  height?: number;   // Para imagens e vídeos
}

export interface MediaMetadata {
  originalMessage: any;
  forwarded?: boolean;
  quoted?: boolean;
  caption?: string;
  isGroupMessage: boolean;
  userInfo?: {
    name: string;
    number: string;
  };
}

export enum MediaType {
  IMAGE = 'image',
  VIDEO = 'video',
  AUDIO = 'audio',
  DOCUMENT = 'document',
  STICKER = 'sticker',
  VOICE = 'voice',
  GIF = 'gif',
  UNKNOWN = 'unknown'
}

export interface MediaProcessingResult {
  success: boolean;
  mediaType: MediaType;
  processedData?: ProcessedMediaData;
  error?: string;
  metadata: MediaMetadata;
}

export interface ProcessedMediaData {
  url: string;
  thumbnailUrl?: string;
  optimizedSize: number;
  originalSize: number;
  compressionRatio: number;
  format: string;
  dimensions?: {
    width: number;
    height: number;
  };
}

@injectable()
export class MediaHandlerV2 {
  private realDataExtractor = new RealDataExtractor();
  private readonly supportedImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  private readonly supportedVideoTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/webm'];
  private readonly supportedAudioTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/m4a'];
  private readonly maxFileSize = 50 * 1024 * 1024; // 50MB
  private readonly maxImageSize = 10 * 1024 * 1024; // 10MB

  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor,
    @inject(TYPES.MessageServiceV2) private messageService: MessageServiceV2,
    @inject(TYPES.ErrorHandlerV2) private errorHandler: ErrorHandlerV2,
    @inject(TYPES.ValidationManagerV2) private validationManager: ValidationManagerV2
  ) {}

  /**
   * 📱 Processa mídia de uma mensagem
   */
  public async processMedia(context: MediaContext): Promise<MediaProcessingResult> {
    const startTime = process.hrtime.bigint();

    try {
      // 1. Validar contexto de mídia
      const validationResult = await this.validateMediaContext(context);
      if (!validationResult.valid) {
        return {
          success: false,
          mediaType: context.mediaType,
          error: validationResult.errors[0]?.message || 'Validação de mídia falhou',
          metadata: context.metadata
        };
      }

      // 2. Detectar tipo de mídia
      const detectedType = this.detectMediaType(context.mediaData);
      if (detectedType === MediaType.UNKNOWN) {
        return {
          success: false,
          mediaType: context.mediaType,
          error: 'Tipo de mídia não suportado',
          metadata: context.metadata
        };
      }

      // 3. Processar mídia baseado no tipo
      const processedData = await this.processByType(context, detectedType);

      // 4. Salvar mídia processada
      await this.saveProcessedMedia(context, processedData);

      return {
        success: true,
        mediaType: detectedType,
        processedData,
        metadata: context.metadata
      };

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'MediaHandlerV2',
        function: 'processMedia',
        userId: context.userId,
        groupId: context.groupId,
        metadata: { mediaType: context.mediaType }
      });

      return {
        success: false,
        mediaType: context.mediaType,
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        metadata: context.metadata
      };
    } finally {
      this.performanceMonitor.recordExecutionTime('MediaHandlerV2.processMedia', startTime);
    }
  }

  /**
   * 🔍 Detecta tipo de mídia baseado nos dados
   */
  private detectMediaType(mediaData: MediaData): MediaType {
    const mimetype = mediaData.mimetype.toLowerCase();

    if (this.supportedImageTypes.includes(mimetype)) {
      return MediaType.IMAGE;
    }
    if (this.supportedVideoTypes.includes(mimetype)) {
      return MediaType.VIDEO;
    }
    if (this.supportedAudioTypes.includes(mimetype)) {
      return MediaType.AUDIO;
    }
    if (mimetype === 'image/webp' && mediaData.filename?.includes('sticker')) {
      return MediaType.STICKER;
    }
    if (mimetype === 'audio/ogg' || mimetype === 'audio/m4a') {
      return MediaType.VOICE;
    }
    if (mimetype === 'image/gif') {
      return MediaType.GIF;
    }
    if (mimetype.includes('application/') || mimetype.includes('text/')) {
      return MediaType.DOCUMENT;
    }

    return MediaType.UNKNOWN;
  }

  /**
   * ✅ Valida contexto de mídia
   */
  private async validateMediaContext(context: MediaContext): Promise<any> {
    const rules = [
      {
        field: 'messageId',
        required: true,
        type: 'string' as const,
        minLength: 1
      },
      {
        field: 'chatId',
        required: true,
        type: 'string' as const,
        minLength: 10
      },
      {
        field: 'userId',
        required: true,
        type: 'string' as const,
        minLength: 10
      },
      {
        field: 'mediaType',
        required: true,
        type: 'string' as const,
        enum: Object.values(MediaType)
      },
      {
        field: 'mediaData',
        required: true,
        type: 'object' as const,
        custom: (value: any) => this.validateMediaData(value)
      }
    ];

    return this.validationManager.validate(context, rules, context);
  }

  /**
   * ✅ Valida dados de mídia
   */
  private validateMediaData(mediaData: MediaData): any {
    const result: any = {
      valid: true,
      errors: [],
      warnings: []
    };

    // Verificar tamanho do arquivo
    if (mediaData.size > this.maxFileSize) {
      result.valid = false;
      result.errors.push({
        field: 'mediaData.size',
        message: `Arquivo muito grande. Máximo: ${this.maxFileSize / 1024 / 1024}MB`,
        code: 'FILE_TOO_LARGE',
        value: mediaData.size
      });
    }

    // Verificar se tem dados
    if (!mediaData.url && !mediaData.buffer && !mediaData.base64) {
      result.valid = false;
      result.errors.push({
        field: 'mediaData',
        message: 'Dados de mídia são obrigatórios (url, buffer ou base64)',
        code: 'MISSING_MEDIA_DATA',
        value: mediaData
      });
    }

    // Verificar mimetype
    if (!mediaData.mimetype) {
      result.valid = false;
      result.errors.push({
        field: 'mediaData.mimetype',
        message: 'Mimetype é obrigatório',
        code: 'MISSING_MIMETYPE',
        value: mediaData.mimetype
      });
    }

    return result;
  }

  /**
   * 🔄 Processa mídia baseado no tipo
   */
  private async processByType(context: MediaContext, mediaType: MediaType): Promise<ProcessedMediaData> {
    switch (mediaType) {
      case MediaType.IMAGE:
        return await this.processImage(context);
      case MediaType.VIDEO:
        return await this.processVideo(context);
      case MediaType.AUDIO:
      case MediaType.VOICE:
        return await this.processAudio(context);
      case MediaType.STICKER:
        return await this.processSticker(context);
      case MediaType.GIF:
        return await this.processGif(context);
      case MediaType.DOCUMENT:
        return await this.processDocument(context);
      default:
        throw new Error(`Tipo de mídia não suportado: ${mediaType}`);
    }
  }

  /**
   * 🖼️ Processa imagem
   */
  private async processImage(context: MediaContext): Promise<ProcessedMediaData> {
    const { mediaData } = context;
    
    // Verificar se precisa otimizar
    const needsOptimization = mediaData.size > this.maxImageSize;
    
    if (needsOptimization) {
      // TODO: Implementar otimização de imagem
      console.log(`🖼️ [MediaHandlerV2] Otimizando imagem de ${mediaData.size} bytes`);
    }

    return {
      url: mediaData.url || 'data:' + mediaData.mimetype + ';base64,' + mediaData.base64,
      optimizedSize: mediaData.size,
      originalSize: mediaData.size,
      compressionRatio: 1.0,
      format: mediaData.mimetype.split('/')[1],
      dimensions: {
        width: mediaData.width || 0,
        height: mediaData.height || 0
      }
    };
  }

  /**
   * 🎥 Processa vídeo
   */
  private async processVideo(context: MediaContext): Promise<ProcessedMediaData> {
    const { mediaData } = context;
    
    // TODO: Implementar processamento de vídeo
    console.log(`🎥 [MediaHandlerV2] Processando vídeo de ${mediaData.size} bytes`);

    return {
      url: mediaData.url || 'data:' + mediaData.mimetype + ';base64,' + mediaData.base64,
      thumbnailUrl: undefined, // TODO: Gerar thumbnail
      optimizedSize: mediaData.size,
      originalSize: mediaData.size,
      compressionRatio: 1.0,
      format: mediaData.mimetype.split('/')[1],
      dimensions: {
        width: mediaData.width || 0,
        height: mediaData.height || 0
      }
    };
  }

  /**
   * 🎵 Processa áudio
   */
  private async processAudio(context: MediaContext): Promise<ProcessedMediaData> {
    const { mediaData } = context;
    
    // TODO: Implementar processamento de áudio
    console.log(`🎵 [MediaHandlerV2] Processando áudio de ${mediaData.size} bytes`);

    return {
      url: mediaData.url || 'data:' + mediaData.mimetype + ';base64,' + mediaData.base64,
      optimizedSize: mediaData.size,
      originalSize: mediaData.size,
      compressionRatio: 1.0,
      format: mediaData.mimetype.split('/')[1]
    };
  }

  /**
   * 😀 Processa sticker
   */
  private async processSticker(context: MediaContext): Promise<ProcessedMediaData> {
    const { mediaData } = context;
    
    // Stickers geralmente não precisam de processamento
    console.log(`😀 [MediaHandlerV2] Processando sticker de ${mediaData.size} bytes`);

    return {
      url: mediaData.url || 'data:' + mediaData.mimetype + ';base64,' + mediaData.base64,
      optimizedSize: mediaData.size,
      originalSize: mediaData.size,
      compressionRatio: 1.0,
      format: 'webp',
      dimensions: {
        width: mediaData.width || 512,
        height: mediaData.height || 512
      }
    };
  }

  /**
   * 🎬 Processa GIF
   */
  private async processGif(context: MediaContext): Promise<ProcessedMediaData> {
    const { mediaData } = context;
    
    // TODO: Implementar processamento de GIF
    console.log(`🎬 [MediaHandlerV2] Processando GIF de ${mediaData.size} bytes`);

    return {
      url: mediaData.url || 'data:' + mediaData.mimetype + ';base64,' + mediaData.base64,
      optimizedSize: mediaData.size,
      originalSize: mediaData.size,
      compressionRatio: 1.0,
      format: 'gif',
      dimensions: {
        width: mediaData.width || 0,
        height: mediaData.height || 0
      }
    };
  }

  /**
   * 📄 Processa documento
   */
  private async processDocument(context: MediaContext): Promise<ProcessedMediaData> {
    const { mediaData } = context;
    
    // Documentos geralmente não precisam de processamento
    console.log(`📄 [MediaHandlerV2] Processando documento de ${mediaData.size} bytes`);

    return {
      url: mediaData.url || 'data:' + mediaData.mimetype + ';base64,' + mediaData.base64,
      optimizedSize: mediaData.size,
      originalSize: mediaData.size,
      compressionRatio: 1.0,
      format: mediaData.mimetype.split('/')[1]
    };
  }

  /**
   * 💾 Salva mídia processada
   */
  private async saveProcessedMedia(context: MediaContext, processedData: ProcessedMediaData): Promise<void> {
    try {
      // TODO: Implementar salvamento em storage (AWS S3, Google Cloud, etc.)
      console.log(`💾 [MediaHandlerV2] Salvando mídia processada: ${processedData.url}`);
      
      // ✅ IMPLEMENTAÇÃO REAL - Salvar mídia no banco
      try {
        const { container } = await import('@/config/container-v2');
        const { TYPES } = await import('@/config/container-v2');
        const { OptimizedDataService } = await import('@/services/OptimizedDataService');
        
        const optimizedDataService = container.get<IOptimizedDataService>(TYPES.OptimizedDataService);
        const messageData: IMessageSaveData = {
          messageId: context.messageId,
          context: {
            type: 'group',
            jid: context.chatId
          },
          content: (processedData as any).caption || '',
          type: (processedData as any).type || 'media',
          senderJid: context.userId,
          senderName: (context as any).userName || 'Usuário',
          isFromMe: false,
          media: {
            type: (processedData as any).type || 'media',
            url: (processedData as any).url,
            caption: (processedData as any).caption,
            mimetype: (processedData as any).mimetype
          },
          mentions: [],
          quotedMessage: null
        };
        
        await optimizedDataService.saveMessage(messageData);
        console.log('✅ [MediaHandlerV2] Mídia salva no banco de dados');
      } catch (error) {
        console.error('❌ [MediaHandlerV2] Erro ao salvar mídia:', error);
      }
      //   from: context.userId,
      //   content: {
      //     type: 'media',
      //     mediaType: context.mediaType,
      //     data: processedData
      //   },
      //   metadata: {
      //     processed: true,
      //     originalSize: processedData.originalSize,
      //     optimizedSize: processedData.optimizedSize
      //   }
      // });
    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'MediaHandlerV2',
        function: 'saveProcessedMedia',
        userId: context.userId,
        groupId: context.groupId
      });
    }
  }

  /**
   * 🔍 Extrai mídia de mensagem do Baileys
   */
  public extractMediaFromMessage(message: any): MediaContext | null {
    try {
      const messageContent = message.message;
      if (!messageContent) return null;

      let mediaData: MediaData | null = null;
      let mediaType: MediaType = MediaType.UNKNOWN;

      // Verificar imagem
      if (messageContent.imageMessage) {
        const img = messageContent.imageMessage;
        mediaData = {
          url: img.url,
          mimetype: img.mimetype || 'image/jpeg',
          size: img.fileLength || 0,
          width: img.width,
          height: img.height
        };
        mediaType = MediaType.IMAGE;
      }
      // Verificar vídeo
      else if (messageContent.videoMessage) {
        const vid = messageContent.videoMessage;
        mediaData = {
          url: vid.url,
          mimetype: vid.mimetype || 'video/mp4',
          size: vid.fileLength || 0,
          width: vid.width,
          height: vid.height,
          duration: vid.seconds
        };
        mediaType = MediaType.VIDEO;
      }
      // Verificar áudio
      else if (messageContent.audioMessage) {
        const aud = messageContent.audioMessage;
        mediaData = {
          url: aud.url,
          mimetype: aud.mimetype || 'audio/ogg',
          size: aud.fileLength || 0,
          duration: aud.seconds
        };
        mediaType = MediaType.AUDIO;
      }
      // Verificar documento
      else if (messageContent.documentMessage) {
        const doc = messageContent.documentMessage;
        mediaData = {
          url: doc.url,
          mimetype: doc.mimetype || 'application/octet-stream',
          size: doc.fileLength || 0,
          filename: doc.fileName
        };
        mediaType = MediaType.DOCUMENT;
      }
      // Verificar sticker
      else if (messageContent.stickerMessage) {
        const stk = messageContent.stickerMessage;
        mediaData = {
          url: stk.url,
          mimetype: 'image/webp',
          size: stk.fileLength || 0,
          width: stk.width,
          height: stk.height
        };
        mediaType = MediaType.STICKER;
      }

      if (!mediaData) return null;

      return {
        messageId: message.key.id,
        chatId: message.key.remoteJid,
        userId: message.key.participant || message.key.remoteJid,
        groupId: message.key.remoteJid.includes('@g.us') ? message.key.remoteJid : undefined,
        mediaType,
        mediaData,
        metadata: {
          originalMessage: message,
          isGroupMessage: message.key.remoteJid.includes('@g.us'),
          caption: messageContent.imageMessage?.caption || 
                   messageContent.videoMessage?.caption || 
                   messageContent.documentMessage?.caption
        },
        timestamp: new Date()
      };
    } catch (error) {
      console.error('❌ [MediaHandlerV2] Erro ao extrair mídia:', error);
      return null;
    }
  }

  /**
   * 📊 Obtém estatísticas de mídia
   */
  public getMediaStats(): any {
    return {
      supportedImageTypes: this.supportedImageTypes.length,
      supportedVideoTypes: this.supportedVideoTypes.length,
      supportedAudioTypes: this.supportedAudioTypes.length,
      maxFileSize: this.maxFileSize,
      maxImageSize: this.maxImageSize
    };
  }

  /**
   * 🧹 Limpa mídia temporária
   */
  public async cleanupTempMedia(): Promise<void> {
    // TODO: Implementar limpeza de arquivos temporários
    console.log('🧹 [MediaHandlerV2] Limpando mídia temporária');
  }
}
