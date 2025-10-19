/**
 * 🎵 MUSIC RATE LIMITER
 * 
 * Rate limiting inteligente para sistema de música
 * - Controle por usuário e grupo
 * - Sliding window algorithm
 * - Diferentes limites para diferentes tipos de usuário
 * - Cache de limites para performance
 */

import { EventEmitter } from 'events';

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  skipSuccessfulRequests: boolean;
  skipFailedRequests: boolean;
  keyGenerator?: (context: any) => string;
}

export interface UserRateLimit {
  requests: number[];
  lastReset: number;
  blocked: boolean;
  blockUntil?: number;
}

export class MusicRateLimiter extends EventEmitter {
  private limits = new Map<string, UserRateLimit>();
  private configs = new Map<string, RateLimitConfig>();
  
  // ✅ CONFIGURAÇÕES OTIMIZADAS PARA ALTO VOLUME
  private readonly DEFAULT_CONFIGS = {
    user: {
      windowMs: 60000, // 1 minuto
      maxRequests: 15,  // ✅ Aumentado de 5 para 15 downloads por minuto
      skipSuccessfulRequests: false,
      skipFailedRequests: true
    },
    admin: {
      windowMs: 60000, // 1 minuto
      maxRequests: 50, // ✅ Aumentado de 20 para 50 downloads por minuto
      skipSuccessfulRequests: false,
      skipFailedRequests: true
    },
    group: {
      windowMs: 60000, // 1 minuto
      maxRequests: 100, // ✅ Aumentado de 30 para 100 downloads por minuto por grupo
      skipSuccessfulRequests: false,
      skipFailedRequests: true
    }
  };

  constructor() {
    super();
    this.initializeConfigs();
  }

  /**
   * 🔧 INICIALIZAR CONFIGURAÇÕES
   */
  private initializeConfigs(): void {
    Object.entries(this.DEFAULT_CONFIGS).forEach(([type, config]) => {
      this.configs.set(type, config);
    });
    
    console.log('🎵 [RateLimiter] Configurações inicializadas');
  }

  /**
   * 🚦 VERIFICAR SE PODE FAZER DOWNLOAD
   */
  public canDownload(
    userId: string, 
    groupId: string, 
    userType: 'user' | 'admin' = 'user',
    isSuccess: boolean = true
  ): { allowed: boolean; remaining: number; resetTime: number; reason?: string } {
    
    // Verificar limite do usuário
    const userResult = this.checkLimit(`user:${userId}`, userType, isSuccess);
    if (!userResult.allowed) {
      return {
        ...userResult,
        reason: `Limite de usuário excedido (${userResult.remaining} tentativas restantes)`
      };
    }

    // Verificar limite do grupo
    const groupResult = this.checkLimit(`group:${groupId}`, 'group', isSuccess);
    if (!groupResult.allowed) {
      return {
        ...groupResult,
        reason: `Limite do grupo excedido (${groupResult.remaining} tentativas restantes)`
      };
    }

    return {
      allowed: true,
      remaining: Math.min(userResult.remaining, groupResult.remaining),
      resetTime: Math.max(userResult.resetTime, groupResult.resetTime)
    };
  }

