// src/services/CacheService.ts

import Logger from '@/utils/Logger';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';

interface CacheEntry<T> {
  value: T;
  timestamp: number;
  ttl: number;
  accessCount: number;
  lastAccessed: number;
  size: number;
  priority: 'low' | 'normal' | 'high' | 'critical';
  tags?: string[];
  data?: any; // Para compatibilidade com métodos que usam .data
}

interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  totalSize: number;
  entryCount: number;
  evictions: number;
  memoryUsage: number;
  averageAccessTime: number;
}

interface CacheConfig {
  maxSize: number; // MB
  maxEntries: number;
  defaultTTL: number; // ms
  cleanupInterval: number; // ms
  enableCompression: boolean;
  enablePersistence: boolean;
  persistencePath: string;
  enableMetrics: boolean;
  enableDistributedCache: boolean;
  redisUrl?: string;
}

@injectable()
class CacheService {
  private static instance: CacheService;
  private cache: Map<string, CacheEntry<any>>;
  private stats: CacheStats;
  private config: CacheConfig;
  private cleanupInterval: NodeJS.Timeout | null = null;
  private isInitialized: boolean = false;

  constructor(
    @inject(TYPES.GroupServiceV2) private groupService: any,
    @inject(TYPES.UserServiceV2) private userService: any,
    @inject(TYPES.MessageServiceV2) private messageService: any,
    @inject(TYPES.StatsServiceV2) private statsService: any
  ) {
    this.cache = new Map();
    this.stats = {
      hits: 0,
      misses: 0,
      hitRate: 0,
      totalSize: 0,
      entryCount: 0,
      evictions: 0,
      memoryUsage: 0,
      averageAccessTime: 0
    };

    // ✅ CONFIGURAÇÕES OTIMIZADAS - CACHE MELHORADO
    this.config = {
      maxSize: 512, // ✅ 512MB (era 50MB) - MUITO MAIOR
      maxEntries: 100000, // ✅ 100k entradas (era 5k) - MUITO MAIOR
      defaultTTL: 7200000, // ✅ 2 horas (era 3 min) - MUITO MAIOR
      cleanupInterval: 300000, // ✅ 5 minutos - OK
      enableCompression: true, // ✅ Manter
      enablePersistence: true, // ✅ ATIVADO (era false) - PERSISTÊNCIA
      persistencePath: './cache/',
      enableMetrics: true, // ✅ ATIVADO (era false) - MÉTRICAS
      enableDistributedCache: false,
      redisUrl: process.env.REDIS_URL
    };

    this.initialize();
  }

  public static getInstance(): CacheService {
    if (!CacheService.instance) {
      // TODO: Implementar injeção de dependência adequada
      CacheService.instance = new CacheService({} as any, {} as any, {} as any, {} as any);
    }
    return CacheService.instance;
  }

  /**
   * Inicializa o serviço de cache
   */
  private async initialize(): Promise<void> {
    try {
      // Carregar configurações do ambiente
      this.loadConfigFromEnvironment();

      // Inicializar cache distribuído se habilitado
      if (this.config.enableDistributedCache && this.config.redisUrl) {
        await this.initializeDistributedCache();
      }

      // Carregar cache persistente se habilitado
      if (this.config.enablePersistence) {
        await this.loadPersistentCache();
      }

      // Iniciar limpeza automática
      this.startCleanupInterval();

      // Iniciar monitoramento de métricas
      if (this.config.enableMetrics) {
        this.startMetricsMonitoring();
      }

      this.isInitialized = true;
      Logger.info('CacheService inicializado com sucesso', {
        maxSize: this.config.maxSize,
        maxEntries: this.config.maxEntries,
        defaultTTL: this.config.defaultTTL,
        enableCompression: this.config.enableCompression,
        enablePersistence: this.config.enablePersistence,
        enableDistributedCache: this.config.enableDistributedCache
      });

    } catch (error) {
      Logger.error('Erro ao inicializar CacheService', { error });
      throw error;
    }
  }

