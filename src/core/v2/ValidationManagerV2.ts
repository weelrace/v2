import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * ✅ VALIDATION MANAGER V2
 * 
 * Gerenciador centralizado de validações para o sistema V2.
 * Valida dados, comandos, permissões e contextos de forma consistente.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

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
  value?: any;
  expected?: any;
}

export interface ValidationWarning {
  field: string;
  message: string;
  code: string;
  value?: any;
  suggestion?: string;
}

export interface ValidationContext {
  userId?: string;
  groupId?: string;
  commandName?: string;
  isGroupMessage?: boolean;
  userLevel?: string;
  metadata?: any;
}

export interface ValidationRule {
  field: string;
  required?: boolean;
  type?: 'string' | 'number' | 'boolean' | 'array' | 'object' | 'date';
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: RegExp;
  enum?: any[];
  custom?: (value: any, context: ValidationContext) => ValidationResult;
  message?: string;
}

@injectable()
export class ValidationManagerV2 {
  private readonly validationCache = new Map<string, ValidationResult>();
  private readonly customValidators = new Map<string, (value: any, context: ValidationContext) => ValidationResult>();

  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor
  ) {
    this.initializeDefaultValidators();
  }

  /**
   * 🔍 Valida dados com base em regras
   */
  public async validate(
    data: any,
    rules: ValidationRule[],
    context: ValidationContext = {}
  ): Promise<ValidationResult> {
    const startTime = process.hrtime.bigint();

    try {
      const cacheKey = this.generateCacheKey(data, rules, context);
      
      // Verificar cache
      if (this.validationCache.has(cacheKey)) {
        return this.validationCache.get(cacheKey)!;
      }

      const result: ValidationResult = {
        valid: true,
        errors: [],
        warnings: [],
        data: data
      };

      // Validar cada regra
      for (const rule of rules) {
        const fieldResult = await this.validateField(data, rule, context);
        
        if (!fieldResult.valid) {
          result.valid = false;
          result.errors.push(...fieldResult.errors);
        }
        
        result.warnings.push(...fieldResult.warnings);
      }

      // Cache do resultado
      this.validationCache.set(cacheKey, result);

      return result;

    } finally {
      this.performanceMonitor.recordExecutionTime('ValidationManagerV2.validate', startTime);
    }
  }

  /**
   * 🔍 Valida um campo específico
   */
  private async validateField(
    data: any,
    rule: ValidationRule,
    context: ValidationContext
  ): Promise<ValidationResult> {
    const value = this.getFieldValue(data, rule.field);
    const result: ValidationResult = {
      valid: true,
      errors: [],
      warnings: [],
      data: value
    };

    // 1. Verificar se é obrigatório
    if (rule.required && (value === undefined || value === null || value === '')) {
      result.valid = false;
      result.errors.push({
        field: rule.field,
        message: rule.message || `Campo '${rule.field}' é obrigatório`,
        code: 'REQUIRED',
        value
      });
      return result;
    }

    // Se não é obrigatório e está vazio, pular outras validações
    if (!rule.required && (value === undefined || value === null || value === '')) {
      return result;
    }

    // 2. Verificar tipo
    if (rule.type && !this.validateType(value, rule.type)) {
      result.valid = false;
      result.errors.push({
        field: rule.field,
        message: rule.message || `Campo '${rule.field}' deve ser do tipo ${rule.type}`,
        code: 'INVALID_TYPE',
        value,
        expected: rule.type
      });
      return result;
    }

    // 3. Verificar comprimento (string)
    if (rule.type === 'string' && typeof value === 'string') {
      if (rule.minLength && value.length < rule.minLength) {
        result.valid = false;
        result.errors.push({
          field: rule.field,
          message: rule.message || `Campo '${rule.field}' deve ter pelo menos ${rule.minLength} caracteres`,
          code: 'MIN_LENGTH',
          value,
          expected: rule.minLength
        });
      }

      if (rule.maxLength && value.length > rule.maxLength) {
        result.valid = false;
        result.errors.push({
          field: rule.field,
          message: rule.message || `Campo '${rule.field}' deve ter no máximo ${rule.maxLength} caracteres`,
          code: 'MAX_LENGTH',
          value,
          expected: rule.maxLength
        });
      }
    }

    // 4. Verificar valor numérico
    if (rule.type === 'number' && typeof value === 'number') {
      if (rule.min !== undefined && value < rule.min) {
        result.valid = false;
        result.errors.push({
          field: rule.field,
          message: rule.message || `Campo '${rule.field}' deve ser maior ou igual a ${rule.min}`,
          code: 'MIN_VALUE',
          value,
          expected: rule.min
        });
      }

      if (rule.max !== undefined && value > rule.max) {
        result.valid = false;
        result.errors.push({
          field: rule.field,
          message: rule.message || `Campo '${rule.field}' deve ser menor ou igual a ${rule.max}`,
          code: 'MAX_VALUE',
          value,
          expected: rule.max
        });
      }
    }

    // 5. Verificar padrão regex
    if (rule.pattern && typeof value === 'string' && !rule.pattern.test(value)) {
      result.valid = false;
      result.errors.push({
        field: rule.field,
        message: rule.message || `Campo '${rule.field}' não corresponde ao padrão esperado`,
        code: 'PATTERN_MISMATCH',
        value,
        expected: rule.pattern.toString()
      });
    }

    // 6. Verificar enum
    if (rule.enum && !rule.enum.includes(value)) {
      result.valid = false;
      result.errors.push({
        field: rule.field,
        message: rule.message || `Campo '${rule.field}' deve ser um dos valores: ${rule.enum.join(', ')}`,
        code: 'INVALID_ENUM',
        value,
        expected: rule.enum
      });
    }

    // 7. Validação customizada
    if (rule.custom) {
      const customResult = await rule.custom(value, context);
      if (!customResult.valid) {
        result.valid = false;
        result.errors.push(...customResult.errors);
      }
      result.warnings.push(...customResult.warnings);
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
   * ✅ Valida tipo de dado
   */
  private validateType(value: any, expectedType: string): boolean {
    switch (expectedType) {
      case 'string':
        return typeof value === 'string';
      case 'number':
        return typeof value === 'number' && !isNaN(value);
      case 'boolean':
        return typeof value === 'boolean';
      case 'array':
        return Array.isArray(value);
      case 'object':
        return typeof value === 'object' && value !== null && !Array.isArray(value);
      case 'date':
        return value instanceof Date || !isNaN(Date.parse(value));
      default:
        return true;
    }
  }

  /**
   * 🚀 Valida comando
   */
  public async validateCommand(
    commandName: string,
    args: string[],
    context: ValidationContext
  ): Promise<ValidationResult> {
    const rules: ValidationRule[] = [
      {
        field: 'commandName',
        required: true,
        type: 'string',
        minLength: 1,
        maxLength: 50,
        pattern: /^[a-zA-Z0-9_]+$/
      },
      {
        field: 'args',
        type: 'array',
        custom: (value: any) => this.validateCommandArgs(value, commandName, context)
      }
    ];

    return this.validate({ commandName, args }, rules, context);
  }

  /**
   * 🔍 Valida argumentos do comando
   */
  private validateCommandArgs(
    args: string[],
    commandName: string,
    context: ValidationContext
  ): ValidationResult {
    const result: ValidationResult = {
      valid: true,
      errors: [],
      warnings: [],
      data: args
    };

    // Validações específicas por comando
    switch (commandName) {
      case 'banir':
        if (args.length === 0) {
          result.valid = false;
          result.errors.push({
            field: 'args',
            message: 'Comando banir requer pelo menos um argumento (usuário)',
            code: 'MISSING_REQUIRED_ARG',
            value: args
          });
        }
        break;

      case 'advertir':
        if (args.length < 2) {
          result.valid = false;
          result.errors.push({
            field: 'args',
            message: 'Comando advertir requer usuário e motivo',
            code: 'MISSING_REQUIRED_ARG',
            value: args
          });
        }
        break;

      case 'mute':
        if (args.length < 2) {
          result.valid = false;
          result.errors.push({
            field: 'args',
            message: 'Comando mute requer usuário e duração',
            code: 'MISSING_REQUIRED_ARG',
            value: args
          });
        }
        break;
    }

    return result;
  }

  /**
   * 👤 Valida contexto de usuário
   */
  public async validateUserContext(context: ValidationContext): Promise<ValidationResult> {
    const rules: ValidationRule[] = [
      {
        field: 'userId',
        required: true,
        type: 'string',
        minLength: 10,
        pattern: /^\d+@s\.whatsapp\.net$/
      },
      {
        field: 'groupId',
        type: 'string',
        pattern: /^\d+@g\.us$/,
        custom: (value: any, ctx: ValidationContext) => {
          if (ctx.isGroupMessage && !value) {
            return {
              valid: false,
              errors: [{
                field: 'groupId',
                message: 'groupId é obrigatório para mensagens de grupo',
                code: 'REQUIRED_FOR_GROUP',
                value
              }],
              warnings: []
            };
          }
          return { valid: true, errors: [], warnings: [] };
        }
      },
      {
        field: 'commandName',
        type: 'string',
        minLength: 1,
        maxLength: 50
      },
      {
        field: 'isGroupMessage',
        type: 'boolean'
      },
      {
        field: 'userLevel',
        type: 'string',
        enum: ['member', 'admin', 'owner', 'bot']
      }
    ];

    return this.validate(context, rules, context);
  }

  /**
   * 📱 Valida JID do WhatsApp
   */
  public validateJID(jid: string): ValidationResult {
    const result: ValidationResult = {
      valid: true,
      errors: [],
      warnings: [],
      data: jid
    };

    if (!jid) {
      result.valid = false;
      result.errors.push({
        field: 'jid',
        message: 'JID é obrigatório',
        code: 'REQUIRED',
        value: jid
      });
      return result;
    }

    const jidPattern = /^\d+@(s\.whatsapp\.net|g\.us)$/;
    if (!jidPattern.test(jid)) {
      result.valid = false;
      result.errors.push({
        field: 'jid',
        message: 'JID deve estar no formato correto do WhatsApp',
        code: 'INVALID_JID_FORMAT',
        value: jid,
        expected: 'número@s.whatsapp.net ou número@g.us'
      });
    }

    return result;
  }

  /**
   * 📝 Valida mensagem
   */
  public validateMessage(message: any): ValidationResult {
    const result: ValidationResult = {
      valid: true,
      errors: [],
      warnings: [],
      data: message
    };

    if (!message) {
      result.valid = false;
      result.errors.push({
        field: 'message',
        message: 'Mensagem é obrigatória',
        code: 'REQUIRED',
        value: message
      });
      return result;
    }

    if (typeof message !== 'object') {
      result.valid = false;
      result.errors.push({
        field: 'message',
        message: 'Mensagem deve ser um objeto',
        code: 'INVALID_TYPE',
        value: message,
        expected: 'object'
      });
      return result;
    }

    // Verificar campos obrigatórios da mensagem
    const requiredFields = ['key', 'message'];
    for (const field of requiredFields) {
      if (!message[field]) {
        result.valid = false;
        result.errors.push({
          field: `message.${field}`,
          message: `Campo '${field}' é obrigatório na mensagem`,
          code: 'REQUIRED',
          value: message[field]
        });
      }
    }

    return result;
  }

  /**
   * 🔧 Inicializa validadores padrão
   */
  private initializeDefaultValidators(): void {
    // Validador de telefone brasileiro
    this.customValidators.set('phone_br', (value: any) => {
      const phonePattern = /^(\+55)?\s?\(?[1-9]{2}\)?\s?[0-9]{4,5}-?[0-9]{4}$/;
      return {
        valid: phonePattern.test(value),
        errors: phonePattern.test(value) ? [] : [{
          field: 'phone',
          message: 'Telefone deve estar no formato brasileiro',
          code: 'INVALID_PHONE_FORMAT',
          value
        }],
        warnings: []
      };
    });

    // Validador de email
    this.customValidators.set('email', (value: any) => {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return {
        valid: emailPattern.test(value),
        errors: emailPattern.test(value) ? [] : [{
          field: 'email',
          message: 'Email deve estar em formato válido',
          code: 'INVALID_EMAIL_FORMAT',
          value
        }],
        warnings: []
      };
    });
  }

  /**
   * 🔑 Gera chave de cache
   */
  private generateCacheKey(data: any, rules: ValidationRule[], context: ValidationContext): string {
    const dataStr = JSON.stringify(data);
    const rulesStr = JSON.stringify(rules.map(r => ({ field: r.field, type: r.type, required: r.required })));
    const contextStr = JSON.stringify(context);
    return `val_${Buffer.from(dataStr + rulesStr + contextStr).toString('base64').substr(0, 32)}`;
  }

  /**
   * 🔧 Registra validador customizado
   */
  public registerValidator(name: string, validator: (value: any, context: ValidationContext) => ValidationResult): void {
    this.customValidators.set(name, validator);
  }

  /**
   * 🔍 Obtém validador customizado
   */
  public getValidator(name: string): ((value: any, context: ValidationContext) => ValidationResult) | undefined {
    return this.customValidators.get(name);
  }

  /**
   * 🧹 Limpa cache de validação
   */
  public clearCache(): void {
    this.validationCache.clear();
  }

  /**
   * 📊 Obtém estatísticas de validação
   */
  public getStats(): any {
    return {
      cacheSize: this.validationCache.size,
      customValidators: this.customValidators.size,
      memoryUsage: process.memoryUsage().heapUsed
    };
  }
}
