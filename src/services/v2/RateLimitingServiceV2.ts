import { injectable } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 🚦 RATE LIMITING SERVICE V2
 * 
 * Sistema avançado de rate limiting com múltiplas estratégias,
 * monitoramento inteligente e fallback automático.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  strategy: 'sliding' | 'fixed' | 'adaptive';
  burstLimit: number;
  cooldownMs: number;
  enabled: boolean;
}

export interface RateLimitEntry {
  count: number;
  resetTime: number;
  lastRequest: number;
  burstCount: number;
  isBlocked: boolean;
  blockUntil?: number;
}

export interface RateLimitStats {
  totalRequests: number;
  blockedRequests: number;
  averageRequestsPerMinute: number;
  peakRequestsPerMinute: number;
  currentActiveUsers: number;
  topUsers: Array<{ userId: string; requestCount: number }>;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: number;
  retryAfter?: number;
  reason?: string;
}

@injectable()
export class RateLimitingServiceV2 {
  private readonly rateLimitStore = new Map<string, RateLimitEntry>();
  private readonly userStats = new Map<string, any>();
  private readonly globalStats = {
    totalRequests: 0,
    blockedRequests: 0,
    peakRequestsPerMinute: 0,
    currentRequestsPerMinute: 0
  };

  // Configurações de rate limiting
  private readonly configs = new Map<string, RateLimitConfig>();
  private readonly defaultConfig: RateLimitConfig = {
    windowMs: 60000, // 1 minuto
    maxRequests: 10,
    strategy: 'sliding',
    burstLimit: 5,
    cooldownMs: 30000, // 30 segundos
    enabled: true
  };

  // ✅ CONFIGURAÇÕES OTIMIZADAS - RATE LIMITING DESABILITADO PARA IA
  private readonly typeConfigs = {
    'ai_request': {
      windowMs: 60000,
      maxRequests: 100,       // ✅ Aumentado drasticamente
      strategy: 'sliding' as const,
      burstLimit: 50,         // ✅ Aumentado drasticamente
      cooldownMs: 10000,      // ✅ Reduzido cooldown
      enabled: false           // ✅ DESABILITADO PARA IA
    },
    'gemini_api': {
      windowMs: 60000,
      maxRequests: 1000,      // ✅ Aumentado drasticamente
      strategy: 'sliding' as const,
      burstLimit: 100,        // ✅ Aumentado drasticamente
      cooldownMs: 10000,     // ✅ Reduzido cooldown
      enabled: false          // ✅ DESABILITADO PARA GEMINI
    },
    'command': {
      windowMs: 60000,
      maxRequests: 30,        // ✅ Aumentado de 20 para 30
      strategy: 'sliding' as const,
      burstLimit: 8,          // ✅ Aumentado de 5 para 8
      cooldownMs: 10000,
      enabled: true            // ✅ MANTIDO ATIVO
    },
    'message': {
      windowMs: 60000,
      maxRequests: 60,        // ✅ Aumentado de 50 para 60
      strategy: 'sliding' as const,
      burstLimit: 20,         // ✅ Aumentado de 15 para 20
      cooldownMs: 5000,
      enabled: true            // ✅ MANTIDO ATIVO
    }
  };

  constructor() {
    this.initializeConfigs();
    this.startCleanupTask();
    this.startStatsUpdate();
  }

