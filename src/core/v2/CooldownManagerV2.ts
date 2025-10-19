import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * ⏱️ COOLDOWN MANAGER V2
 * 
 * Gerenciador avançado de cooldowns para comandos e funcionalidades.
 * Suporta cooldowns globais, por usuário, por grupo e por comando.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface CooldownConfig {
  global?: number;           // Cooldown global (segundos)
  user?: number;             // Cooldown por usuário (segundos)
  group?: number;            // Cooldown por grupo (segundos)
  command?: number;          // Cooldown por comando (segundos)
  maxUsagePerHour?: number;  // Máximo de usos por hora
  maxUsagePerDay?: number;   // Máximo de usos por dia
  resetOnError?: boolean;    // Reset cooldown em caso de erro
}

export interface CooldownContext {
  userId: string;
  groupId?: string;
  commandName: string;
  isGroupMessage: boolean;
}

export interface CooldownResult {
  allowed: boolean;
  reason?: string;
  cooldownRemaining?: number;
  nextAvailableAt?: Date;
  usageCount?: {
    hour: number;
    day: number;
    maxHour?: number;
    maxDay?: number;
  };
}

export interface CooldownEntry {
  lastUsed: number;
  usageCount: {
    hour: number;
    day: number;
    lastReset: Date;
  };
  errors: number;
  lastError?: Date;
}

@injectable()
export class CooldownManagerV2 {
  private readonly cooldowns = new Map<string, CooldownEntry>();
  private readonly globalCooldowns = new Map<string, number>();
  private readonly groupCooldowns = new Map<string, number>();
  private readonly commandCooldowns = new Map<string, number>();

  constructor(
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor
  ) {
    // Limpar cooldowns expirados a cada 5 minutos
    setInterval(() => this.cleanExpiredCooldowns(), 5 * 60 * 1000);
  }

  /**
   * 🔍 Verifica se pode executar com base no cooldown - DESABILITADO PARA EXECUÇÃO LIVRE
   */
  public async checkCooldown(
    context: CooldownContext,
    config: CooldownConfig
  ): Promise<CooldownResult> {
    // 🚀 COOLDOWN COMPLETAMENTE DESABILITADO - SEMPRE PERMITIR
    console.log('🚀 [CooldownManagerV2] ⚡ EXECUÇÃO LIVRE ATIVADA - SEM COOLDOWN');
    
    return {
      allowed: true,
      usageCount: {
        hour: 0,
        day: 0,
        maxHour: 999999,
        maxDay: 999999
      }
    };
  }

  /**
   * 🌍 Verifica cooldown global
   */
  private checkGlobalCooldown(
    context: CooldownContext,
    config: CooldownConfig,
    now: number
  ): CooldownResult {
    if (!config.global || config.global <= 0) {
      return { allowed: true };
    }

    const globalKey = `global:${context.commandName}`;
    const lastUsed = this.globalCooldowns.get(globalKey);

    if (lastUsed) {
      const timeSinceLastUse = now - lastUsed;
      const cooldownMs = config.global * 1000;

      if (timeSinceLastUse < cooldownMs) {
        const remaining = Math.ceil((cooldownMs - timeSinceLastUse) / 1000);
        return {
          allowed: false,
          reason: `Cooldown global ativo. Aguarde ${remaining} segundos`,
          cooldownRemaining: remaining,
          nextAvailableAt: new Date(now + cooldownMs)
        };
      }
    }

    return { allowed: true };
  }

  /**
   * 👥 Verifica cooldown por grupo
   */
  private checkGroupCooldown(
    context: CooldownContext,
    config: CooldownConfig,
    now: number
  ): CooldownResult {
    if (!config.group || config.group <= 0 || !context.isGroupMessage || !context.groupId) {
      return { allowed: true };
    }

    const groupKey = `group:${context.groupId}:${context.commandName}`;
    const lastUsed = this.groupCooldowns.get(groupKey);

    if (lastUsed) {
      const timeSinceLastUse = now - lastUsed;
      const cooldownMs = config.group * 1000;

      if (timeSinceLastUse < cooldownMs) {
        const remaining = Math.ceil((cooldownMs - timeSinceLastUse) / 1000);
        return {
          allowed: false,
          reason: `Cooldown do grupo ativo. Aguarde ${remaining} segundos`,
          cooldownRemaining: remaining,
          nextAvailableAt: new Date(now + cooldownMs)
        };
      }
    }

    return { allowed: true };
  }

