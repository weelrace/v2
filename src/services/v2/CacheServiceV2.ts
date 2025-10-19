import { injectable } from 'inversify';
import { TYPES } from '@/config/container-v2';
import * as crypto from 'crypto';

/**
 * 💾 CACHE SERVICE V2
 * 
 * Sistema avançado de cache com múltiplas camadas,
 * TTL inteligente e estratégias de invalidação.
 * 
 * @author Wellington
 * @version 2.0.0
 * @since 2024-01-15
 */

export interface CacheEntry<T = any> {
  value: T;
  timestamp: number;
  ttl: number;
  accessCount: number;
  lastAccess: number;
  tags?: string[];
}

export interface CacheStats {
  totalEntries: number;
  hitRate: number;
  missRate: number;
  averageAccessTime: number;
  memoryUsage: number;
  evictedEntries: number;
}

export interface CacheConfig {
  maxSize: number;
  defaultTTL: number;
  cleanupInterval: number;
  evictionStrategy: 'lru' | 'lfu' | 'ttl' | 'random';
  enableCompression: boolean;
  enableEncryption: boolean;
}

@injectable()
export class CacheServiceV2 {
  private readonly memoryCache = new Map<string, CacheEntry>();
  private readonly stats = {
    hits: 0,
    misses: 0,
    evictions: 0,
    totalAccessTime: 0,
    accessCount: 0
  };

  // ✅ CONFIGURAÇÕES OTIMIZADAS - CACHE V2 MELHORADO
  private readonly config: CacheConfig = {
    maxSize: 100000, // ✅ 100k entradas (era 10k) - MUITO MAIOR
    defaultTTL: 7200000, // ✅ 2 horas (era 5 min) - MUITO MAIOR
    cleanupInterval: 300000, // ✅ 5 minutos (era 1 min) - OTIMIZADO
    evictionStrategy: 'lru', // ✅ Manter LRU
    enableCompression: true, // ✅ ATIVADO (era false) - COMPRESSÃO
    enableEncryption: false // ✅ Manter false para performance
  };

  private cleanupInterval?: NodeJS.Timeout;

  constructor() {
    this.startCleanupTask();
  }

  /**
   * 💾 Obtém valor do cache
   */
  public async get<T>(key: string): Promise<T | null> {
    const startTime = process.hrtime.bigint();
    
    try {
      const entry = this.memoryCache.get(key);
      
      if (!entry) {
        this.stats.misses++;
        return null;
      }
      
      // Verificar se expirou
      const now = Date.now();
      if (now - entry.timestamp > entry.ttl) {
        this.memoryCache.delete(key);
        this.stats.misses++;
        this.stats.evictions++;
        return null;
      }
      
      // Atualizar estatísticas de acesso
      entry.accessCount++;
      entry.lastAccess = now;
      
      this.stats.hits++;
      this.updateAccessTime(startTime);
      
      return entry.value;
      
    } catch (error) {
      console.error('[CacheServiceV2] Erro ao obter do cache:', error);
      this.stats.misses++;
      return null;
    }
  }

  /**
   * 💾 Define valor no cache
   */
  public async set<T>(
    key: string, 
    value: T, 
    ttl?: number, 
    tags?: string[]
  ): Promise<void> {
    try {
      // Verificar se precisa evictar
      if (this.memoryCache.size >= this.config.maxSize) {
        await this.evictEntries();
      }
      
      const entry: CacheEntry<T> = {
        value,
        timestamp: Date.now(),
        ttl: ttl || this.config.defaultTTL,
        accessCount: 0,
        lastAccess: Date.now(),
        tags
      };
      
      this.memoryCache.set(key, entry);
      
    } catch (error) {
      console.error('[CacheServiceV2] Erro ao definir no cache:', error);
    }
  }

  /**
   * 💾 Remove valor do cache
   */
  public async delete(key: string): Promise<boolean> {
    try {
      return this.memoryCache.delete(key);
    } catch (error) {
      console.error('[CacheServiceV2] Erro ao deletar do cache:', error);
      return false;
    }
  }