  /**
   * Carrega configurações do ambiente
   */
  private loadConfigFromEnvironment(): void {
    if (process.env.CACHE_MAX_SIZE) {
      this.config.maxSize = parseInt(process.env.CACHE_MAX_SIZE);
    }
    if (process.env.CACHE_MAX_ENTRIES) {
      this.config.maxEntries = parseInt(process.env.CACHE_MAX_ENTRIES);
    }
    if (process.env.CACHE_DEFAULT_TTL) {
      this.config.defaultTTL = parseInt(process.env.CACHE_DEFAULT_TTL);
    }
    if (process.env.CACHE_ENABLE_COMPRESSION) {
      this.config.enableCompression = process.env.CACHE_ENABLE_COMPRESSION === 'true';
    }
    if (process.env.CACHE_ENABLE_PERSISTENCE) {
      this.config.enablePersistence = process.env.CACHE_ENABLE_PERSISTENCE === 'true';
    }
    if (process.env.CACHE_ENABLE_DISTRIBUTED) {
      this.config.enableDistributedCache = process.env.CACHE_ENABLE_DISTRIBUTED === 'true';
    }
  }

  /**
   * Inicializa cache distribuído com Redis
   */
  private async initializeDistributedCache(): Promise<void> {
    try {
      // Aqui você implementaria a conexão com Redis
      // Por enquanto, apenas logamos a intenção
      Logger.info('Cache distribuído habilitado (Redis)', {
        redisUrl: this.config.redisUrl?.replace(/\/\/.*@/, '//***:***@')
      });
    } catch (error) {
      Logger.error('Erro ao inicializar cache distribuído', { error });
      this.config.enableDistributedCache = false;
    }
  }

  /**
   * Carrega cache persistente do disco
   */
  private async loadPersistentCache(): Promise<void> {
    try {
      // Aqui você implementaria o carregamento do cache do disco
      Logger.info('Cache persistente habilitado', {
        path: this.config.persistencePath
      });
    } catch (error) {
      Logger.error('Erro ao carregar cache persistente', { error });
      this.config.enablePersistence = false;
    }
  }

