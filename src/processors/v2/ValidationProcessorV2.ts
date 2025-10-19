import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';
import { ValidationManagerV2 } from '@/core/v2/ValidationManagerV2';
import { ErrorHandlerV2 } from '@/core/v2/ErrorHandlerV2';

/**
 * ✅ VALIDATION PROCESSOR V2
 * 
 * Processador especializado para validação de dados no sistema V2.
 * Integra com ValidationManagerV2 para fornecer validações avançadas e contextuais.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface ValidationContext {
  userId: string;
  groupId?: string;
  messageId: string;
  timestamp: Date;
  source: 'message' | 'command' | 'api' | 'webhook';
  metadata: Record<string, any>;
}

export interface ValidationRule {
  field: string;
  required: boolean;
  type: 'string' | 'number' | 'boolean' | 'object' | 'date' | 'array';
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: RegExp;
  enum?: any[];
  custom?: (value: any, context: ValidationContext) => ValidationResult;
  message?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  data?: any;
}

export interface ValidationError {
  field: string;
  message: string;
  code: string;
  value: any;
  severity: 'error' | 'warning' | 'info';
}

export interface ValidationWarning {
  field: string;
  message: string;
  code: string;
  value: any;
  suggestion?: string;
}

export interface ValidationSchema {
  name: string;
  version: string;
  rules: ValidationRule[];
  dependencies?: string[];
  metadata?: Record<string, any>;
}

export interface ValidationReport {
  schemaName: string;
  context: ValidationContext;
  result: ValidationResult;
  executionTime: number;
  timestamp: Date;
  cacheHit: boolean;
}

@injectable()
export class ValidationProcessorV2 {
  private readonly validationCache = new Map<string, ValidationResult>();
  private readonly schemaRegistry = new Map<string, ValidationSchema>();
  private readonly validationHistory: ValidationReport[] = [];

  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor,
    @inject(TYPES.ValidationManagerV2) private validationManager: ValidationManagerV2,
    @inject(TYPES.ErrorHandlerV2) private errorHandler: ErrorHandlerV2
  ) {
    this.initializeDefaultSchemas();
  }

  /**
   * ✅ Valida dados com schema específico
   */
  public async validateWithSchema(
    data: any,
    schemaName: string,
    context: ValidationContext
  ): Promise<ValidationResult> {
    const startTime = process.hrtime.bigint();

    try {
      // 1. Verificar cache
      const cacheKey = this.generateCacheKey(data, schemaName, context);
      const cached = this.validationCache.get(cacheKey);
      if (cached) {
        this.recordValidation(schemaName, context, cached, 0, true);
        return cached;
      }

      // 2. Obter schema
      const schema = this.schemaRegistry.get(schemaName);
      if (!schema) {
        throw new Error(`Schema '${schemaName}' não encontrado`);
      }

      // 3. Executar validação
      const result = await this.executeValidation(data, schema, context);

      // 4. Cachear resultado
      this.validationCache.set(cacheKey, result);

      // 5. Registrar validação
      const executionTime = Number(process.hrtime.bigint() - startTime) / 1_000_000;
      this.recordValidation(schemaName, context, result, executionTime, false);

      return result;

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'ValidationProcessorV2',
        function: 'validateWithSchema',
        userId: context.userId,
        groupId: context.groupId,
        metadata: { schemaName, messageId: context.messageId }
      });

      throw error;
    } finally {
      this.performanceMonitor.recordExecutionTime('ValidationProcessorV2.validateWithSchema', startTime);
    }
  }

  /**
   * 🔍 Valida dados com múltiplos schemas
   */
  public async validateWithMultipleSchemas(
    data: any,
    schemaNames: string[],
    context: ValidationContext
  ): Promise<ValidationResult> {
    const startTime = process.hrtime.bigint();

    try {
      const results: ValidationResult[] = [];
      const combinedResult: ValidationResult = {
        valid: true,
        errors: [],
        warnings: []
      };

      // Validar com cada schema
      for (const schemaName of schemaNames) {
        const result = await this.validateWithSchema(data, schemaName, context);
        results.push(result);

        // Combinar resultados
        if (!result.valid) {
          combinedResult.valid = false;
        }
        combinedResult.errors.push(...result.errors);
        combinedResult.warnings.push(...result.warnings);
      }

      return combinedResult;

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'ValidationProcessorV2',
        function: 'validateWithMultipleSchemas',
        userId: context.userId,
        groupId: context.groupId,
        metadata: { schemaNames, messageId: context.messageId }
      });

      throw error;
    } finally {
      this.performanceMonitor.recordExecutionTime('ValidationProcessorV2.validateWithMultipleSchemas', startTime);
    }
  }

  /**
   * 🎯 Valida dados com validação inteligente
   */
  public async validateWithSmartDetection(
    data: any,
    context: ValidationContext
  ): Promise<ValidationResult> {
    const startTime = process.hrtime.bigint();

    try {
      // 1. Detectar tipo de dados
      const detectedType = this.detectDataType(data, context);

      // 2. Selecionar schema apropriado
      const schemaName = this.selectSchemaForType(detectedType, context);

      // 3. Validar com schema selecionado
      return await this.validateWithSchema(data, schemaName, context);

    } catch (error) {
      await this.errorHandler.handleError(error, {
        module: 'ValidationProcessorV2',
        function: 'validateWithSmartDetection',
        userId: context.userId,
        groupId: context.groupId,
        metadata: { messageId: context.messageId }
      });

      throw error;
    } finally {
      this.performanceMonitor.recordExecutionTime('ValidationProcessorV2.validateWithSmartDetection', startTime);
    }
  }

  /**
   * 📋 Registra novo schema
   */
  public registerSchema(schema: ValidationSchema): void {
    this.schemaRegistry.set(schema.name, schema);
    console.log(`📋 [ValidationProcessorV2] Schema '${schema.name}' registrado`);
  }

  /**
   * 📊 Obtém estatísticas de validação
   */
  public getValidationStats(): any {
    const totalValidations = this.validationHistory.length;
    const successfulValidations = this.validationHistory.filter(r => r.result.valid).length;
    const failedValidations = totalValidations - successfulValidations;
    const cacheHits = this.validationHistory.filter(r => r.cacheHit).length;
    const cacheHitRate = totalValidations > 0 ? (cacheHits / totalValidations) * 100 : 0;

    return {
      totalValidations,
      successfulValidations,
      failedValidations,
      successRate: totalValidations > 0 ? (successfulValidations / totalValidations) * 100 : 0,
      cacheHits,
      cacheHitRate,
      registeredSchemas: this.schemaRegistry.size,
      cachedResults: this.validationCache.size
    };
  }

  /**
   * 📈 Obtém histórico de validações
   */
  public getValidationHistory(limit: number = 100): ValidationReport[] {
    return this.validationHistory.slice(-limit);
  }

  /**
   * 🧹 Limpa cache de validações
   */
  public clearValidationCache(): void {
    this.validationCache.clear();
  }

  /**
   * ⚙️ Inicializa schemas padrão
   */
  private initializeDefaultSchemas(): void {
    // Schema para mensagens
    this.registerSchema({
      name: 'message',
      version: '1.0.0',
      rules: [
        {
          field: 'content',
          required: true,
          type: 'string',
          minLength: 1,
          maxLength: 4096
        },
        {
          field: 'type',
          required: true,
          type: 'string',
          enum: ['text', 'image', 'video', 'audio', 'document', 'sticker']
        },
        {
          field: 'timestamp',
          required: true,
          type: 'date'
        }
      ]
    });

    // Schema para comandos
    this.registerSchema({
      name: 'command',
      version: '1.0.0',
      rules: [
        {
          field: 'name',
          required: true,
          type: 'string',
          pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/
        },
        {
          field: 'args',
          required: false,
          type: 'array'
        },
        {
          field: 'userId',
          required: true,
          type: 'string',
          pattern: /^\d+@s\.whatsapp\.net$|^[a-zA-Z0-9]+@lid(\.whatsapp\.net)?$/
        }
      ]
    });

    // Schema para usuários
    this.registerSchema({
      name: 'user',
      version: '1.0.0',
      rules: [
        {
          field: 'jid',
          required: true,
          type: 'string',
          pattern: /^\d+@s\.whatsapp\.net$|^[a-zA-Z0-9]+@lid(\.whatsapp\.net)?$/
        },
        {
          field: 'name',
          required: true,
          type: 'string',
          minLength: 1,
          maxLength: 100
        },
        {
          field: 'level',
          required: false,
          type: 'string',
          enum: ['member', 'vip', 'moderator', 'admin', 'owner', 'bot']
        }
      ]
    });

    // Schema para grupos
    this.registerSchema({
      name: 'group',
      version: '1.0.0',
      rules: [
        {
          field: 'jid',
          required: true,
          type: 'string',
          pattern: /^\d+@g\.us$/
        },
        {
          field: 'name',
          required: true,
          type: 'string',
          minLength: 1,
          maxLength: 200
        },
        {
          field: 'participants',
          required: true,
          type: 'array'
        }
      ]
    });
  }

  /**
   * ⚡ Executa validação
   */
  private async executeValidation(
    data: any,
    schema: ValidationSchema,
    context: ValidationContext
  ): Promise<ValidationResult> {
    const result: ValidationResult = {
      valid: true,
      errors: [],
      warnings: []
    };

    // Validar cada regra
    for (const rule of schema.rules) {
      const fieldResult = await this.validateField(data, rule, context);
      
      if (!fieldResult.valid) {
        result.valid = false;
        result.errors.push(...fieldResult.errors);
      }
      
      result.warnings.push(...fieldResult.warnings);
    }

    return result;
  }

  /**
   * 🔍 Valida campo específico
   */
  private async validateField(
    data: any,
    rule: ValidationRule,
    context: ValidationContext
  ): Promise<ValidationResult> {
    const result: ValidationResult = {
      valid: true,
      errors: [],
      warnings: []
    };

    const value = this.getFieldValue(data, rule.field);

    // Verificar se é obrigatório
    if (rule.required && (value === undefined || value === null || value === '')) {
      result.valid = false;
      result.errors.push({
        field: rule.field,
        message: rule.message || `Campo '${rule.field}' é obrigatório`,
        code: 'REQUIRED_FIELD',
        value,
        severity: 'error'
      });
      return result;
    }

    // Se não é obrigatório e está vazio, pular validações
    if (!rule.required && (value === undefined || value === null || value === '')) {
      return result;
    }

    // Validar tipo
    if (rule.type && !this.validateType(value, rule.type)) {
      result.valid = false;
      result.errors.push({
        field: rule.field,
        message: rule.message || `Campo '${rule.field}' deve ser do tipo ${rule.type}`,
        code: 'INVALID_TYPE',
        value,
        severity: 'error'
      });
    }

    // Validar comprimento (string)
    if (rule.type === 'string' && typeof value === 'string') {
      if (rule.minLength && value.length < rule.minLength) {
        result.valid = false;
        result.errors.push({
          field: rule.field,
          message: rule.message || `Campo '${rule.field}' deve ter pelo menos ${rule.minLength} caracteres`,
          code: 'MIN_LENGTH',
          value,
          severity: 'error'
        });
      }
      if (rule.maxLength && value.length > rule.maxLength) {
        result.valid = false;
        result.errors.push({
          field: rule.field,
          message: rule.message || `Campo '${rule.field}' deve ter no máximo ${rule.maxLength} caracteres`,
          code: 'MAX_LENGTH',
          value,
          severity: 'error'
        });
      }
    }

    // Validar valor numérico
    if (rule.type === 'number' && typeof value === 'number') {
      if (rule.min !== undefined && value < rule.min) {
        result.valid = false;
        result.errors.push({
          field: rule.field,
          message: rule.message || `Campo '${rule.field}' deve ser maior ou igual a ${rule.min}`,
          code: 'MIN_VALUE',
          value,
          severity: 'error'
        });
      }
      if (rule.max !== undefined && value > rule.max) {
        result.valid = false;
        result.errors.push({
          field: rule.field,
          message: rule.message || `Campo '${rule.field}' deve ser menor ou igual a ${rule.max}`,
          code: 'MAX_VALUE',
          value,
          severity: 'error'
        });
      }
    }

    // Validar enum
    if (rule.enum && !rule.enum.includes(value)) {
      result.valid = false;
      result.errors.push({
        field: rule.field,
        message: rule.message || `Campo '${rule.field}' deve ser um dos valores: ${rule.enum.join(', ')}`,
        code: 'INVALID_ENUM',
        value,
        severity: 'error'
      });
    }

    // Validar padrão (regex)
    if (rule.pattern && typeof value === 'string' && !rule.pattern.test(value)) {
      result.valid = false;
      result.errors.push({
        field: rule.field,
        message: rule.message || `Campo '${rule.field}' não corresponde ao padrão esperado`,
        code: 'INVALID_PATTERN',
        value,
        severity: 'error'
      });
    }

    // Validação customizada
    if (rule.custom) {
      try {
        const customResult = rule.custom(value, context);
        if (!customResult.valid) {
          result.valid = false;
          result.errors.push(...customResult.errors);
        }
        result.warnings.push(...customResult.warnings);
      } catch (error) {
        result.valid = false;
        result.errors.push({
          field: rule.field,
          message: `Erro na validação customizada: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
          code: 'CUSTOM_VALIDATION_ERROR',
          value,
          severity: 'error'
        });
      }
    }

    return result;
  }

  /**
   * 🔍 Obtém valor do campo
   */
  private getFieldValue(data: any, field: string): any {
    if (field.includes('.')) {
      return this.getNestedValue(data, field);
    }
    return data[field];
  }

  /**
   * 🔍 Obtém valor aninhado
   */
  private getNestedValue(data: any, path: string): any {
    return path.split('.').reduce((obj, key) => obj?.[key], data);
  }

  /**
   * ✅ Valida tipo de dados
   */
  private validateType(value: any, expectedType: string): boolean {
    switch (expectedType) {
      case 'string':
        return typeof value === 'string';
      case 'number':
        return typeof value === 'number' && !isNaN(value);
      case 'boolean':
        return typeof value === 'boolean';
      case 'object':
        return typeof value === 'object' && value !== null && !Array.isArray(value);
      case 'array':
        return Array.isArray(value);
      case 'date':
        return value instanceof Date || !isNaN(Date.parse(value));
      default:
        return true;
    }
  }

  /**
   * 🎯 Detecta tipo de dados
   */
  private detectDataType(data: any, context: ValidationContext): string {
    // Lógica simplificada para detectar tipo
    if (context.source === 'command') return 'command';
    if (context.source === 'message') return 'message';
    if (data.jid && data.jid.includes('@g.us')) return 'group';
    if (data.jid && data.jid.includes('@s.whatsapp.net')) return 'user';
    return 'unknown';
  }

  /**
   * 🎯 Seleciona schema para tipo
   */
  private selectSchemaForType(type: string, context: ValidationContext): string {
    const schemaMap: Record<string, string> = {
      'command': 'command',
      'message': 'message',
      'user': 'user',
      'group': 'group'
    };
    return schemaMap[type] || 'message';
  }

  /**
   * 🔑 Gera chave de cache
   */
  private generateCacheKey(data: any, schemaName: string, context: ValidationContext): string {
    const dataHash = JSON.stringify(data);
    return `validation_${schemaName}_${context.userId}_${Buffer.from(dataHash).toString('base64').slice(0, 16)}`;
  }

  /**
   * 📝 Registra validação
   */
  private recordValidation(
    schemaName: string,
    context: ValidationContext,
    result: ValidationResult,
    executionTime: number,
    cacheHit: boolean
  ): void {
    const report: ValidationReport = {
      schemaName,
      context,
      result,
      executionTime,
      timestamp: new Date(),
      cacheHit
    };

    this.validationHistory.push(report);

    // Manter apenas os últimos 1000 registros
    if (this.validationHistory.length > 1000) {
      this.validationHistory.splice(0, this.validationHistory.length - 1000);
    }
  }
}