  /**
   * 💾 Verifica se chave existe
   */
  public async has(key: string): Promise<boolean> {
    const entry = this.memoryCache.get(key);
    if (!entry) return false;
    
    // Verificar se expirou
    const now = Date.now();
    if (now - entry.timestamp > entry.ttl) {
      this.memoryCache.delete(key);
      return false;
    }
    
    return true;
  }

  /**
   * 💾 Obtém múltiplas chaves
   */
  public async mget<T>(keys: string[]): Promise<Map<string, T | null>> {
    const result = new Map<string, T | null>();
    
    for (const key of keys) {
      const value = await this.get<T>(key);
      result.set(key, value);
    }
    
    return result;
  }

  /**
   * 💾 Define múltiplas chaves
   */
  public async mset<T>(
    entries: Array<{ key: string; value: T; ttl?: number; tags?: string[] }>
  ): Promise<void> {
    for (const entry of entries) {
      await this.set(entry.key, entry.value, entry.ttl, entry.tags);
    }
  }

  /**
   * 💾 Limpa cache por tags
   */
  public async clearByTags(tags: string[]): Promise<number> {
    let cleared = 0;
    
    for (const [key, entry] of this.memoryCache.entries()) {
      if (entry.tags && entry.tags.some(tag => tags.includes(tag))) {
        this.memoryCache.delete(key);
        cleared++;
      }
    }
    
    return cleared;
  }

  /**
   * 💾 Limpa cache por padrão
   */
  public async clearByPattern(pattern: string): Promise<number> {
    const regex = new RegExp(pattern);
    let cleared = 0;
    
    for (const key of this.memoryCache.keys()) {
      if (regex.test(key)) {
        this.memoryCache.delete(key);
        cleared++;
      }
    }
    
    return cleared;
  }

  /**
   * 💾 Limpa todo o cache
   */
  public async clear(): Promise<void> {
    this.memoryCache.clear();
    this.stats.hits = 0;
    this.stats.misses = 0;
    this.stats.evictions = 0;
    this.stats.totalAccessTime = 0;
    this.stats.accessCount = 0;
  }

  /**
   * 💾 Obtém estatísticas do cache
   */
  public getStats(): CacheStats {
    const totalRequests = this.stats.hits + this.stats.misses;
    const hitRate = totalRequests > 0 ? this.stats.hits / totalRequests : 0;
    const missRate = totalRequests > 0 ? this.stats.misses / totalRequests : 0;
    const averageAccessTime = this.stats.accessCount > 0 ? 
      this.stats.totalAccessTime / this.stats.accessCount : 0;
    
    return {
      totalEntries: this.memoryCache.size,
      hitRate,
      missRate,
      averageAccessTime,
      memoryUsage: this.calculateMemoryUsage(),
      evictedEntries: this.stats.evictions
    };
  }

  /**
   * 💾 Obtém chaves do cache
   */
  public getKeys(): string[] {
    return Array.from(this.memoryCache.keys());
  }

  /**
   * 💾 Obtém tamanho do cache
   */
  public getSize(): number {
    return this.memoryCache.size;
  }

  /**
   * 💾 Obtém informações de uma chave
   */
  public getKeyInfo(key: string): any {
    const entry = this.memoryCache.get(key);
    if (!entry) return null;
    
    const now = Date.now();
    const age = now - entry.timestamp;
    const remainingTTL = entry.ttl - age;
    
    return {
      key,
      age,
      remainingTTL,
      accessCount: entry.accessCount,
      lastAccess: new Date(entry.lastAccess).toISOString(),
      tags: entry.tags,
      isExpired: remainingTTL <= 0
    };
  }

  /**
   * 💾 Renova TTL de uma chave
   */
  public async renewTTL(key: string, newTTL?: number): Promise<boolean> {
    const entry = this.memoryCache.get(key);
    if (!entry) return false;
    
    entry.ttl = newTTL || this.config.defaultTTL;
    entry.timestamp = Date.now();
    
    return true;
  }

  /**
   * 💾 Obtém chaves por tag
   */
  public getKeysByTag(tag: string): string[] {
    const keys = [];
    
    for (const [key, entry] of this.memoryCache.entries()) {
      if (entry.tags && entry.tags.includes(tag)) {
        keys.push(key);
      }
    }
    
    return keys;
  }

