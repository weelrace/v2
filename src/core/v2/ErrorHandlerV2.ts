import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { CommandLogServiceV2 } from '@/services/v2/CommandLogServiceV2';

/**
 * ⚠️ ERROR HANDLER V2
 * 
 * Gerenciador centralizado de erros para o sistema V2.
 * Captura, categoriza, registra e trata erros de forma inteligente.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface ErrorContext {
  userId?: string;
  groupId?: string;
  commandName?: string;
  module?: string;
  function?: string;
  timestamp?: Date;
  metadata?: any;
  retryAttempt?: number;
  maxRetries?: number;
  finalAttempt?: boolean;
}

export interface ErrorInfo {
  id: string;
  type: ErrorType;
  severity: ErrorSeverity;
  message: string;
  stack?: string;
  context: ErrorContext;
  timestamp: Date;
  resolved: boolean;
  resolution?: string;
  retryCount: number;
  maxRetries: number;
}

export enum ErrorType {
  VALIDATION = 'validation',
  PERMISSION = 'permission',
  DATABASE = 'database',
  NETWORK = 'network',
  BAILEYS = 'baileys',
  COMMAND = 'command',
  SERVICE = 'service',
  UNKNOWN = 'unknown'
}

export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export interface ErrorHandlerConfig {
  enableLogging: boolean;
  enableRetry: boolean;
  maxRetries: number;
  retryDelay: number;
  enableNotification: boolean;
  notificationThreshold: ErrorSeverity;
  enableMetrics: boolean;
}

@injectable()
export class ErrorHandlerV2 {
  private readonly errors = new Map<string, ErrorInfo>();
  private readonly retryQueue = new Map<string, { count: number; nextRetry: Date }>();
  private readonly config: ErrorHandlerConfig;

  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor,
    @inject(TYPES.CommandLogServiceV2) private commandLogService: CommandLogServiceV2
  ) {
    this.config = {
      enableLogging: true,
      enableRetry: true,
      maxRetries: 3,
      retryDelay: 1000,
      enableNotification: true,
      notificationThreshold: ErrorSeverity.HIGH,
      enableMetrics: true
    };

    // Processar fila de retry a cada 30 segundos
    setInterval(() => this.processRetryQueue(), 30 * 1000);
  }

  /**
   * 🚨 Captura e processa um erro
   */
  public async handleError(
    error: Error | any,
    context: ErrorContext = {},
    options: Partial<ErrorHandlerConfig> = {}
  ): Promise<ErrorInfo> {
    const startTime = process.hrtime.bigint();

    try {
      const config = { ...this.config, ...options };
      const errorInfo = this.createErrorInfo(error, context);

      // 1. Registrar erro
      this.errors.set(errorInfo.id, errorInfo);

      // 2. Log do erro
      if (config.enableLogging) {
        await this.logError(errorInfo);
      }

      // 3. Verificar se deve tentar novamente
      if (config.enableRetry && this.shouldRetry(errorInfo)) {
        this.scheduleRetry(errorInfo, config);
      }

      // 4. Notificar se necessário
      if (config.enableNotification && this.shouldNotify(errorInfo, config)) {
        await this.notifyError(errorInfo);
      }

      // 5. Registrar métricas
      if (config.enableMetrics) {
        this.recordErrorMetrics(errorInfo);
      }

      return errorInfo;

    } finally {
      this.performanceMonitor.recordExecutionTime('ErrorHandlerV2.handleError', startTime);
    }
  }

  /**
   * 🔄 Tenta executar uma função com retry automático
   */
  public async executeWithRetry<T>(
    fn: () => Promise<T>,
    context: ErrorContext = {},
    maxRetries: number = 3,
    delay: number = 1000
  ): Promise<T> {
    let lastError: Error | any;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;

        if (attempt < maxRetries) {
          const errorInfo = await this.handleError(error, {
            ...context,
            retryAttempt: attempt,
            maxRetries
          });

          if (errorInfo.severity === ErrorSeverity.CRITICAL) {
            break; // Não tentar novamente para erros críticos
          }

          // Aguardar antes da próxima tentativa
          await this.sleep(delay * attempt);
        }
      }
    }

    // Se chegou aqui, todas as tentativas falharam
    await this.handleError(lastError, {
      ...context,
      retryAttempt: maxRetries,
      maxRetries,
      finalAttempt: true
    });

    throw lastError;
  }

  /**
   * 📝 Cria informações estruturadas do erro
   */
  private createErrorInfo(error: Error | any, context: ErrorContext): ErrorInfo {
    const id = this.generateErrorId();
    const type = this.categorizeError(error);
    const severity = this.determineSeverity(error, type);
    const message = this.extractMessage(error);

    return {
      id,
      type,
      severity,
      message,
      stack: error.stack,
      context: {
        ...context,
        timestamp: new Date()
      },
      timestamp: new Date(),
      resolved: false,
      retryCount: 0,
      maxRetries: this.config.maxRetries
    };
  }

  /**
   * 🏷️ Categoriza o tipo de erro
   */
  private categorizeError(error: Error | any): ErrorType {
    const message = error.message?.toLowerCase() || '';
    const name = error.name?.toLowerCase() || '';

    if (message.includes('validation') || message.includes('invalid')) {
      return ErrorType.VALIDATION;
    }
    if (message.includes('permission') || message.includes('unauthorized')) {
      return ErrorType.PERMISSION;
    }
    if (message.includes('database') || message.includes('mongodb') || message.includes('connection')) {
      return ErrorType.DATABASE;
    }
    if (message.includes('network') || message.includes('timeout') || message.includes('fetch')) {
      return ErrorType.NETWORK;
    }
    if (message.includes('baileys') || message.includes('whatsapp')) {
      return ErrorType.BAILEYS;
    }
    if (message.includes('command') || message.includes('execute')) {
      return ErrorType.COMMAND;
    }
    if (message.includes('service') || message.includes('inject')) {
      return ErrorType.SERVICE;
    }

    return ErrorType.UNKNOWN;
  }

  /**
   * ⚡ Determina a severidade do erro
   */
  private determineSeverity(error: Error | any, type: ErrorType): ErrorSeverity {
    const message = error.message?.toLowerCase() || '';

    // Erros críticos
    if (type === ErrorType.DATABASE && message.includes('connection')) {
      return ErrorSeverity.CRITICAL;
    }
    if (message.includes('fatal') || message.includes('critical')) {
      return ErrorSeverity.CRITICAL;
    }

    // Erros de alta severidade
    if (type === ErrorType.BAILEYS || type === ErrorType.SERVICE) {
      return ErrorSeverity.HIGH;
    }
    if (message.includes('unauthorized') || message.includes('forbidden')) {
      return ErrorSeverity.HIGH;
    }

    // Erros de média severidade
    if (type === ErrorType.PERMISSION || type === ErrorType.COMMAND) {
      return ErrorSeverity.MEDIUM;
    }
    if (message.includes('timeout') || message.includes('retry')) {
      return ErrorSeverity.MEDIUM;
    }

    // Erros de baixa severidade
    if (type === ErrorType.VALIDATION) {
      return ErrorSeverity.LOW;
    }

    return ErrorSeverity.MEDIUM;
  }

  /**
   * 💬 Extrai mensagem do erro
   */
  private extractMessage(error: Error | any): string {
    if (error instanceof Error) {
      return error.message;
    }
    if (typeof error === 'string') {
      return error;
    }
    if (error?.message) {
      return error.message;
    }
    if (error?.toString) {
      return error.toString();
    }

    return 'Erro desconhecido';
  }

  /**
   * 🔑 Gera ID único para o erro
   */
  private generateErrorId(): string {
    return `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 📋 Registra erro no log
   */
  private async logError(errorInfo: ErrorInfo): Promise<void> {
    const logLevel = this.getLogLevel(errorInfo.severity);
    const logMessage = this.formatLogMessage(errorInfo);

    console[logLevel](logMessage);

    // Registrar no serviço de log
    try {
      await this.commandLogService.createLog({
        level: logLevel,
        module: errorInfo.context.module || 'ErrorHandlerV2',
        message: errorInfo.message,
        data: {
          errorId: errorInfo.id,
          type: errorInfo.type,
          severity: errorInfo.severity,
          context: errorInfo.context,
          stack: errorInfo.stack
        },
        userId: errorInfo.context.userId,
        groupId: errorInfo.context.groupId,
        timestamp: errorInfo.timestamp
      });
    } catch (logError) {
      console.error('❌ [ErrorHandlerV2] Erro ao registrar log:', logError);
    }
  }

  /**
   * 📊 Obtém nível de log baseado na severidade
   */
  private getLogLevel(severity: ErrorSeverity): 'log' | 'warn' | 'error' {
    switch (severity) {
      case ErrorSeverity.LOW:
        return 'log';
      case ErrorSeverity.MEDIUM:
        return 'warn';
      case ErrorSeverity.HIGH:
      case ErrorSeverity.CRITICAL:
        return 'error';
      default:
        return 'error';
    }
  }

  /**
   * 📝 Formata mensagem de log
   */
  private formatLogMessage(errorInfo: ErrorInfo): string {
    const context = errorInfo.context;
    const contextStr = context.commandName ? `[${context.commandName}]` : '';
    const moduleStr = context.module ? `[${context.module}]` : '';
    const severityStr = `[${errorInfo.severity.toUpperCase()}]`;

    return `⚠️ ${severityStr} ${moduleStr} ${contextStr} ${errorInfo.message}`;
  }

  /**
   * 🔄 Verifica se deve tentar novamente
   */
  private shouldRetry(errorInfo: ErrorInfo): boolean {
    if (errorInfo.severity === ErrorSeverity.CRITICAL) {
      return false;
    }
    if (errorInfo.type === ErrorType.PERMISSION || errorInfo.type === ErrorType.VALIDATION) {
      return false;
    }
    if (errorInfo.retryCount >= errorInfo.maxRetries) {
      return false;
    }

    return true;
  }

  /**
   * ⏰ Agenda retry do erro
   */
  private scheduleRetry(errorInfo: ErrorInfo, config: ErrorHandlerConfig): void {
    const retryKey = errorInfo.id;
    const retryCount = errorInfo.retryCount + 1;
    const delay = config.retryDelay * retryCount;
    const nextRetry = new Date(Date.now() + delay);

    this.retryQueue.set(retryKey, {
      count: retryCount,
      nextRetry
    });

    console.log(`🔄 [ErrorHandlerV2] Agendado retry ${retryCount}/${config.maxRetries} para ${nextRetry.toISOString()}`);
  }

  /**
   * 🔔 Verifica se deve notificar
   */
  private shouldNotify(errorInfo: ErrorInfo, config: ErrorHandlerConfig): boolean {
    const severityOrder = {
      [ErrorSeverity.LOW]: 1,
      [ErrorSeverity.MEDIUM]: 2,
      [ErrorSeverity.HIGH]: 3,
      [ErrorSeverity.CRITICAL]: 4
    };

    return severityOrder[errorInfo.severity] >= severityOrder[config.notificationThreshold];
  }

  /**
   * 📢 Notifica sobre erro
   */
  private async notifyError(errorInfo: ErrorInfo): Promise<void> {
    // TODO: Implementar notificação via Discord, Slack, etc.
    console.warn(`🚨 [ErrorHandlerV2] NOTIFICAÇÃO: ${errorInfo.message} (${errorInfo.severity})`);
  }

  /**
   * 📈 Registra métricas do erro
   */
  private recordErrorMetrics(errorInfo: ErrorInfo): void {
    // TODO: Implementar métricas detalhadas
    this.performanceMonitor.recordMetric(`error.${errorInfo.type}`, 1);
    this.performanceMonitor.recordMetric(`error.${errorInfo.severity}`, 1);
  }

  /**
   * 🔄 Processa fila de retry
   */
  private async processRetryQueue(): Promise<void> {
    const now = new Date();
    const readyToRetry: string[] = [];

    for (const [key, retryInfo] of this.retryQueue.entries()) {
      if (now >= retryInfo.nextRetry) {
        readyToRetry.push(key);
      }
    }

    for (const key of readyToRetry) {
      const errorInfo = this.errors.get(key);
      if (errorInfo) {
        errorInfo.retryCount++;
        this.errors.set(key, errorInfo);
        this.retryQueue.delete(key);

        console.log(`🔄 [ErrorHandlerV2] Retry ${errorInfo.retryCount}/${errorInfo.maxRetries} para erro ${key}`);
      }
    }
  }

  /**
   * ⏳ Aguarda um tempo específico
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 📊 Obtém estatísticas de erros
   */
  public getErrorStats(): any {
    const stats = {
      total: this.errors.size,
      byType: {} as Record<ErrorType, number>,
      bySeverity: {} as Record<ErrorSeverity, number>,
      retryQueue: this.retryQueue.size,
      resolved: 0
    };

    for (const errorInfo of this.errors.values()) {
      stats.byType[errorInfo.type] = (stats.byType[errorInfo.type] || 0) + 1;
      stats.bySeverity[errorInfo.severity] = (stats.bySeverity[errorInfo.severity] || 0) + 1;
      if (errorInfo.resolved) {
        stats.resolved++;
      }
    }

    return stats;
  }

  /**
   * 🔍 Obtém erro por ID
   */
  public getError(id: string): ErrorInfo | undefined {
    return this.errors.get(id);
  }

  /**
   * ✅ Marca erro como resolvido
   */
  public resolveError(id: string, resolution: string): boolean {
    const errorInfo = this.errors.get(id);
    if (errorInfo) {
      errorInfo.resolved = true;
      errorInfo.resolution = resolution;
      this.errors.set(id, errorInfo);
      return true;
    }
    return false;
  }

  /**
   * 🧹 Limpa erros antigos
   */
  public cleanOldErrors(maxAge: number = 24 * 60 * 60 * 1000): void {
    const now = Date.now();
    const toDelete: string[] = [];

    for (const [key, errorInfo] of this.errors.entries()) {
      if (now - errorInfo.timestamp.getTime() > maxAge) {
        toDelete.push(key);
      }
    }

    toDelete.forEach(key => this.errors.delete(key));
    console.log(`🧹 [ErrorHandlerV2] Removidos ${toDelete.length} erros antigos`);
  }
}
