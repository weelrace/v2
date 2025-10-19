/**
 * 🚀 RATE LIMITER OTIMIZADO
 * 
 * Sistema de rate limiting inteligente que não bloqueia usuários legítimos
 * mas protege contra spam e ataques.
 */

import { injectable } from 'inversify';
import Logger from '@/utils/Logger';

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  blockDuration: number;
  burstAllowance: number; // Permite rajadas de comandos
  adaptiveThreshold: number; // Ajusta limite baseado no comportamento
}

export interface RateLimitResult {
  allowed: boolean;
  remainingTime: number;
  reason?: string;
  burstMode?: boolean;
  adaptiveLimit?: number;
}

export interface UserBehavior {
  userId: string;
  normalUsage: number; // Uso normal em requests/min
  burstUsage: number; // Uso em rajadas
  lastBurst: number;
  trustScore: number; // 0-100, baseado no comportamento
  violations: number;
  lastViolation: number;
}

@injectable()
export class OptimizedRateLimiter {
  private readonly logger = Logger;
  
  // Cache de rate limiting
  private rateLimitCache = new Map<string, {
    count: number;
    windowStart: number;
    blockedUntil?: number;
    burstCount: number;
    lastBurst: number;
  }>();
  
  // Comportamento dos usuários
  private userBehavior = new Map<string, UserBehavior>();
  
  // Configurações otimizadas
  private readonly config: RateLimitConfig = {
    windowMs: 60 * 1000, // 1 minuto
    maxRequests: 50, // 50 comandos por minuto (aumentado)
    blockDuration: 2 * 60 * 1000, // 2 minutos de bloqueio (reduzido)
    burstAllowance: 10, // Permite 10 comandos em rajada
    adaptiveThreshold: 0.8 // 80% do limite normal para usuários confiáveis
  };
  
  // Configurações por tipo de usuário
  private readonly userTypeConfigs = {
    trusted: {
      windowMs: 60 * 1000,
      maxRequests: 80, // Usuários confiáveis podem usar mais
      blockDuration: 60 * 1000, // Bloqueio mais curto
      burstAllowance: 15,
      adaptiveThreshold: 0.8
    },
    normal: {
      windowMs: 60 * 1000,
      maxRequests: 50,
      blockDuration: 2 * 60 * 1000,
      burstAllowance: 10,
      adaptiveThreshold: 0.8
    },
    suspicious: {
      windowMs: 60 * 1000,
      maxRequests: 20, // Usuários suspeitos têm limite menor
      blockDuration: 5 * 60 * 1000, // Bloqueio mais longo
      burstAllowance: 3,
      adaptiveThreshold: 0.8
    }
  };
  
  constructor() {
    this.startCleanup();
  }
  
  /**
   * 🎯 Verifica rate limit otimizado - REATIVADO COM CONFIGURAÇÕES SEGURAS
   */
  public async checkRateLimit(userId: string, commandType?: string): Promise<RateLimitResult> {
    try {
      // ✅ RATE LIMIT REATIVADO COM CONFIGURAÇÕES SEGURAS
      const key = `${userId}_${commandType || 'default'}`;
      const now = Date.now();
      
      // Obter comportamento do usuário
      const behavior = this.getUserBehavior(userId);
      const userConfig = this.getUserConfig(behavior);
      
      // Verificar se está bloqueado
      const existing = this.rateLimitCache.get(key);
      if (existing && existing.blockedUntil && now < existing.blockedUntil) {
        return {
          allowed: false,
          remainingTime: Math.ceil((existing.blockedUntil - now) / 1000),
          reason: 'Usuário bloqueado por rate limit'
        };
      }
      
      // Verificar burst mode primeiro
      const burstResult = this.checkBurstMode(key, existing, userConfig, now);
      if (!burstResult.allowed) {
        return burstResult;
      }
      
      // Verificar rate limit normal
      const normalResult = this.checkNormalRateLimit(key, existing, userConfig, behavior, now);
      return normalResult;
      
    } catch (error) {
      console.error('[OptimizedRateLimiter] Erro ao verificar rate limit:', error);
      // Em caso de erro, permitir execução
      return {
        allowed: true,
        remainingTime: 0,
        reason: 'Erro no rate limiter - permitindo execução'
      };
    }
  }
  