  /**
   * ⚡ Verifica cooldown por comando
   */
  private checkCommandCooldown(
    context: CooldownContext,
    config: CooldownConfig,
    now: number
  ): CooldownResult {
    if (!config.command || config.command <= 0) {
      return { allowed: true };
    }

    const commandKey = `command:${context.commandName}`;
    const lastUsed = this.commandCooldowns.get(commandKey);

    if (lastUsed) {
      const timeSinceLastUse = now - lastUsed;
      const cooldownMs = config.command * 1000;

      if (timeSinceLastUse < cooldownMs) {
        const remaining = Math.ceil((cooldownMs - timeSinceLastUse) / 1000);
        return {
          allowed: false,
          reason: `Cooldown do comando ativo. Aguarde ${remaining} segundos`,
          cooldownRemaining: remaining,
          nextAvailableAt: new Date(now + cooldownMs)
        };
      }
    }

    return { allowed: true };
  }

  /**
   * 👤 Verifica cooldown por usuário
   */
  private checkUserCooldown(
    context: CooldownContext,
    config: CooldownConfig,
    now: number,
    cooldownKey: string
  ): CooldownResult {
    if (!config.user || config.user <= 0) {
      return { allowed: true };
    }

    const entry = this.cooldowns.get(cooldownKey);
    if (!entry) {
      return { allowed: true };
    }

    const timeSinceLastUse = now - entry.lastUsed;
    const cooldownMs = config.user * 1000;

    if (timeSinceLastUse < cooldownMs) {
      const remaining = Math.ceil((cooldownMs - timeSinceLastUse) / 1000);
      return {
        allowed: false,
        reason: `Seu cooldown está ativo. Aguarde ${remaining} segundos`,
        cooldownRemaining: remaining,
        nextAvailableAt: new Date(now + cooldownMs)
      };
    }

    return { allowed: true };
  }

  /**
   * 📊 Verifica limites de uso
   */
  private checkUsageLimits(
    context: CooldownContext,
    config: CooldownConfig,
    cooldownKey: string,
    now: number
  ): CooldownResult {
    if (!config.maxUsagePerHour && !config.maxUsagePerDay) {
      return { allowed: true };
    }

    const entry = this.cooldowns.get(cooldownKey);
    if (!entry) {
      return { allowed: true };
    }

    const nowDate = new Date(now);
    const lastReset = entry.usageCount.lastReset;

    // Reset contadores se necessário
    if (nowDate.getTime() - lastReset.getTime() > 24 * 60 * 60 * 1000) {
      entry.usageCount.day = 0;
      entry.usageCount.hour = 0;
      entry.usageCount.lastReset = nowDate;
    } else if (nowDate.getTime() - lastReset.getTime() > 60 * 60 * 1000) {
      entry.usageCount.hour = 0;
    }

    // Verificar limite por hora
    if (config.maxUsagePerHour && entry.usageCount.hour >= config.maxUsagePerHour) {
      const nextHour = new Date(lastReset.getTime() + 60 * 60 * 1000);
      return {
        allowed: false,
        reason: `Limite de uso por hora atingido (${config.maxUsagePerHour} usos). Próximo uso em ${nextHour.toLocaleTimeString()}`,
        nextAvailableAt: nextHour,
        usageCount: {
          hour: entry.usageCount.hour,
          day: entry.usageCount.day,
          maxHour: config.maxUsagePerHour,
          maxDay: config.maxUsagePerDay
        }
      };
    }

    // Verificar limite por dia
    if (config.maxUsagePerDay && entry.usageCount.day >= config.maxUsagePerDay) {
      const nextDay = new Date(lastReset.getTime() + 24 * 60 * 60 * 1000);
      return {
        allowed: false,
        reason: `Limite de uso por dia atingido (${config.maxUsagePerDay} usos). Próximo uso em ${nextDay.toLocaleDateString()}`,
        nextAvailableAt: nextDay,
        usageCount: {
          hour: entry.usageCount.hour,
          day: entry.usageCount.day,
          maxHour: config.maxUsagePerHour,
          maxDay: config.maxUsagePerDay
        }
      };
    }

    return { allowed: true };
  }