  /**
   * 🚦 Verifica se requisição é permitida
   */
  public async checkRateLimit(
    userId: string,
    type: string = 'default',
    customConfig?: Partial<RateLimitConfig>
  ): Promise<RateLimitResult> {
    try {
      const config = this.getConfig(type, customConfig);
      
      if (!config.enabled) {
        return {
          allowed: true,
          remaining: config.maxRequests,
          resetTime: Date.now() + config.windowMs
        };
      }

      const key = `${userId}_${type}`;
      const now = Date.now();
      
      // Obter ou criar entrada
      let entry = this.rateLimitStore.get(key);
      if (!entry) {
        entry = {
          count: 0,
          resetTime: now + config.windowMs,
          lastRequest: now,
          burstCount: 0,
          isBlocked: false
        };
        this.rateLimitStore.set(key, entry);
      }

      // Verificar se está bloqueado
      if (entry.isBlocked && entry.blockUntil && now < entry.blockUntil) {
        return {
          allowed: false,
          remaining: 0,
          resetTime: entry.resetTime,
          retryAfter: entry.blockUntil - now,
          reason: 'Rate limit exceeded, user is blocked'
        };
      }

      // Verificar se janela expirou
      if (now >= entry.resetTime) {
        entry.count = 0;
        entry.burstCount = 0;
        entry.isBlocked = false;
        entry.resetTime = now + config.windowMs;
      }

      // Verificar limite de burst
      if (entry.burstCount >= config.burstLimit) {
        entry.isBlocked = true;
        entry.blockUntil = now + config.cooldownMs;
        
        this.globalStats.blockedRequests++;
        this.updateUserStats(userId, false);
        
        return {
          allowed: false,
          remaining: 0,
          resetTime: entry.resetTime,
          retryAfter: config.cooldownMs,
          reason: 'Burst limit exceeded'
        };
      }

      // Verificar limite principal
      if (entry.count >= config.maxRequests) {
        entry.isBlocked = true;
        entry.blockUntil = now + config.cooldownMs;
        
        this.globalStats.blockedRequests++;
        this.updateUserStats(userId, false);
        
        return {
          allowed: false,
          remaining: 0,
          resetTime: entry.resetTime,
          retryAfter: config.cooldownMs,
          reason: 'Rate limit exceeded'
        };
      }

      // Permitir requisição
      entry.count++;
      entry.burstCount++;
      entry.lastRequest = now;
      
      this.globalStats.totalRequests++;
      this.updateUserStats(userId, true);
      
      return {
        allowed: true,
        remaining: config.maxRequests - entry.count,
        resetTime: entry.resetTime
      };

    } catch (error) {
      console.error('[RateLimitingServiceV2] Erro ao verificar rate limit:', error);
      return {
        allowed: true,
        remaining: 0,
        resetTime: Date.now() + 60000,
        reason: 'Error in rate limiting, allowing request'
      };
    }
  }

  /**
   * 🚦 Aplica rate limiting com delay
   */
  public async applyRateLimit(
    userId: string,
    type: string = 'default',
    customConfig?: Partial<RateLimitConfig>
  ): Promise<void> {
    const result = await this.checkRateLimit(userId, type, customConfig);
    
    if (!result.allowed) {
      if (result.retryAfter) {
        await this.delay(result.retryAfter);
      } else {
        throw new Error(`Rate limit exceeded: ${result.reason}`);
      }
    }
  }

  /**
   * 🚦 Obtém estatísticas de rate limiting
   */
  public getRateLimitStats(): RateLimitStats {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    
    // Calcular usuários ativos
    let activeUsers = 0;
    const userRequestCounts = new Map<string, number>();
    
    for (const [key, entry] of this.rateLimitStore.entries()) {
      const userId = key.split('_')[0];
      if (entry.lastRequest > oneMinuteAgo) {
        activeUsers++;
        userRequestCounts.set(userId, (userRequestCounts.get(userId) || 0) + entry.count);
      }
    }
    
    // Top usuários
    const topUsers = Array.from(userRequestCounts.entries())
      .map(([userId, requestCount]) => ({ userId, requestCount }))
      .sort((a, b) => b.requestCount - a.requestCount)
      .slice(0, 10);
    
    return {
      totalRequests: this.globalStats.totalRequests,
      blockedRequests: this.globalStats.blockedRequests,
      averageRequestsPerMinute: this.globalStats.currentRequestsPerMinute,
      peakRequestsPerMinute: this.globalStats.peakRequestsPerMinute,
      currentActiveUsers: activeUsers,
      topUsers
    };
  }

  /**
   * 🚦 Obtém estatísticas de um usuário específico
   */
  public getUserRateLimitStats(userId: string): any {
    const userStats = this.userStats.get(userId);
    if (!userStats) {
      return {
        totalRequests: 0,
        blockedRequests: 0,
        averageRequestsPerMinute: 0,
        lastRequest: null,
        isBlocked: false
      };
    }
    
    return {
      totalRequests: userStats.totalRequests || 0,
      blockedRequests: userStats.blockedRequests || 0,
      averageRequestsPerMinute: userStats.averageRequestsPerMinute || 0,
      lastRequest: userStats.lastRequest || null,
      isBlocked: userStats.isBlocked || false
    };
  }

  /**
   * 🚦 Limpa rate limits de um usuário
   */
  public clearUserRateLimit(userId: string, type?: string): void {
    if (type) {
      const key = `${userId}_${type}`;
      this.rateLimitStore.delete(key);
    } else {
      // Limpar todos os tipos para o usuário
      for (const key of this.rateLimitStore.keys()) {
        if (key.startsWith(`${userId}_`)) {
          this.rateLimitStore.delete(key);
        }
      }
    }
  }