  /**
   * 🚀 Verifica modo burst
   */
  private checkBurstMode(
    key: string, 
    existing: any, 
    userConfig: RateLimitConfig, 
    now: number
  ): RateLimitResult {
    if (!existing) {
      // Primeira requisição - permitir
      this.rateLimitCache.set(key, {
        count: 1,
        windowStart: now,
        burstCount: 1,
        lastBurst: now
      });
      return { allowed: true, remainingTime: 0, burstMode: true };
    }
    
    // Verificar se está em burst mode (últimos 5 segundos)
    const timeSinceLastBurst = now - existing.lastBurst;
    if (timeSinceLastBurst < 5000) {
      existing.burstCount++;
      
      // Permitir burst até o limite
      if (existing.burstCount <= userConfig.burstAllowance) {
        existing.lastBurst = now;
        return { allowed: true, remainingTime: 0, burstMode: true };
      }
    } else {
      // Reset burst count se passou tempo suficiente
      existing.burstCount = 1;
      existing.lastBurst = now;
      return { allowed: true, remainingTime: 0, burstMode: true };
    }
    
    return { allowed: false, remainingTime: 0 };
  }
  
  /**
   * 📊 Verifica rate limit normal
   */
  private checkNormalRateLimit(
    key: string,
    existing: any,
    userConfig: RateLimitConfig,
    behavior: UserBehavior,
    now: number
  ): RateLimitResult {
    // Nova janela de tempo
    if (!existing || now - existing.windowStart > userConfig.windowMs) {
      this.rateLimitCache.set(key, {
        count: 1,
        windowStart: now,
        burstCount: 0,
        lastBurst: 0
      });
      
      // Atualizar comportamento
      this.updateUserBehavior(behavior, 1, true);
      
      return { allowed: true, remainingTime: 0 };
    }
    
    // Incrementar contador
    existing.count++;
    
    // Calcular limite adaptativo
    const adaptiveLimit = this.calculateAdaptiveLimit(userConfig.maxRequests, behavior);
    
    // Verificar se excedeu o limite
    if (existing.count > adaptiveLimit) {
      // Bloquear usuário
      existing.blockedUntil = now + userConfig.blockDuration;
      
      // Registrar violação
      this.recordViolation(behavior);
      
      this.logger.warn('🚨 [OptimizedRateLimiter] Usuário bloqueado por rate limit', {
        userId: behavior.userId,
        count: existing.count,
        limit: adaptiveLimit,
        trustScore: behavior.trustScore,
        blockedUntil: existing.blockedUntil
      });
      
      return {
        allowed: false,
        remainingTime: Math.ceil(userConfig.blockDuration / 1000),
        reason: 'Rate limit excedido',
        adaptiveLimit
      };
    }
    
    // Atualizar comportamento
    this.updateUserBehavior(behavior, existing.count, true);
    
    return { 
      allowed: true, 
      remainingTime: 0,
      adaptiveLimit
    };
  }
  
  /**
   * 🧠 Calcula limite adaptativo
   */
  private calculateAdaptiveLimit(baseLimit: number, behavior: UserBehavior): number {
    // Usuários com alta confiança podem usar mais
    const trustMultiplier = behavior.trustScore / 100;
    const adaptiveLimit = Math.floor(baseLimit * (0.5 + (trustMultiplier * 0.5)));
    
    return Math.max(adaptiveLimit, 10); // Mínimo de 10 comandos
  }
  
  /**
   * 👤 Obtém comportamento do usuário
   */
  private getUserBehavior(userId: string): UserBehavior {
    let behavior = this.userBehavior.get(userId);
    
    if (!behavior) {
      behavior = {
        userId,
        normalUsage: 0,
        burstUsage: 0,
        lastBurst: 0,
        trustScore: 50, // Score inicial neutro
        violations: 0,
        lastViolation: 0
      };
      this.userBehavior.set(userId, behavior);
    }
    
    return behavior;
  }
  
  /**
   * ⚙️ Obtém configuração do usuário
   */
  private getUserConfig(behavior: UserBehavior): RateLimitConfig {
    if (behavior.trustScore >= 80) {
      return this.userTypeConfigs.trusted;
    } else if (behavior.trustScore <= 30) {
      return this.userTypeConfigs.suspicious;
    } else {
      return this.userTypeConfigs.normal;
    }
  }
  