  /**
   * 📝 Registra uso do comando
   */
  private recordUsage(context: CooldownContext, cooldownKey: string, now: number): void {
    const entry = this.cooldowns.get(cooldownKey) || {
      lastUsed: 0,
      usageCount: { hour: 0, day: 0, lastReset: new Date() },
      errors: 0
    };

    entry.lastUsed = now;
    entry.usageCount.hour++;
    entry.usageCount.day++;

    this.cooldowns.set(cooldownKey, entry);

    // Registrar nos cooldowns específicos
    if (context.isGroupMessage && context.groupId) {
      this.groupCooldowns.set(`group:${context.groupId}:${context.commandName}`, now);
    }
    this.commandCooldowns.set(`command:${context.commandName}`, now);
    this.globalCooldowns.set(`global:${context.commandName}`, now);
  }

  /**
   * 🔑 Gera chave única para cooldown
   */
  private generateCooldownKey(context: CooldownContext): string {
    return `${context.userId}:${context.commandName}${context.groupId ? `:${context.groupId}` : ''}`;
  }

  /**
   * 🧹 Limpa cooldowns expirados
   */
  public cleanExpiredCooldowns(): void {
    const now = Date.now();
    const expiredKeys: string[] = [];

    // Limpar cooldowns de usuário
    for (const [key, entry] of this.cooldowns.entries()) {
      if (now - entry.lastUsed > 24 * 60 * 60 * 1000) { // 24 horas
        expiredKeys.push(key);
      }
    }

    expiredKeys.forEach(key => this.cooldowns.delete(key));

    // Limpar cooldowns globais
    for (const [key, lastUsed] of this.globalCooldowns.entries()) {
      if (now - lastUsed > 24 * 60 * 60 * 1000) {
        this.globalCooldowns.delete(key);
      }
    }

    // Limpar cooldowns de grupo
    for (const [key, lastUsed] of this.groupCooldowns.entries()) {
      if (now - lastUsed > 24 * 60 * 60 * 1000) {
        this.groupCooldowns.delete(key);
      }
    }

    // Limpar cooldowns de comando
    for (const [key, lastUsed] of this.commandCooldowns.entries()) {
      if (now - lastUsed > 24 * 60 * 60 * 1000) {
        this.commandCooldowns.delete(key);
      }
    }
  }

  /**
   * 📊 Obtém estatísticas de cooldown
   */
  public getStats(): any {
    return {
      userCooldowns: this.cooldowns.size,
      globalCooldowns: this.globalCooldowns.size,
      groupCooldowns: this.groupCooldowns.size,
      commandCooldowns: this.commandCooldowns.size,
      memoryUsage: process.memoryUsage().heapUsed
    };
  }

  /**
   * 🔄 Reseta cooldown específico
   */
  public resetCooldown(context: CooldownContext): void {
    const cooldownKey = this.generateCooldownKey(context);
    this.cooldowns.delete(cooldownKey);

    if (context.isGroupMessage && context.groupId) {
      this.groupCooldowns.delete(`group:${context.groupId}:${context.commandName}`);
    }
    this.commandCooldowns.delete(`command:${context.commandName}`);
    this.globalCooldowns.delete(`global:${context.commandName}`);
  }

  /**
   * 🔄 Reseta todos os cooldowns
   */
  public resetAllCooldowns(): void {
    this.cooldowns.clear();
    this.globalCooldowns.clear();
    this.groupCooldowns.clear();
    this.commandCooldowns.clear();
  }

  /**
   * ⚠️ Registra erro no cooldown
   */
  public recordError(context: CooldownContext): void {
    const cooldownKey = this.generateCooldownKey(context);
    const entry = this.cooldowns.get(cooldownKey);

    if (entry) {
      entry.errors++;
      entry.lastError = new Date();
      this.cooldowns.set(cooldownKey, entry);
    }
  }

  /**
   * 📈 Obtém estatísticas de uso
   */
  public getUsageStats(context: CooldownContext): any {
    const cooldownKey = this.generateCooldownKey(context);
    const entry = this.cooldowns.get(cooldownKey);

    if (!entry) {
      return {
        hour: 0,
        day: 0,
        errors: 0,
        lastUsed: null,
        lastError: null
      };
    }

    return {
      hour: entry.usageCount.hour,
      day: entry.usageCount.day,
      errors: entry.errors,
      lastUsed: new Date(entry.lastUsed),
      lastError: entry.lastError ? new Date(entry.lastError) : null
    };
  }
}