  /**
   * 🔍 VERIFICAR LIMITE ESPECÍFICO
   */
  private checkLimit(
    key: string, 
    type: 'user' | 'admin' | 'group', 
    isSuccess: boolean
  ): { allowed: boolean; remaining: number; resetTime: number } {
    
    const config = this.configs.get(type);
    if (!config) {
      return { allowed: true, remaining: Infinity, resetTime: 0 };
    }

    const now = Date.now();
    let limit = this.limits.get(key);

    // Criar novo limite se não existir
    if (!limit) {
      limit = {
        requests: [],
        lastReset: now,
        blocked: false
      };
      this.limits.set(key, limit);
    }

    // Verificar se está bloqueado
    if (limit.blocked && limit.blockUntil && now < limit.blockUntil) {
      return {
        allowed: false,
        remaining: 0,
        resetTime: limit.blockUntil
      };
    }

    // Resetar se necessário
    if (now - limit.lastReset > config.windowMs) {
      limit.requests = [];
      limit.lastReset = now;
      limit.blocked = false;
      limit.blockUntil = undefined;
    }

    // Filtrar requests antigas
    const windowStart = now - config.windowMs;
    limit.requests = limit.requests.filter(timestamp => timestamp > windowStart);

    // Verificar se deve contar esta request
    let shouldCount = true;
    if (isSuccess && config.skipSuccessfulRequests) {
      shouldCount = false;
    }
    if (!isSuccess && config.skipFailedRequests) {
      shouldCount = false;
    }

    // Contar request se necessário
    if (shouldCount) {
      limit.requests.push(now);
    }

    const remaining = Math.max(0, config.maxRequests - limit.requests.length);
    const allowed = limit.requests.length < config.maxRequests;

    // Bloquear se excedeu limite
    if (!allowed) {
      limit.blocked = true;
      limit.blockUntil = now + config.windowMs;
      
      console.log(`🎵 [RateLimiter] Usuário ${key} bloqueado por ${config.windowMs}ms`);
      
      this.emit('limitExceeded', {
        key,
        type,
        requests: limit.requests.length,
        maxRequests: config.maxRequests,
        blockUntil: limit.blockUntil
      });
    }

    return {
      allowed,
      remaining,
      resetTime: limit.lastReset + config.windowMs
    };
  }

  /**
   * 📊 OBTER ESTATÍSTICAS DE LIMITE
   */
  public getStats(key: string, type: 'user' | 'admin' | 'group') {
    const config = this.configs.get(type);
    const limit = this.limits.get(`${type}:${key}`);
    
    if (!config || !limit) {
      return null;
    }

    const now = Date.now();
    const windowStart = now - config.windowMs;
    const recentRequests = limit.requests.filter(timestamp => timestamp > windowStart);
    
    return {
      type,
      requests: recentRequests.length,
      maxRequests: config.maxRequests,
      remaining: Math.max(0, config.maxRequests - recentRequests.length),
      resetTime: limit.lastReset + config.windowMs,
      blocked: limit.blocked,
      blockUntil: limit.blockUntil
    };
  }

  /**
   * 🧹 LIMPAR LIMITES ANTIGOS
   */
  public cleanup(): void {
    const now = Date.now();
    let cleaned = 0;

    for (const [key, limit] of this.limits.entries()) {
      const config = this.configs.get(key.split(':')[0] as 'user' | 'admin' | 'group');
      
      if (config && now - limit.lastReset > config.windowMs * 2) {
        this.limits.delete(key);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      console.log(`🎵 [RateLimiter] Limpeza: ${cleaned} limites antigos removidos`);
    }
  }

  /**
   * 🔄 RESETAR LIMITE DE USUÁRIO
   */
  public resetUserLimit(userId: string): void {
    this.limits.delete(`user:${userId}`);
    console.log(`🎵 [RateLimiter] Limite resetado para usuário: ${userId}`);
  }

  /**
   * 🔄 RESETAR LIMITE DE GRUPO
   */
  public resetGroupLimit(groupId: string): void {
    this.limits.delete(`group:${groupId}`);
    console.log(`🎵 [RateLimiter] Limite resetado para grupo: ${groupId}`);
  }

  /**
   * ⚙️ CONFIGURAR LIMITES CUSTOMIZADOS
   */
  public setConfig(type: 'user' | 'admin' | 'group', config: Partial<RateLimitConfig>): void {
    const currentConfig = this.configs.get(type) || this.DEFAULT_CONFIGS[type];
    this.configs.set(type, { ...currentConfig, ...config });
    
    console.log(`🎵 [RateLimiter] Configuração atualizada para ${type}:`, config);
  }

  /**
   * 📈 OBTER TODAS AS ESTATÍSTICAS
   */
  public getAllStats() {
    const stats = {
      limits: new Map(),
      configs: Object.fromEntries(this.configs),
      totalLimits: this.limits.size
    };

    for (const [key, limit] of this.limits.entries()) {
      const [type, id] = key.split(':');
      stats.limits.set(key, this.getStats(id, type as 'user' | 'admin' | 'group'));
    }

    return stats;
  }
}

// Instância singleton
export const musicRateLimiter = new MusicRateLimiter();

// Limpeza automática a cada 5 minutos
setInterval(() => {
  musicRateLimiter.cleanup();
}, 5 * 60 * 1000);