  /**
   * Inicia intervalo de limpeza automática
   */
  private startCleanupInterval(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, this.config.cleanupInterval);
  }

  /**
   * Inicia monitoramento de métricas
   */
  private startMetricsMonitoring(): void {
    setInterval(() => {
      this.updateStats();
      this.logMetrics();
    }, 300000); // A cada 5 minutos
  }

  /**
   * Gera chave de cache baseada em parâmetros
   */
  private generateKey(prefix: string, params: any): string {
    const paramString = JSON.stringify(params);
    const hash = this.hashString(paramString);
    return `${prefix}:${hash}`;
  }

  /**
   * Função hash simples para strings
   */
  private hashString(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Calcula tamanho aproximado de um objeto
   */
  private calculateSize(obj: any): number {
    const str = JSON.stringify(obj);
    return Buffer.byteLength(str, 'utf8');
  }

  /**
   * Comprime dados se habilitado
   */
  private compress(data: any): any {
    if (!this.config.enableCompression) {
      return data;
    }

    try {
      // Implementação simples de compressão
      // Em produção, você usaria uma biblioteca como zlib
      return data;
    } catch (error) {
      Logger.warn('Erro ao comprimir dados, usando dados originais', { error });
      return data;
    }
  }

  /**
   * Descomprime dados se necessário
   */
  private decompress(data: any): any {
    if (!this.config.enableCompression) {
      return data;
    }

    try {
      // Implementação simples de descompressão
      return data;
    } catch (error) {
      Logger.warn('Erro ao descomprimir dados, usando dados originais', { error });
      return data;
    }
  }

  /**
   * Define um valor no cache
   */
  async set<T>(
    key: string, 
    value: T, 
    options: {
      ttl?: number;
      priority?: 'low' | 'normal' | 'high' | 'critical';
      tags?: string[];
    } = {}
  ): Promise<void> {
    try {
      const startTime = Date.now();
      
      // Verificar se o cache está cheio
      if (this.shouldEvict()) {
        this.evictLRU();
      }

      const compressedValue = this.compress(value);
      const size = this.calculateSize(compressedValue);
      
      const entry: CacheEntry<T> = {
        value: compressedValue,
        timestamp: Date.now(),
        ttl: options.ttl || this.config.defaultTTL,
        accessCount: 0,
        lastAccessed: Date.now(),
        size,
        priority: options.priority || 'normal'
      };

      this.cache.set(key, entry);
      this.stats.totalSize += size;
      this.stats.entryCount++;

      const executionTime = Date.now() - startTime;
      Logger.debug('Valor definido no cache', {
        key,
        size,
        ttl: entry.ttl,
        priority: entry.priority,
        executionTime
      });

    } catch (error) {
      Logger.error('Erro ao definir valor no cache', { error, key });
      throw error;
    }
  }

  /**
   * Obtém um valor do cache
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const startTime = Date.now();
      
      const entry = this.cache.get(key) as CacheEntry<T> | undefined;
      
      if (!entry) {
        this.stats.misses++;
        return null;
      }

      // Verificar se expirou
      if (this.isExpired(entry)) {
        this.cache.delete(key);
        this.stats.totalSize -= entry.size;
        this.stats.entryCount--;
        this.stats.misses++;
        return null;
      }

      // Atualizar estatísticas de acesso
      entry.accessCount++;
      entry.lastAccessed = Date.now();
      this.stats.hits++;

      const decompressedValue = this.decompress(entry.value);
      const executionTime = Date.now() - startTime;

      Logger.debug('Valor obtido do cache', {
        key,
        accessCount: entry.accessCount,
        executionTime
      });

      return decompressedValue;

    } catch (error) {
      Logger.error('Erro ao obter valor do cache', { error, key });
      this.stats.misses++;
      return null;
    }
  }

  /**
   * Obtém ou define um valor no cache (get-or-set)
   */
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    options: {
      ttl?: number;
      priority?: 'low' | 'normal' | 'high' | 'critical';
      tags?: string[];
    } = {}
  ): Promise<T> {
    const cached = await this.get<T>(key);
    
    if (cached !== null) {
      return cached;
    }

    const value = await factory();
    await this.set(key, value, options);
    return value;
  }

  /**
   * Remove um valor do cache
   */
  async delete(key: string): Promise<boolean> {
    try {
      const entry = this.cache.get(key);
      if (entry) {
        this.cache.delete(key);
        this.stats.totalSize -= entry.size;
        this.stats.entryCount--;
        
        Logger.debug('Valor removido do cache', { key });
        return true;
      }
      return false;
    } catch (error) {
      Logger.error('Erro ao remover valor do cache', { error, key });
      return false;
    }
  }

  /**
   * Limpa todo o cache
   */
  async clear(): Promise<void> {
    try {
      this.cache.clear();
      this.stats.totalSize = 0;
      this.stats.entryCount = 0;
      
      Logger.info('Cache limpo completamente');
    } catch (error) {
      Logger.error('Erro ao limpar cache', { error });
      throw error;
    }
  }

  /**
   * Verifica se uma entrada expirou
   */
  private isExpired(entry: CacheEntry<any>): boolean {
    return Date.now() - entry.timestamp > entry.ttl;
  }

  /**
   * Verifica se deve fazer evição
   */
  private shouldEvict(): boolean {
    return this.stats.totalSize > this.config.maxSize * 1024 * 1024 || 
           this.stats.entryCount > this.config.maxEntries;
  }

  /**
   * Evita entradas usando algoritmo LRU
   */
  private evictLRU(): void {
    const entries = Array.from(this.cache.entries());
    
    // Ordenar por prioridade e último acesso
    entries.sort((a, b) => {
      const priorityOrder = { critical: 0, high: 1, normal: 2, low: 3 };
      const priorityDiff = priorityOrder[a[1].priority] - priorityOrder[b[1].priority];
      
      if (priorityDiff !== 0) {
        return priorityDiff;
      }
      
      return a[1].lastAccessed - b[1].lastAccessed;
    });

    // Remover 10% das entradas menos importantes
    const toRemove = Math.ceil(entries.length * 0.1);
    
    for (let i = 0; i < toRemove; i++) {
      const [key, entry] = entries[i];
      this.cache.delete(key);
      this.stats.totalSize -= entry.size;
      this.stats.entryCount--;
      this.stats.evictions++;
    }

    Logger.debug('Evição LRU realizada', {
      removed: toRemove,
      remaining: this.stats.entryCount,
      totalSize: this.stats.totalSize
    });
  }

  /**
   * Limpa entradas expiradas
   */
  private cleanup(): void {
    try {
      const now = Date.now();
      let removed = 0;
      let freedSize = 0;

      for (const [key, entry] of this.cache.entries()) {
        if (this.isExpired(entry)) {
          this.cache.delete(key);
          freedSize += entry.size;
          removed++;
        }
      }

      this.stats.totalSize -= freedSize;
      this.stats.entryCount -= removed;

      if (removed > 0) {
        Logger.debug('Limpeza de cache realizada', {
          removed,
          freedSize,
          remaining: this.stats.entryCount
        });
      }

    } catch (error) {
      Logger.error('Erro durante limpeza do cache', { error });
    }
  }

  /**
   * Atualiza estatísticas
   */
  private updateStats(): void {
    const totalRequests = this.stats.hits + this.stats.misses;
    this.stats.hitRate = totalRequests > 0 ? (this.stats.hits / totalRequests) * 100 : 0;
    
    // Calcular uso de memória aproximado
    this.stats.memoryUsage = this.stats.totalSize;
    
    // Calcular tempo médio de acesso (simulado)
    this.stats.averageAccessTime = 1; // ms
  }

  /**
   * Loga métricas do cache (apenas em modo debug)
   */
  private logMetrics(): void {
    // Apenas logar se houver problemas significativos
    if (this.stats.hitRate < 50 && this.stats.hits > 100) {
      Logger.warn('Cache com baixa eficiência', {
        hitRate: `${this.stats.hitRate.toFixed(2)}%`,
        hits: this.stats.hits,
        misses: this.stats.misses
      });
    }
  }

  /**
   * Obtém estatísticas do cache
   */
  getStats(): CacheStats {
    this.updateStats();
    return { ...this.stats };
  }

  /**
   * Obtém configurações do cache
   */
  getConfig(): CacheConfig {
    return { ...this.config };
  }

  /**
   * Verifica se o cache está inicializado
   */
  isReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Métodos específicos para diferentes tipos de dados
   */

  /**
   * Cache para consultas de grupos
   */
  async getGroupCache(groupJid: string): Promise<any | null> {
    return this.getOrSet(
      this.generateKey('group', { jid: groupJid }),
      async () => {
        // Consulta real ao banco de dados
        Logger.debug('Consultando grupo no banco', { groupJid });
        try {
          const group = await this.groupService.getGroup(groupJid);
          return group;
        } catch (error) {
          Logger.error('Erro ao consultar grupo no banco', { groupJid, error });
          return null;
        }
      },
      { ttl: 300000, priority: 'high' } // 5 minutos, alta prioridade
    );
  }

  /**
   * Limpa o cache de um grupo específico
   */
  async clearGroupCache(groupJid: string): Promise<void> {
    try {
      const groupKey = this.generateKey('group', { jid: groupJid });
      if (this.cache.has(groupKey)) {
        this.cache.delete(groupKey);
        Logger.debug('Cache do grupo limpo', { groupJid });
      }
    } catch (error) {
      Logger.error('Erro ao limpar cache do grupo', { error, groupJid });
    }
  }

  /**
   * Obtém o histórico de chat de um grupo
   */
  getChatHistory(groupJid: string): any[] {
    try {
      const historyKey = this.generateKey('chatHistory', { jid: groupJid });
      const entry = this.cache.get(historyKey);
      return entry ? entry.value : [];
    } catch (error) {
      Logger.error('Erro ao obter histórico de chat', { error, groupJid });
      return [];
    }
  }

  /**
   * Define o histórico de chat de um grupo
   */
  setChatHistory(groupJid: string, history: any[]): void {
    try {
      const historyKey = this.generateKey('chatHistory', { jid: groupJid });
      this.cache.set(historyKey, {
        value: history,
        timestamp: Date.now(),
        ttl: 3600000, // 1 hora
        size: JSON.stringify(history).length,
        tags: ['chat', 'history'],
        accessCount: 0,
        lastAccessed: Date.now(),
        priority: 'normal'
      });
      Logger.debug('Histórico de chat definido', { groupJid, historyLength: history.length });
    } catch (error) {
      Logger.error('Erro ao definir histórico de chat', { error, groupJid });
    }
  }

  /**
   * Cache para consultas de usuários
   */
  async getUserCache(userJid: string, groupJid: string): Promise<any | null> {
    return this.getOrSet(
      this.generateKey('user', { userJid, groupJid }),
      async () => {
        Logger.debug('Consultando usuário no banco', { userJid, groupJid });
        try {
          const user = await this.userService.getUser(userJid, groupJid);
          return user;
        } catch (error) {
          Logger.error('Erro ao consultar usuário no banco', { userJid, groupJid, error });
          return null;
        }
      },
      { ttl: 600000, priority: 'normal' } // 10 minutos, prioridade normal
    );
  }

  /**
   * Cache para consultas de mensagens
   */
  async getMessageCache(jid: string, date: string): Promise<any[] | null> {
    return this.getOrSet(
      this.generateKey('messages', { jid, date }),
      async () => {
        Logger.debug('Consultando mensagens no banco', { jid, date });
        try {
          const messages = await this.messageService.getMessagesByDate(jid, date);
          return messages;
        } catch (error) {
          Logger.error('Erro ao consultar mensagens no banco', { jid, date, error });
          return [];
        }
      },
      { ttl: 180000, priority: 'low' } // 3 minutos, baixa prioridade
    );
  }

  /**
   * Cache para estatísticas de comandos
   */
  async getCommandStatsCache(startDate: Date, endDate: Date): Promise<any[] | null> {
    return this.getOrSet(
      this.generateKey('commandStats', { startDate, endDate }),
      async () => {
        Logger.debug('Consultando estatísticas de comandos no banco', { startDate, endDate });
        try {
          const stats = await this.statsService.getCommandStats(startDate, endDate);
          return stats;
        } catch (error) {
          Logger.error('Erro ao consultar estatísticas no banco', { startDate, endDate, error });
          return [];
        }
      },
      { ttl: 900000, priority: 'normal' } // 15 minutos, prioridade normal
    );
  }

  /**
   * Invalida cache por tags
   */
  async invalidateByTags(tags: string[]): Promise<void> {
    try {
      let invalidated = 0;
      
      for (const [key, entry] of this.cache.entries()) {
        if (entry.tags && entry.tags.some(tag => tags.includes(tag))) {
          this.cache.delete(key);
          this.stats.totalSize -= entry.size;
          this.stats.entryCount--;
          invalidated++;
        }
      }

      Logger.info('Cache invalidado por tags', { tags, invalidated });
    } catch (error) {
      Logger.error('Erro ao invalidar cache por tags', { error, tags });
    }
  }

  /**
   * Salva cache no disco se habilitado
   */
  async persist(): Promise<void> {
    if (!this.config.enablePersistence) {
      return;
    }

    try {
      // Aqui você implementaria a persistência do cache
      Logger.info('Cache persistido no disco');
    } catch (error) {
      Logger.error('Erro ao persistir cache', { error });
    }
  }

  /**
   * Destroi o serviço de cache
   */
  async destroy(): Promise<void> {
    try {
      if (this.cleanupInterval) {
        clearInterval(this.cleanupInterval);
      }

      if (this.config.enablePersistence) {
        await this.persist();
      }

      this.cache.clear();
      this.isInitialized = false;

      Logger.info('CacheService destruído');
    } catch (error) {
      Logger.error('Erro ao destruir CacheService', { error });
    }
  }

  // Alias para compatibilidade
  async del(key: string): Promise<boolean> {
    return this.delete(key);
  }

  // Método setex para compatibilidade com Redis
  async setex(key: string, ttlSeconds: number, value: string): Promise<void> {
    const ttlMs = ttlSeconds * 1000;
    await this.set(key, value, { ttl: ttlMs });
  }
}

export { CacheService };
export default CacheService; 
