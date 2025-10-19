import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';

/**
 * 🗄️ UNIFIED CACHE MANAGER
 * 
 * Gerenciador unificado de cache para evitar conflitos
 * e garantir consistência entre diferentes sistemas de cache.
 * 
 * @author Wellington
 * @version 1.0.0
 * @since 2024-01-15
 */

export interface CacheEntry<T = any> {
  value: T;
  timestamp: number;
  ttl: number;
  accessCount: number;
  lastAccess: number;
  source: string; // Identifica qual sistema criou o cache
}

export interface CacheStats {
  totalEntries: number;
  hitRate: number;
  missRate: number;
  memoryUsage: number;
  sources: Record<string, number>;
}

@injectable()
export class UnifiedCacheManager {
  private cache = new Map<string, CacheEntry>();
  private stats = {
    hits: 0,
    misses: 0,
    evictions: 0
  };
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.startCleanup();
  }

  /**
   * 💾 Armazenar valor no cache
   */
  public set<T>(key: string, value: T, ttl: number = 3600000, source: string = 'default'): void {
    const entry: CacheEntry<T> = {
      value,
      timestamp: Date.now(),
      ttl,
      accessCount: 0,
      lastAccess: Date.now(),
      source
    };

    this.cache.set(key, entry);
    console.log(`💾 [UnifiedCacheManager] Cache set: ${key} (source: ${source}, ttl: ${ttl}ms)`);
  }

  /**
   * 📖 Obter valor do cache
   */
  public get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      this.stats.misses++;
      return null;
    }

    // Verificar se expirou
    const now = Date.now();
    if (now - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      this.stats.misses++;
      this.stats.evictions++;
      return null;
    }

    // Atualizar estatísticas de acesso
    entry.accessCount++;
    entry.lastAccess = now;
    this.stats.hits++;

    return entry.value;
  }

  /**
   * 🗑️ Remover do cache
   */
  public delete(key: string): boolean {
    const deleted = this.cache.delete(key);
    if (deleted) {
      console.log(`🗑️ [UnifiedCacheManager] Cache delete: ${key}`);
    }
    return deleted;
  }

  /**
   * 🧹 Limpar cache por fonte
   */
  public clearBySource(source: string): number {
    let cleared = 0;
    for (const [key, entry] of this.cache.entries()) {
      if (entry.source === source) {
        this.cache.delete(key);
        cleared++;
      }
    }
    console.log(`🧹 [UnifiedCacheManager] Limpeza por fonte '${source}': ${cleared} entradas removidas`);
    return cleared;
  }

  /**
   * 🧹 Limpeza automática
   */
  private startCleanup(): void {
    // Limpar a cada 5 minutos
    this.cleanupInterval = setInterval(() => {
      try {
        const now = Date.now();
        let cleanedCount = 0;

        for (const [key, entry] of this.cache.entries()) {
          // Limpar entradas expiradas
          if (now - entry.timestamp > entry.ttl) {
            this.cache.delete(key);
            cleanedCount++;
            this.stats.evictions++;
          }
          // Limpar entradas antigas sem acesso (mais de 1 hora)
          else if (now - entry.lastAccess > 3600000) {
            this.cache.delete(key);
            cleanedCount++;
            this.stats.evictions++;
          }
        }

        if (cleanedCount > 0) {
          console.log(`🧹 [UnifiedCacheManager] Limpeza automática: ${cleanedCount} entradas removidas`);
        }

      } catch (error) {
        console.error('❌ [UnifiedCacheManager] Erro na limpeza automática:', error);
      }
    }, 300000); // 5 minutos

    console.log('🧹 [UnifiedCacheManager] Limpeza automática iniciada');
  }

  /**
   * 🛑 Parar limpeza automática
   */
  public stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
      console.log('🛑 [UnifiedCacheManager] Limpeza automática parada');
    }
  }

  /**
   * 📊 Obter estatísticas
   */
  public getStats(): CacheStats {
    const totalRequests = this.stats.hits + this.stats.misses;
    const hitRate = totalRequests > 0 ? (this.stats.hits / totalRequests) * 100 : 0;
    const missRate = totalRequests > 0 ? (this.stats.misses / totalRequests) * 100 : 0;

    // Contar entradas por fonte
    const sources: Record<string, number> = {};
    for (const entry of this.cache.values()) {
      sources[entry.source] = (sources[entry.source] || 0) + 1;
    }

    return {
      totalEntries: this.cache.size,
      hitRate: Math.round(hitRate * 100) / 100,
      missRate: Math.round(missRate * 100) / 100,
      memoryUsage: this.estimateMemoryUsage(),
      sources
    };
  }

  /**
   * 📏 Estimar uso de memória
   */
  private estimateMemoryUsage(): number {
    let totalSize = 0;
    for (const [key, entry] of this.cache.entries()) {
      totalSize += key.length * 2; // String length * 2 bytes
      totalSize += JSON.stringify(entry).length * 2; // JSON size * 2 bytes
    }
    return totalSize;
  }

  /**
   * 🔍 Verificar se chave existe
   */
  public has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;
    
    // Verificar se expirou
    const now = Date.now();
    if (now - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return false;
    }
    
    return true;
  }

  /**
   * 📋 Listar todas as chaves
   */
  public keys(): string[] {
    return Array.from(this.cache.keys());
  }

  /**
   * 🧹 Limpar todo o cache
   */
  public clear(): void {
    this.cache.clear();
    this.stats = { hits: 0, misses: 0, evictions: 0 };
    console.log('🧹 [UnifiedCacheManager] Cache completamente limpo');
  }

  /**
   * 🔄 Sincronizar com outros sistemas de cache
   */
  public syncWithOtherCaches(): void {
    // TODO: Implementar sincronização com outros sistemas de cache
    console.log('🔄 [UnifiedCacheManager] Sincronização com outros caches (TODO)');
  }
}
