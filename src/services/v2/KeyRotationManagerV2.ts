import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import Redis from 'ioredis';

/**
 * 🔑 KEY ROTATION MANAGER V2
 * 
 * Sistema avançado de rotação de chaves API com suporte a:
 * - Round-robin inteligente
 * - Bloqueio de chaves com TTL
 * - Backoff exponencial com jitter
 * - Multi-instância com Redis
 * - Monitoramento e métricas
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface KeyRotationConfig {
  blockDurationMs: number;
  minSwitchDelayMs: number;
  maxRounds: number;
  backoffBaseMs: number;
  backoffMaxMs: number;
  jitterMs: number;
  retryAfterMultiplier: number;
}

export interface KeyStatus {
  key: string;
  index: number;
  blockedUntil: number;
  isBlocked: boolean;
  lastUsed: number;
  successCount: number;
  failureCount: number;
  quotaExceededCount: number;
}

export interface RotationMetrics {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  quotaExceededRequests: number;
  blockedKeys: number;
  availableKeys: number;
  averageResponseTime: number;
  lastRotation: number;
}

@injectable()
export class KeyRotationManagerV2 {
  private readonly keys: string[] = [];
  private readonly redis: Redis;
  private readonly config: KeyRotationConfig;
  private readonly metrics: RotationMetrics;
  
  // Cache local para performance
  private readonly localCache = new Map<string, KeyStatus>();
  private readonly cacheExpiry = new Map<string, number>();
  private readonly CACHE_TTL = 5000; // 5 segundos

  constructor() {
    this.redis = null; // Redis não disponível por enquanto
    this.config = this.initializeConfig();
    this.metrics = this.initializeMetrics();
    this.initializeKeys();
  }

  /**
   * 🔑 Inicializa chaves API
   */
  private initializeKeys(): void {
    // Carregar chaves do ambiente
    for (let i = 1; i <= 50; i++) {
      const key = process.env[`GEMINI_API_KEY_${i}`];
      if (key) {
        this.keys.push(key);
      }
    }
    
    // Adicionar chave única se disponível
    const singleKey = process.env.GEMINI_API_KEY;
    if (singleKey && !this.keys.includes(singleKey)) {
      this.keys.unshift(singleKey);
    }
    
    console.log(`🔑 [KeyRotationManagerV2] ${this.keys.length} chaves API carregadas`);
  }

  /**
   * ⚙️ Inicializa configuração
   */
  private initializeConfig(): KeyRotationConfig {
    return {
      blockDurationMs: parseInt(process.env.KEY_BLOCK_DURATION_MS || '86400000'), // 24h
      minSwitchDelayMs: parseInt(process.env.KEY_MIN_SWITCH_DELAY_MS || '500'),
      maxRounds: parseInt(process.env.KEY_MAX_ROUNDS || '3'),
      backoffBaseMs: parseInt(process.env.KEY_BACKOFF_BASE_MS || '2000'),
      backoffMaxMs: parseInt(process.env.KEY_BACKOFF_MAX_MS || '30000'),
      jitterMs: parseInt(process.env.KEY_JITTER_MS || '500'),
      retryAfterMultiplier: parseFloat(process.env.KEY_RETRY_AFTER_MULTIPLIER || '1.0')
    };
  }

  /**
   * 📊 Inicializa métricas
   */
  private initializeMetrics(): RotationMetrics {
    return {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      quotaExceededRequests: 0,
      blockedKeys: 0,
      availableKeys: 0,
      averageResponseTime: 0,
      lastRotation: 0
    };
  }

  /**
   * 🔑 Obtém próxima chave disponível
   */
  public async getNextAvailableKey(): Promise<string | null> {
    try {
      // Se Redis estiver disponível, tentar obter do Redis (multi-instância)
      if (this.redis) {
        const redisKey = await this.getKeyFromRedis();
        if (redisKey) {
          return redisKey;
        }
      }

      // Fallback para cache local
      return this.getKeyFromLocal();
    } catch (error) {
      console.error('[KeyRotationManagerV2] Erro ao obter chave:', error);
      return this.getKeyFromLocal();
    }
  }

  /**
   * 🔑 Obtém chave do Redis (multi-instância)
   */
  private async getKeyFromRedis(): Promise<string | null> {
    try {
      // Incrementar índice atomicamente
      const currentIndex = await this.redis.incr('keyrotor:index');
      const index = currentIndex % this.keys.length;
      
      // Verificar se chave está bloqueada
      const blocked = await this.redis.get(`blocked:key:${index}`);
      if (blocked) {
        // Chave bloqueada, tentar próxima
        return await this.getNextAvailableKey();
      }
      
      const key = this.keys[index];
      console.log(`🔑 [KeyRotationManagerV2] Chave ${index + 1}/${this.keys.length} selecionada via Redis`);
      return key;
    } catch (error) {
      console.error('[KeyRotationManagerV2] Erro ao obter chave do Redis:', error);
      return null;
    }
  }

  /**
   * 🔑 Obtém chave do cache local
   */
  private getKeyFromLocal(): string | null {
    const now = Date.now();
    
    // Limpar cache expirado
    for (const [key, expiry] of this.cacheExpiry.entries()) {
      if (now > expiry) {
        this.localCache.delete(key);
        this.cacheExpiry.delete(key);
      }
    }
    
    // Encontrar próxima chave disponível
    for (let i = 0; i < this.keys.length; i++) {
      const key = this.keys[i];
      const status = this.localCache.get(key);
      
      if (!status || !status.isBlocked || status.blockedUntil <= now) {
        console.log(`🔑 [KeyRotationManagerV2] Chave ${i + 1}/${this.keys.length} selecionada via cache local`);
        return key;
      }
    }
    
    return null;
  }

  /**
   * 🚫 Marca chave como bloqueada
   */
  public async markKeyBlocked(key: string, blockDurationMs?: number, retryAfter?: number): Promise<void> {
    try {
      const index = this.keys.indexOf(key);
      if (index === -1) return;
      
      const now = Date.now();
      let duration = blockDurationMs || this.config.blockDurationMs;
      
      // Usar Retry-After se fornecido
      if (retryAfter) {
        duration = retryAfter * this.config.retryAfterMultiplier;
      }
      
      const blockedUntil = now + duration;
      
      // Bloquear no Redis se disponível
      if (this.redis) {
        await this.redis.setex(`blocked:key:${index}`, Math.ceil(duration / 1000), '1');
      }
      
      // Atualizar cache local
      const status: KeyStatus = {
        key,
        index,
        blockedUntil,
        isBlocked: true,
        lastUsed: now,
        successCount: 0,
        failureCount: 0,
        quotaExceededCount: 0
      };
      
      this.localCache.set(key, status);
      this.cacheExpiry.set(key, now + this.CACHE_TTL);
      
      console.log(`🚫 [KeyRotationManagerV2] Chave ${index + 1} bloqueada por ${Math.ceil(duration / 1000)}s`);
      
      // Atualizar métricas
      this.metrics.blockedKeys++;
      this.metrics.availableKeys = Math.max(0, this.metrics.availableKeys - 1);
      
    } catch (error) {
      console.error('[KeyRotationManagerV2] Erro ao bloquear chave:', error);
    }
  }

  /**
   * ✅ Marca chave como sucesso
   */
  public async markKeySuccess(key: string, responseTime: number): Promise<void> {
    try {
      const status = this.localCache.get(key);
      if (status) {
        status.successCount++;
        status.lastUsed = Date.now();
        this.localCache.set(key, status);
      }
      
      // Atualizar métricas
      this.metrics.successfulRequests++;
      this.metrics.averageResponseTime = 
        (this.metrics.averageResponseTime + responseTime) / 2;
      
    } catch (error) {
      console.error('[KeyRotationManagerV2] Erro ao marcar sucesso:', error);
    }
  }

  /**
   * ❌ Marca chave como falha
   */
  public async markKeyFailure(key: string, error: any): Promise<void> {
    try {
      const status = this.localCache.get(key);
      if (status) {
        status.failureCount++;
        status.lastUsed = Date.now();
        
        // Se é erro 429, incrementar contador específico
        if (error.status === 429 || error.message?.includes('429')) {
          status.quotaExceededCount++;
          this.metrics.quotaExceededRequests++;
        }
        
        this.localCache.set(key, status);
      }
      
      // Atualizar métricas
      this.metrics.failedRequests++;
      
    } catch (err) {
      console.error('[KeyRotationManagerV2] Erro ao marcar falha:', err);
    }
  }

  /**
   * ⏱️ Calcula delay para backoff exponencial
   */
  public calculateBackoffDelay(round: number): number {
    const baseDelay = Math.min(
      this.config.backoffBaseMs * Math.pow(2, round),
      this.config.backoffMaxMs
    );
    
    const jitter = Math.floor(Math.random() * this.config.jitterMs);
    return baseDelay + jitter;
  }

  /**
   * 🔄 Rotaciona para próxima chave
   */
  public async rotateToNext(): Promise<void> {
    try {
      // Incrementar índice no Redis se disponível
      if (this.redis) {
        await this.redis.incr('keyrotor:index');
      }
      this.metrics.lastRotation = Date.now();
    } catch (error) {
      console.error('[KeyRotationManagerV2] Erro ao rotacionar:', error);
    }
  }

  /**
   * 📊 Obtém status de todas as chaves
   */
  public async getKeysStatus(): Promise<KeyStatus[]> {
    const status: KeyStatus[] = [];
    const now = Date.now();
    
    for (let i = 0; i < this.keys.length; i++) {
      const key = this.keys[i];
      const cached = this.localCache.get(key);
      
      if (cached) {
        status.push({
          ...cached,
          isBlocked: cached.blockedUntil > now
        });
      } else {
        status.push({
          key: key.slice(-6), // Últimos 6 caracteres
          index: i,
          blockedUntil: 0,
          isBlocked: false,
          lastUsed: 0,
          successCount: 0,
          failureCount: 0,
          quotaExceededCount: 0
        });
      }
    }
    
    return status;
  }

  /**
   * 📊 Obtém métricas do sistema
   */
  public getMetrics(): RotationMetrics {
    const now = Date.now();
    let blockedCount = 0;
    let availableCount = 0;
    
    for (const status of this.localCache.values()) {
      if (status.isBlocked && status.blockedUntil > now) {
        blockedCount++;
      } else {
        availableCount++;
      }
    }
    
    return {
      ...this.metrics,
      blockedKeys: blockedCount,
      availableKeys: availableCount
    };
  }

  /**
   * 🧹 Limpa cache expirado
   */
  public clearExpiredCache(): void {
    const now = Date.now();
    
    for (const [key, expiry] of this.cacheExpiry.entries()) {
      if (now > expiry) {
        this.localCache.delete(key);
        this.cacheExpiry.delete(key);
      }
    }
  }

  /**
   * 🔄 Reseta todas as chaves (desbloqueia)
   */
  public async resetAllKeys(): Promise<void> {
    try {
      // Limpar Redis se disponível
      if (this.redis) {
        const keys = await this.redis.keys('blocked:key:*');
        if (keys.length > 0) {
          await this.redis.del(...keys);
        }
      }
      
      // Limpar cache local
      this.localCache.clear();
      this.cacheExpiry.clear();
      
      console.log('🔄 [KeyRotationManagerV2] Todas as chaves foram desbloqueadas');
    } catch (error) {
      console.error('[KeyRotationManagerV2] Erro ao resetar chaves:', error);
    }
  }

  /**
   * 📊 Obtém estatísticas detalhadas
   */
  public getDetailedStats(): any {
    const status = Array.from(this.localCache.values());
    const now = Date.now();
    
    return {
      totalKeys: this.keys.length,
      availableKeys: status.filter(s => !s.isBlocked || s.blockedUntil <= now).length,
      blockedKeys: status.filter(s => s.isBlocked && s.blockedUntil > now).length,
      metrics: this.getMetrics(),
      keyStats: status.map(s => ({
        index: s.index,
        key: s.key.slice(-6),
        isBlocked: s.isBlocked && s.blockedUntil > now,
        blockedUntil: s.blockedUntil,
        successRate: s.successCount + s.failureCount > 0 
          ? (s.successCount / (s.successCount + s.failureCount)) * 100 
          : 0,
        quotaExceededCount: s.quotaExceededCount
      }))
    };
  }
}
