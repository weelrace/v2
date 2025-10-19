import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ErrorHandlerV2 } from '@/core/v2/ErrorHandlerV2';
import { ValidationManagerV2 } from '@/core/v2/ValidationManagerV2';

/**
 * 📤 RESPONSE PROCESSOR V2
 * 
 * Processador especializado para formatação e envio de respostas no sistema V2.
 * Gerencia diferentes tipos de respostas, formatação e entrega de mensagens.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface ResponseContext {
  userId: string;
  groupId?: string;
  messageId: string;
  originalMessageId?: string;
  timestamp: Date;
  isGroupMessage: boolean;
  userLevel: string;
  botLevel: string;
  metadata: Record<string, any>;
  sock: any;
  chatId: string;
}

export interface ResponseData {
  type: ResponseType;
  content: any;
  options?: ResponseOptions;
  metadata?: ResponseMetadata;
}

export interface ResponseOptions {
  replyToMessage?: boolean;
  mentionUser?: boolean;
  silent?: boolean;
  priority?: 'low' | 'normal' | 'high' | 'urgent';
  retryCount?: number;
  timeout?: number;
  format?: 'text' | 'markdown' | 'html';
  language?: string;
}

export interface ResponseMetadata {
  source: string;
  version: string;
  processingTime: number;
  cacheHit: boolean;
  retryAttempts: number;
  deliveryStatus: 'pending' | 'sent' | 'delivered' | 'failed';
  error?: string;
}

export enum ResponseType {
  TEXT = 'text',
  IMAGE = 'image',
  VIDEO = 'video',
  AUDIO = 'audio',
  DOCUMENT = 'document',
  STICKER = 'sticker',
  LOCATION = 'location',
  CONTACT = 'contact',
  LIST = 'list',
  BUTTONS = 'buttons',
  TEMPLATE = 'template',
  INTERACTIVE = 'interactive'
}

export interface FormattedResponse {
  type: ResponseType;
  content: any;
  formattedContent: any;
  deliveryOptions: any;
  metadata: ResponseMetadata;
}

export interface ResponseTemplate {
  name: string;
  version: string;
  type: ResponseType;
  template: any;
  variables: string[];
  validation: any;
}

export interface ResponseQueue {
  id: string;
  responses: QueuedResponse[];
  priority: 'low' | 'normal' | 'high' | 'urgent';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: Date;
  processedAt?: Date;
  error?: string;
}

export interface QueuedResponse {
  id: string;
  context: ResponseContext;
  data: ResponseData;
  options: ResponseOptions;
  attempts: number;
  maxAttempts: number;
  nextRetry?: Date;
  status: 'pending' | 'processing' | 'sent' | 'failed';
  error?: string;
}

@injectable()
export class ResponseProcessorV2 {
  private readonly responseCache = new Map<string, FormattedResponse>();
  private readonly responseQueue = new Map<string, ResponseQueue>();
  private readonly responseTemplates = new Map<string, ResponseTemplate>();
  private readonly responseHistory: FormattedResponse[] = [];

  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ErrorHandlerV2) private errorHandler: ErrorHandlerV2,
    @inject(TYPES.ValidationManagerV2) private validationManager: ValidationManagerV2
  ) {
    this.initializeDefaultTemplates();
  }

  /**
   * 📤 Processa e formata resposta
   */
  public async processResponse(
    context: ResponseContext,
    data: ResponseData
  ): Promise<FormattedResponse> {
    const startTime = process.hrtime.bigint();

    try {
      // 1. Validar dados de resposta
      const validationResult = await this.validateResponseData(data, context);
      if (!validationResult.valid) {
        throw new Error(`Dados de resposta inválidos: ${validationResult.errors[0]?.message}`);
      }

      // 2. Verificar cache
      const cacheKey = this.generateCacheKey(context, data);
      const cached = this.responseCache.get(cacheKey);
      if (cached) {
        return cached;
      }

      // 3. Formatar resposta
      const formattedResponse = await this.formatResponse(context, data);

      // 4. Cachear resposta
      this.responseCache.set(cacheKey, formattedResponse);

      // 5. Registrar histórico
      this.responseHistory.push(formattedResponse);

      return formattedResponse;

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'ResponseProcessorV2',
        function: 'processResponse',
        userId: context.userId,
        groupId: context.groupId,
        metadata: { messageId: context.messageId, responseType: data.type }
      });

      throw error;
    } finally {
      this.performanceMonitor.recordExecutionTime('ResponseProcessorV2.processResponse', startTime);
    }
  }

  /**
   * 📋 Processa resposta com template
   */
  public async processResponseWithTemplate(
    context: ResponseContext,
    templateName: string,
    variables: Record<string, any>
  ): Promise<FormattedResponse> {
    const startTime = process.hrtime.bigint();

    try {
      // 1. Obter template
      const template = this.responseTemplates.get(templateName);
      if (!template) {
        throw new Error(`Template '${templateName}' não encontrado`);
      }

      // 2. Validar variáveis
      const validationResult = await this.validateTemplateVariables(template, variables);
      if (!validationResult.valid) {
        throw new Error(`Variáveis do template inválidas: ${validationResult.errors[0]?.message}`);
      }

      // 3. Renderizar template
      const renderedContent = this.renderTemplate(template, variables);

      // 4. Criar dados de resposta
      const responseData: ResponseData = {
        type: template.type,
        content: renderedContent,
        metadata: {
          source: 'template',
          version: template.version,
          processingTime: 0,
          cacheHit: false,
          retryAttempts: 0,
          deliveryStatus: 'pending'
        }
      };

      // 5. Processar resposta
      return await this.processResponse(context, responseData);

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'ResponseProcessorV2',
        function: 'processResponseWithTemplate',
        userId: context.userId,
        groupId: context.groupId,
        metadata: { templateName, messageId: context.messageId }
      });

      throw error;
    } finally {
      this.performanceMonitor.recordExecutionTime('ResponseProcessorV2.processResponseWithTemplate', startTime);
    }
  }

  /**
   * 📤 Envia resposta para fila
   */
  public async queueResponse(
    context: ResponseContext,
    data: ResponseData,
    options: ResponseOptions = {}
  ): Promise<string> {
    const queueId = this.generateQueueId();
    const responseId = this.generateResponseId();

    const queuedResponse: QueuedResponse = {
      id: responseId,
      context,
      data,
      options: {
        priority: 'normal',
        retryCount: 3,
        timeout: 30000,
        format: 'text',
        language: 'pt-BR',
        ...options
      },
      attempts: 0,
      maxAttempts: options.retryCount || 3,
      status: 'pending'
    };

    // Criar ou obter fila
    let queue = this.responseQueue.get(queueId);
    if (!queue) {
      queue = {
        id: queueId,
        responses: [],
        priority: options.priority || 'normal',
        status: 'pending',
        createdAt: new Date()
      };
      this.responseQueue.set(queueId, queue);
    }

    queue.responses.push(queuedResponse);

    // Processar fila em background
    this.processQueue(queueId).catch(error => {
      console.error(`❌ [ResponseProcessorV2] Erro ao processar fila ${queueId}:`, error);
    });

    return responseId;
  }

  /**
   * 📊 Obtém estatísticas do processador
   */
  public getProcessorStats(): any {
    const totalResponses = this.responseHistory.length;
    const successfulResponses = this.responseHistory.filter(r => r.metadata.deliveryStatus === 'sent').length;
    const failedResponses = this.responseHistory.filter(r => r.metadata.deliveryStatus === 'failed').length;
    const cacheHits = this.responseHistory.filter(r => r.metadata.cacheHit).length;
    const cacheHitRate = totalResponses > 0 ? (cacheHits / totalResponses) * 100 : 0;

    return {
      totalResponses,
      successfulResponses,
      failedResponses,
      successRate: totalResponses > 0 ? (successfulResponses / totalResponses) * 100 : 0,
      cacheHits,
      cacheHitRate,
      activeQueues: this.responseQueue.size,
      registeredTemplates: this.responseTemplates.size,
      cachedResponses: this.responseCache.size
    };
  }

  /**
   * 📋 Registra novo template
   */
  public registerTemplate(template: ResponseTemplate): void {
    this.responseTemplates.set(template.name, template);
    console.log(`📋 [ResponseProcessorV2] Template '${template.name}' registrado`);
  }

  /**
   * 🧹 Limpa cache de respostas
   */
  public clearResponseCache(): void {
    this.responseCache.clear();
  }

  /**
   * ⚙️ Inicializa templates padrão
   */
  private initializeDefaultTemplates(): void {
    // Template para mensagem de boas-vindas
    this.registerTemplate({
      name: 'welcome',
      version: '1.0.0',
      type: ResponseType.TEXT,
      template: {
        text: '🎉 Bem-vindo(a) ao grupo, {userName}! Esperamos que você se divirta aqui!'
      },
      variables: ['userName'],
      validation: {
        userName: { type: 'string', required: true }
      }
    });

    // Template para comando de ajuda
    this.registerTemplate({
      name: 'help',
      version: '1.0.0',
      type: ResponseType.TEXT,
      template: {
        text: '📋 **Comandos disponíveis:**\n\n{commands}\n\n💡 Use `!comando` para executar um comando.'
      },
      variables: ['commands'],
      validation: {
        commands: { type: 'string', required: true }
      }
    });

    // Template para erro
    this.registerTemplate({
      name: 'error',
      version: '1.0.0',
      type: ResponseType.TEXT,
      template: {
        text: '❌ Ocorreu um erro: {errorMessage}\n\n🔧 Tente novamente ou contate um administrador.'
      },
      variables: ['errorMessage'],
      validation: {
        errorMessage: { type: 'string', required: true }
      }
    });

    // Template para sucesso
    this.registerTemplate({
      name: 'success',
      version: '1.0.0',
      type: ResponseType.TEXT,
      template: {
        text: '✅ {successMessage}'
      },
      variables: ['successMessage'],
      validation: {
        successMessage: { type: 'string', required: true }
      }
    });
  }

  /**
   * ✅ Valida dados de resposta
   */
  private async validateResponseData(data: ResponseData, context: ResponseContext): Promise<any> {
    const rules = [
      {
        field: 'type',
        required: true,
        type: 'string' as const,
        enum: Object.values(ResponseType)
      },
      {
        field: 'content',
        required: true,
        type: 'object' as const
      }
    ];

    return this.validationManager.validate(data, rules, context);
  }

  /**
   * ✅ Valida variáveis do template
   */
  private async validateTemplateVariables(template: ResponseTemplate, variables: Record<string, any>): Promise<any> {
    const rules = template.variables.map(variable => ({
      field: variable,
      required: true,
      type: 'string' as const
    }));

    return this.validationManager.validate(variables, rules, {});
  }

  /**
   * 🎨 Formata resposta
   */
  private async formatResponse(context: ResponseContext, data: ResponseData): Promise<FormattedResponse> {
    const startTime = process.hrtime.bigint();

    let formattedContent: any;
    let deliveryOptions: any = {};

    switch (data.type) {
      case ResponseType.TEXT:
        formattedContent = await this.formatTextResponse(data.content, context);
        break;
      case ResponseType.IMAGE:
        formattedContent = await this.formatImageResponse(data.content, context);
        break;
      case ResponseType.VIDEO:
        formattedContent = await this.formatVideoResponse(data.content, context);
        break;
      case ResponseType.AUDIO:
        formattedContent = await this.formatAudioResponse(data.content, context);
        break;
      case ResponseType.DOCUMENT:
        formattedContent = await this.formatDocumentResponse(data.content, context);
        break;
      case ResponseType.STICKER:
        formattedContent = await this.formatStickerResponse(data.content, context);
        break;
      case ResponseType.LIST:
        formattedContent = await this.formatListResponse(data.content, context);
        break;
      case ResponseType.BUTTONS:
        formattedContent = await this.formatButtonsResponse(data.content, context);
        break;
      default:
        formattedContent = data.content;
    }

    // Configurar opções de entrega
    deliveryOptions = this.configureDeliveryOptions(context, data.options);

    const processingTime = Number(process.hrtime.bigint() - startTime) / 1_000_000;

    return {
      type: data.type,
      content: data.content,
      formattedContent,
      deliveryOptions,
      metadata: {
        source: 'ResponseProcessorV2',
        version: '2.0.0',
        processingTime,
        cacheHit: false,
        retryAttempts: 0,
        deliveryStatus: 'pending',
        ...data.metadata
      }
    };
  }

  /**
   * 📝 Formata resposta de texto
   */
  private async formatTextResponse(content: any, context: ResponseContext): Promise<any> {
    let text = content.text || content;

    // Aplicar formatação baseada no contexto
    if (context.isGroupMessage) {
      text = this.formatForGroup(text, context);
    }

    // Aplicar formatação de linguagem
    text = this.applyLanguageFormatting(text, context);

    return { text };
  }

  /**
   * 🖼️ Formata resposta de imagem
   */
  private async formatImageResponse(content: any, context: ResponseContext): Promise<any> {
    return {
      image: {
        url: content.url,
        caption: content.caption || '',
        mimetype: content.mimetype || 'image/jpeg'
      }
    };
  }

  /**
   * 🎥 Formata resposta de vídeo
   */
  private async formatVideoResponse(content: any, context: ResponseContext): Promise<any> {
    return {
      video: {
        url: content.url,
        caption: content.caption || '',
        mimetype: content.mimetype || 'video/mp4'
      }
    };
  }

  /**
   * 🎵 Formata resposta de áudio
   */
  private async formatAudioResponse(content: any, context: ResponseContext): Promise<any> {
    return {
      audio: {
        url: content.url,
        mimetype: content.mimetype || 'audio/mpeg'
      }
    };
  }

  /**
   * 📄 Formata resposta de documento
   */
  private async formatDocumentResponse(content: any, context: ResponseContext): Promise<any> {
    return {
      document: {
        url: content.url,
        filename: content.filename || 'document',
        mimetype: content.mimetype || 'application/octet-stream'
      }
    };
  }

  /**
   * 😀 Formata resposta de sticker
   */
  private async formatStickerResponse(content: any, context: ResponseContext): Promise<any> {
    return {
      sticker: {
        url: content.url,
        mimetype: 'image/webp'
      }
    };
  }

  /**
   * 📋 Formata resposta de lista
   */
  private async formatListResponse(content: any, context: ResponseContext): Promise<any> {
    return {
      list: {
        title: content.title || 'Lista',
        description: content.description || '',
        buttonText: content.buttonText || 'Ver opções',
        sections: content.sections || []
      }
    };
  }

  /**
   * 🔘 Formata resposta de botões
   */
  private async formatButtonsResponse(content: any, context: ResponseContext): Promise<any> {
    return {
      buttons: {
        text: content.text || 'Escolha uma opção:',
        buttons: content.buttons || []
      }
    };
  }

  /**
   * 👥 Formata para grupo
   */
  private formatForGroup(text: string, context: ResponseContext): string {
    // Adicionar menção se necessário
    if (context.userId) {
      text = `@${context.userId.split('@')[0]} ${text}`;
    }
    return text;
  }

  /**
   * 🌐 Aplica formatação de linguagem
   */
  private applyLanguageFormatting(text: string, context: ResponseContext): string {
    // TODO: Implementar formatação baseada na linguagem
    return text;
  }

  /**
   * ⚙️ Configura opções de entrega
   */
  private configureDeliveryOptions(context: ResponseContext, options?: ResponseOptions): any {
    return {
      to: context.groupId || context.userId,
      replyTo: options?.replyToMessage ? context.messageId : undefined,
      silent: options?.silent || false,
      priority: options?.priority || 'normal',
      timeout: options?.timeout || 30000
    };
  }

  /**
   * 🎨 Renderiza template
   */
  private renderTemplate(template: ResponseTemplate, variables: Record<string, any>): any {
    let rendered = JSON.parse(JSON.stringify(template.template));

    // Substituir variáveis
    const replaceVariables = (obj: any): any => {
      if (typeof obj === 'string') {
        return obj.replace(/\{(\w+)\}/g, (match, key) => {
          return variables[key] || match;
        });
      } else if (Array.isArray(obj)) {
        return obj.map(replaceVariables);
      } else if (typeof obj === 'object' && obj !== null) {
        const result: any = {};
        for (const [key, value] of Object.entries(obj)) {
          result[key] = replaceVariables(value);
        }
        return result;
      }
      return obj;
    };

    return replaceVariables(rendered);
  }

  /**
   * 📤 Processa fila de respostas
   */
  private async processQueue(queueId: string): Promise<void> {
    const queue = this.responseQueue.get(queueId);
    if (!queue) return;

    queue.status = 'processing';

    try {
      for (const response of queue.responses) {
        if (response.status === 'pending') {
          await this.processQueuedResponse(response);
        }
      }

      queue.status = 'completed';
      queue.processedAt = new Date();

    } catch (error) {
      queue.status = 'failed';
      queue.error = error instanceof Error ? error.message : 'Erro desconhecido';
    }
  }

  /**
   * 📤 Processa resposta da fila
   */
  private async processQueuedResponse(response: QueuedResponse): Promise<void> {
    try {
      response.status = 'processing';
      response.attempts++;

      // Processar resposta
      const formattedResponse = await this.processResponse(response.context, response.data);

      // Enviar resposta real
      if (response.context.sock && response.context.chatId) {
        await response.context.sock.sendMessage(response.context.chatId, {
          text: formattedResponse.content
        });
        console.log(`📤 [ResponseProcessorV2] Resposta enviada: ${formattedResponse.type}`);
      } else {
        console.log(`⚠️ [ResponseProcessorV2] Não foi possível enviar resposta - sock ou chatId ausente`);
      }

      response.status = 'sent';

    } catch (error) {
      response.error = error instanceof Error ? error.message : 'Erro desconhecido';

      if (response.attempts < response.maxAttempts) {
        response.status = 'pending';
        response.nextRetry = new Date(Date.now() + 5000); // 5 segundos
      } else {
        response.status = 'failed';
      }
    }
  }

  /**
   * 🆔 Gera ID da fila
   */
  private generateQueueId(): string {
    return `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 🆔 Gera ID da resposta
   */
  private generateResponseId(): string {
    return `response_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 🔑 Gera chave de cache
   */
  private generateCacheKey(context: ResponseContext, data: ResponseData): string {
    const dataHash = JSON.stringify(data);
    return `response_${context.userId}_${Buffer.from(dataHash).toString('base64').slice(0, 16)}`;
  }
}