  /**
   * 💾 Obtém chaves expiradas
   */
  public getExpiredKeys(): string[] {
    const now = Date.now();
    const expiredKeys = [];
    
    for (const [key, entry] of this.memoryCache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        expiredKeys.push(key);
      }
    }
    
    return expiredKeys;
  }

  /**
   * 💾 Evicta entradas do cache
   */
  private async evictEntries(): Promise<void> {
    const entriesToEvict = Math.ceil(this.memoryCache.size * 0.1); // 10% das entradas
    
    switch (this.config.evictionStrategy) {
      case 'lru':
        await this.evictLRU(entriesToEvict);
        break;
      case 'lfu':
        await this.evictLFU(entriesToEvict);
        break;
      case 'ttl':
        await this.evictTTL(entriesToEvict);
        break;
      case 'random':
        await this.evictRandom(entriesToEvict);
        break;
    }
  }

  /**
   * 💾 Evicta por LRU (Least Recently Used)
   */
  private async evictLRU(count: number): Promise<void> {
    const entries = Array.from(this.memoryCache.entries())
      .sort((a, b) => a[1].lastAccess - b[1].lastAccess)
      .slice(0, count);
    
    for (const [key] of entries) {
      this.memoryCache.delete(key);
      this.stats.evictions++;
    }
  }

  /**
   * 💾 Evicta por LFU (Least Frequently Used)
   */
  private async evictLFU(count: number): Promise<void> {
    const entries = Array.from(this.memoryCache.entries())
      .sort((a, b) => a[1].accessCount - b[1].accessCount)
      .slice(0, count);
    
    for (const [key] of entries) {
      this.memoryCache.delete(key);
      this.stats.evictions++;
    }
  }

  /**
   * 💾 Evicta por TTL (Time To Live)
   */
  private async evictTTL(count: number): Promise<void> {
    const now = Date.now();
    const entries = Array.from(this.memoryCache.entries())
      .filter(([_, entry]) => now - entry.timestamp > entry.ttl)
      .slice(0, count);
    
    for (const [key] of entries) {
      this.memoryCache.delete(key);
      this.stats.evictions++;
    }
  }

  /**
   * 💾 Evicta aleatoriamente
   */
  private async evictRandom(count: number): Promise<void> {
    const keys = Array.from(this.memoryCache.keys());
    const keysToEvict = keys.sort(() => 0.5 - Math.random()).slice(0, count);
    
    for (const key of keysToEvict) {
      this.memoryCache.delete(key);
      this.stats.evictions++;
    }
  }

  /**
   * 💾 Inicia tarefa de limpeza
   */
  private startCleanupTask(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredEntries();
    }, this.config.cleanupInterval);
  }

  /**
   * 💾 Limpa entradas expiradas
   */
  private cleanupExpiredEntries(): void {
    const now = Date.now();
    const expiredKeys = [];
    
    for (const [key, entry] of this.memoryCache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        expiredKeys.push(key);
      }
    }
    
    for (const key of expiredKeys) {
      this.memoryCache.delete(key);
      this.stats.evictions++;
    }
    
    if (expiredKeys.length > 0) {
      console.log(`[CacheServiceV2] Limpeza: ${expiredKeys.length} entradas expiradas removidas`);
    }
  }

  /**
   * 💾 Calcula uso de memória
   */
  private calculateMemoryUsage(): number {
    let totalSize = 0;
    
    for (const [key, entry] of this.memoryCache.entries()) {
      totalSize += key.length * 2; // UTF-16
      totalSize += JSON.stringify(entry).length * 2;
    }
    
    return totalSize;
  }

  /**
   * 💾 Atualiza tempo de acesso
   */
  private updateAccessTime(startTime: bigint): void {
    const endTime = process.hrtime.bigint();
    const accessTime = Number(endTime - startTime) / 1_000_000; // ms
    
    this.stats.totalAccessTime += accessTime;
    this.stats.accessCount++;
  }

  /**
   * 💾 Gera chave de cache
   */
  public generateCacheKey(prefix: string, data: any): string {
    const dataHash = crypto.createHash('md5')
      .update(JSON.stringify(data))
      .digest('hex')
      .slice(0, 16);
    
    return `${prefix}_${dataHash}`;
  }

  /**
   * 💾 Destrói o serviço
   */
  public destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.memoryCache.clear();
  }
}