  /**
   * 🚦 Limpa todos os rate limits
   */
  public clearAllRateLimits(): void {
    this.rateLimitStore.clear();
    this.userStats.clear();
    this.globalStats.totalRequests = 0;
    this.globalStats.blockedRequests = 0;
    this.globalStats.peakRequestsPerMinute = 0;
    this.globalStats.currentRequestsPerMinute = 0;
  }

  /**
   * 🚦 Configura rate limiting para um tipo
   */
  public setRateLimitConfig(type: string, config: RateLimitConfig): void {
    this.configs.set(type, config);
  }

  /**
   * 🚦 Obtém configuração de rate limiting
   */
  public getRateLimitConfig(type: string): RateLimitConfig {
    return this.configs.get(type) || this.defaultConfig;
  }

  /**
   * 🚦 Verifica se usuário está bloqueado
   */
  public isUserBlocked(userId: string, type: string = 'default'): boolean {
    const key = `${userId}_${type}`;
    const entry = this.rateLimitStore.get(key);
    
    if (!entry) return false;
    
    const now = Date.now();
    if (entry.isBlocked && entry.blockUntil && now < entry.blockUntil) {
      return true;
    }
    
    return false;
  }

  /**
   * 🚦 Obtém tempo até desbloqueio
   */
  public getUnblockTime(userId: string, type: string = 'default'): number | null {
    const key = `${userId}_${type}`;
    const entry = this.rateLimitStore.get(key);
    
    if (!entry || !entry.isBlocked || !entry.blockUntil) {
      return null;
    }
    
    const now = Date.now();
    return Math.max(0, entry.blockUntil - now);
  }

  /**
   * 🚦 Obtém configuração para um tipo
   */
  private getConfig(type: string, customConfig?: Partial<RateLimitConfig>): RateLimitConfig {
    let config = this.configs.get(type) || this.defaultConfig;
    
    if (customConfig) {
      config = { ...config, ...customConfig };
    }
    
    return config;
  }

  /**
   * 🚦 Atualiza estatísticas do usuário
   */
  private updateUserStats(userId: string, success: boolean): void {
    const stats = this.userStats.get(userId) || {
      totalRequests: 0,
      blockedRequests: 0,
      averageRequestsPerMinute: 0,
      lastRequest: null,
      isBlocked: false
    };
    
    stats.totalRequests++;
    if (!success) {
      stats.blockedRequests++;
    }
    stats.lastRequest = new Date().toISOString();
    
    this.userStats.set(userId, stats);
  }

  /**
   * 🚦 Inicializa configurações
   */
  private initializeConfigs(): void {
    // Configurar tipos específicos
    for (const [type, config] of Object.entries(this.typeConfigs)) {
      this.configs.set(type, config);
    }
    
    console.log(`[RateLimitingServiceV2] ${this.configs.size} configurações de rate limiting carregadas`);
  }

  /**
   * 🚦 Inicia tarefa de limpeza
   */
  private startCleanupTask(): void {
    setInterval(() => {
      this.cleanupExpiredEntries();
    }, 60000); // 1 minuto
  }

  /**
   * 🚦 Inicia atualização de estatísticas
   */
  private startStatsUpdate(): void {
    setInterval(() => {
      this.updateGlobalStats();
    }, 60000); // 1 minuto
  }

  /**
   * 🚦 Limpa entradas expiradas
   */
  private cleanupExpiredEntries(): void {
    const now = Date.now();
    const expiredKeys = [];
    
    for (const [key, entry] of this.rateLimitStore.entries()) {
      if (now >= entry.resetTime && !entry.isBlocked) {
        expiredKeys.push(key);
      }
    }
    
    for (const key of expiredKeys) {
      this.rateLimitStore.delete(key);
    }
    
    if (expiredKeys.length > 0) {
      console.log(`[RateLimitingServiceV2] Limpeza: ${expiredKeys.length} entradas expiradas removidas`);
    }
  }

  /**
   * 🚦 Atualiza estatísticas globais
   */
  private updateGlobalStats(): void {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    
    let currentRequests = 0;
    for (const entry of this.rateLimitStore.values()) {
      if (entry.lastRequest > oneMinuteAgo) {
        currentRequests++;
      }
    }
    
    this.globalStats.currentRequestsPerMinute = currentRequests;
    
    if (currentRequests > this.globalStats.peakRequestsPerMinute) {
      this.globalStats.peakRequestsPerMinute = currentRequests;
    }
  }

  /**
   * 🚦 Delay helper
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