  /**
   * 📈 Atualiza comportamento do usuário
   */
  private updateUserBehavior(behavior: UserBehavior, requestCount: number, success: boolean): void {
    const now = Date.now();
    
    // Atualizar uso normal
    behavior.normalUsage = (behavior.normalUsage * 0.9) + (requestCount * 0.1);
    
    // Atualizar score de confiança
    if (success) {
      behavior.trustScore = Math.min(100, behavior.trustScore + 1);
    } else {
      behavior.trustScore = Math.max(0, behavior.trustScore - 5);
    }
    
    // Decaimento gradual do score (volta ao normal com o tempo)
    const timeSinceLastActivity = now - behavior.lastViolation;
    if (timeSinceLastActivity > 24 * 60 * 60 * 1000) { // 24 horas
      behavior.trustScore = Math.min(100, behavior.trustScore + 2);
      behavior.violations = Math.max(0, behavior.violations - 1);
    }
  }
  
  /**
   * 🚨 Registra violação
   */
  private recordViolation(behavior: UserBehavior): void {
    behavior.violations++;
    behavior.lastViolation = Date.now();
    behavior.trustScore = Math.max(0, behavior.trustScore - 10);
  }
  
  /**
   * 📊 Obtém estatísticas
   */
  public getStats(): any {
    const totalUsers = this.userBehavior.size;
    const trustedUsers = Array.from(this.userBehavior.values()).filter(b => b.trustScore >= 80).length;
    const suspiciousUsers = Array.from(this.userBehavior.values()).filter(b => b.trustScore <= 30).length;
    const averageTrustScore = Array.from(this.userBehavior.values())
      .reduce((sum, b) => sum + b.trustScore, 0) / totalUsers;
    
    return {
      totalUsers,
      trustedUsers,
      suspiciousUsers,
      averageTrustScore: averageTrustScore.toFixed(2),
      activeRateLimits: this.rateLimitCache.size,
      config: this.config
    };
  }
  
  /**
   * 🧹 Limpa dados antigos
   */
  private startCleanup(): void {
    setInterval(() => {
      this.cleanup();
    }, 5 * 60 * 1000); // A cada 5 minutos
  }
  
  private cleanup(): void {
    const now = Date.now();
    const oneHourAgo = now - (60 * 60 * 1000);
    
    // Limpar rate limits expirados
    for (const [key, data] of this.rateLimitCache.entries()) {
      if (data.windowStart < oneHourAgo && (!data.blockedUntil || data.blockedUntil < now)) {
        this.rateLimitCache.delete(key);
      }
    }
    
    // Limpar comportamentos de usuários inativos
    for (const [userId, behavior] of this.userBehavior.entries()) {
      if (behavior.lastViolation < oneHourAgo && behavior.normalUsage < 1) {
        this.userBehavior.delete(userId);
      }
    }
  }
  
  /**
   * 🔄 Reset rate limit para usuário
   */
  public resetUserRateLimit(userId: string): void {
    for (const key of this.rateLimitCache.keys()) {
      if (key.startsWith(`${userId}:`)) {
        this.rateLimitCache.delete(key);
      }
    }
    
    this.logger.info('🔄 [OptimizedRateLimiter] Rate limit resetado para usuário', { userId });
  }
  
  /**
   * ⬆️ Aumenta confiança do usuário
   */
  public increaseUserTrust(userId: string, amount: number = 10): void {
    const behavior = this.getUserBehavior(userId);
    behavior.trustScore = Math.min(100, behavior.trustScore + amount);
    
    this.logger.info('⬆️ [OptimizedRateLimiter] Confiança do usuário aumentada', {
      userId,
      newTrustScore: behavior.trustScore
    });
  }
  
  /**
   * ⬇️ Diminui confiança do usuário
   */
  public decreaseUserTrust(userId: string, amount: number = 10): void {
    const behavior = this.getUserBehavior(userId);
    behavior.trustScore = Math.max(0, behavior.trustScore - amount);
    
    this.logger.info('⬇️ [OptimizedRateLimiter] Confiança do usuário diminuída', {
      userId,
      newTrustScore: behavior.trustScore
    });
  }
}
