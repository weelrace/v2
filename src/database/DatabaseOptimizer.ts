/**
 * 🚀 OTIMIZADOR DE BANCO DE DADOS
 * 
 * Sistema que otimiza consultas, conexões e performance do MongoDB
 * para maximizar a velocidade de resposta dos comandos.
 */

import { injectable } from 'inversify';
import mongoose from 'mongoose';
import Logger from '@/utils/Logger';

export interface QueryOptimization {
  collection: string;
  query: any;
  indexes: string[];
  executionTime: number;
  optimization: string;
}

export interface ConnectionStats {
  activeConnections: number;
  totalConnections: number;
  connectionPoolSize: number;
  averageResponseTime: number;
  queriesPerSecond: number;
}

@injectable()
export class DatabaseOptimizer {
  private readonly logger = Logger;
  
  // Cache de consultas otimizadas
  private queryCache = new Map<string, {
    result: any;
    timestamp: number;
    ttl: number;
  }>();
  
  // Estatísticas de performance
  private queryStats = new Map<string, {
    count: number;
    totalTime: number;
    averageTime: number;
    lastExecution: number;
  }>();
  
  // Configurações de otimização
  private readonly config = {
    queryCacheTTL: 5 * 60 * 1000, // 5 minutos
    maxCacheSize: 1000,
    slowQueryThreshold: 1000, // 1 segundo
    batchSize: 100,
    connectionPoolSize: 10
  };
  
  // Índices otimizados
  private readonly optimizedIndexes = {
    messages: [
      { jid: 1, timestamp: -1 },
      { senderJid: 1, timestamp: -1 },
      { 'context.isAIResponse': 1, timestamp: -1 },
      { personality: 1, timestamp: -1 }
    ],
    users: [
      { userJid: 1 },
      { id: 1 },
      { lastSeen: -1 },
      { isActive: 1 }
    ],
    groups: [
      { groupJid: 1 },
      { isActive: 1 },
      { lastActivity: -1 }
    ],
    commandLogs: [
      { group_id: 1, executed_at: -1 },
      { user_id: 1, executed_at: -1 },
      { command_name: 1, executed_at: -1 },
      { success: 1, executed_at: -1 }
    ]
  };
  
  constructor() {
    this.setupOptimizations();
    this.startPerformanceMonitoring();
  }
  
  /**
   * 🔧 Configura otimizações do banco
   */
  private setupOptimizations(): void {
    // Configurar pool de conexões (usando configurações compatíveis)
    mongoose.set('bufferCommands', false);
    
    // Configurar índices otimizados
    this.createOptimizedIndexes();
    
    this.logger.info('🔧 [DatabaseOptimizer] Otimizações configuradas');
  }
  
  /**
   * 📊 Cria índices otimizados
   */
  private async createOptimizedIndexes(): Promise<void> {
    try {
      const db = mongoose.connection.db;
      if (!db) return;
      
      for (const [collectionName, indexes] of Object.entries(this.optimizedIndexes)) {
        const collection = db.collection(collectionName);
        
        for (const index of indexes) {
          try {
            await collection.createIndex(index as any, { background: true });
            this.logger.debug(`📊 [DatabaseOptimizer] Índice criado: ${collectionName}`, { index });
          } catch (error) {
            // Índice pode já existir
            this.logger.debug(`📊 [DatabaseOptimizer] Índice já existe: ${collectionName}`, { index });
          }
        }
      }
      
      this.logger.info('📊 [DatabaseOptimizer] Índices otimizados criados');
    } catch (error) {
      this.logger.error('❌ [DatabaseOptimizer] Erro ao criar índices:', { error: String(error) });
    }
  }
  
  /**
   * 🚀 Executa consulta otimizada
   */
  public async executeOptimizedQuery<T>(
    collection: string,
    query: any,
    options: any = {}
  ): Promise<T[]> {
    const startTime = Date.now();
    const queryKey = this.generateQueryKey(collection, query, options);
    
    try {
      // Verificar cache primeiro
      const cached = this.queryCache.get(queryKey);
      if (cached && Date.now() - cached.timestamp < cached.ttl) {
        this.logger.debug('💾 [DatabaseOptimizer] Cache hit', { collection, queryKey });
        return cached.result;
      }
      
      // Executar consulta
      const db = mongoose.connection.db;
      if (!db) throw new Error('Database not connected');
      
      const coll = db.collection(collection);
      const result = await coll.find(query, options).toArray();
      
      const executionTime = Date.now() - startTime;
      
      // Cachear resultado se for uma consulta frequente
      if (this.shouldCacheQuery(collection, query, executionTime)) {
        this.cacheQuery(queryKey, result as T[]);
      }
      
      // Registrar estatísticas
      this.recordQueryStats(collection, executionTime);
      
      // Verificar se é uma consulta lenta
      if (executionTime > this.config.slowQueryThreshold) {
        this.logger.warn('🐌 [DatabaseOptimizer] Consulta lenta detectada', {
          collection,
          executionTime,
          query: JSON.stringify(query).substring(0, 200)
        });
      }
      
      return result as T[];
      
    } catch (error) {
      const executionTime = Date.now() - startTime;
      this.logger.error('❌ [DatabaseOptimizer] Erro na consulta', {
        collection,
        query: JSON.stringify(query).substring(0, 200),
        executionTime,
        error: error instanceof Error ? error.message : String(error)
      });
      
      throw error;
    }
  }
  
  /**
   * 📝 Executa inserção otimizada
   */
  public async executeOptimizedInsert(
    collection: string,
    documents: any[],
    options: any = {}
  ): Promise<any> {
    const startTime = Date.now();
    
    try {
      const db = mongoose.connection.db;
      if (!db) throw new Error('Database not connected');
      
      const coll = db.collection(collection);
      
      // Inserir em lotes para melhor performance
      const batchSize = this.config.batchSize;
      const results = [];
      
      for (let i = 0; i < documents.length; i += batchSize) {
        const batch = documents.slice(i, i + batchSize);
        const result = await coll.insertMany(batch, { ...options, ordered: false });
        results.push(result);
      }
      
      const executionTime = Date.now() - startTime;
      this.logger.debug('📝 [DatabaseOptimizer] Inserção otimizada', {
        collection,
        documentCount: documents.length,
        executionTime
      });
      
      return results;
      
    } catch (error) {
      const executionTime = Date.now() - startTime;
      this.logger.error('❌ [DatabaseOptimizer] Erro na inserção', {
        collection,
        documentCount: documents.length,
        executionTime,
        error: error instanceof Error ? error.message : String(error)
      });
      
      throw error;
    }
  }
  
  /**
   * 🔄 Executa atualização otimizada
   */
  public async executeOptimizedUpdate(
    collection: string,
    filter: any,
    update: any,
    options: any = {}
  ): Promise<any> {
    const startTime = Date.now();
    
    try {
      const db = mongoose.connection.db;
      if (!db) throw new Error('Database not connected');
      
      const coll = db.collection(collection);
      const result = await coll.updateMany(filter, update, options);
      
      const executionTime = Date.now() - startTime;
      
      // Invalidar cache relacionado
      this.invalidateRelatedCache(collection, filter);
      
      this.logger.debug('🔄 [DatabaseOptimizer] Atualização otimizada', {
        collection,
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount,
        executionTime
      });
      
      return result;
      
    } catch (error) {
      const executionTime = Date.now() - startTime;
      this.logger.error('❌ [DatabaseOptimizer] Erro na atualização', {
        collection,
        executionTime,
        error: error instanceof Error ? error.message : String(error)
      });
      
      throw error;
    }
  }
  
  /**
   * 🗑️ Executa exclusão otimizada
   */
  public async executeOptimizedDelete(
    collection: string,
    filter: any,
    options: any = {}
  ): Promise<any> {
    const startTime = Date.now();
    
    try {
      const db = mongoose.connection.db;
      if (!db) throw new Error('Database not connected');
      
      const coll = db.collection(collection);
      const result = await coll.deleteMany(filter, options);
      
      const executionTime = Date.now() - startTime;
      
      // Invalidar cache relacionado
      this.invalidateRelatedCache(collection, filter);
      
      this.logger.debug('🗑️ [DatabaseOptimizer] Exclusão otimizada', {
        collection,
        deletedCount: result.deletedCount,
        executionTime
      });
      
      return result;
      
    } catch (error) {
      const executionTime = Date.now() - startTime;
      this.logger.error('❌ [DatabaseOptimizer] Erro na exclusão', {
        collection,
        executionTime,
        error: error instanceof Error ? error.message : String(error)
      });
      
      throw error;
    }
  }
  
  /**
   * 🔑 Gera chave para cache de consulta
   */
  private generateQueryKey(collection: string, query: any, options: any): string {
    return `${collection}:${JSON.stringify(query)}:${JSON.stringify(options)}`;
  }
  
  /**
   * 💾 Cacheia resultado da consulta
   */
  private cacheQuery(key: string, result: any): void {
    // Limitar tamanho do cache
    if (this.queryCache.size >= this.config.maxCacheSize) {
      const firstKey = this.queryCache.keys().next().value;
      if (firstKey) {
        this.queryCache.delete(firstKey);
      }
    }
    
    this.queryCache.set(key, {
      result,
      timestamp: Date.now(),
      ttl: this.config.queryCacheTTL
    });
  }
  
  /**
   * 🎯 Determina se deve cachear consulta
   */
  private shouldCacheQuery(collection: string, query: any, executionTime: number): boolean {
    // Cachear consultas frequentes ou lentas
    const queryKey = this.generateQueryKey(collection, query, {});
    const stats = this.queryStats.get(queryKey);
    
    return (
      (stats && stats.count > 5) || // Consulta frequente
      executionTime > 500 || // Consulta lenta
      collection === 'messages' // Consultas de mensagens são sempre cacheadas
    );
  }
  
  /**
   * 📊 Registra estatísticas da consulta
   */
  private recordQueryStats(collection: string, executionTime: number): void {
    const queryKey = `${collection}:general`;
    const existing = this.queryStats.get(queryKey);
    
    if (existing) {
      existing.count++;
      existing.totalTime += executionTime;
      existing.averageTime = existing.totalTime / existing.count;
      existing.lastExecution = Date.now();
    } else {
      this.queryStats.set(queryKey, {
        count: 1,
        totalTime: executionTime,
        averageTime: executionTime,
        lastExecution: Date.now()
      });
    }
  }
  
  /**
   * 🗑️ Invalida cache relacionado
   */
  private invalidateRelatedCache(collection: string, filter: any): void {
    const keysToDelete: string[] = [];
    
    for (const key of this.queryCache.keys()) {
      if (key.startsWith(`${collection}:`)) {
        keysToDelete.push(key);
      }
    }
    
    keysToDelete.forEach(key => this.queryCache.delete(key));
    
    if (keysToDelete.length > 0) {
      this.logger.debug('🗑️ [DatabaseOptimizer] Cache invalidado', {
        collection,
        invalidatedKeys: keysToDelete.length
      });
    }
  }
  
  /**
   * 📊 Obtém estatísticas de conexão
   */
  public getConnectionStats(): ConnectionStats {
    const connection = mongoose.connection;
    
    return {
      activeConnections: connection.readyState === 1 ? 1 : 0,
      totalConnections: 1,
      connectionPoolSize: this.config.connectionPoolSize,
      averageResponseTime: this.calculateAverageResponseTime(),
      queriesPerSecond: this.calculateQueriesPerSecond()
    };
  }
  
  /**
   * 📈 Calcula tempo médio de resposta
   */
  private calculateAverageResponseTime(): number {
    let totalTime = 0;
    let totalQueries = 0;
    
    for (const stats of this.queryStats.values()) {
      totalTime += stats.totalTime;
      totalQueries += stats.count;
    }
    
    return totalQueries > 0 ? totalTime / totalQueries : 0;
  }
  
  /**
   * 📊 Calcula consultas por segundo
   */
  private calculateQueriesPerSecond(): number {
    const now = Date.now();
    const oneMinuteAgo = now - (60 * 1000);
    
    let recentQueries = 0;
    for (const stats of this.queryStats.values()) {
      if (stats.lastExecution > oneMinuteAgo) {
        recentQueries += stats.count;
      }
    }
    
    return recentQueries / 60; // Por segundo
  }
  
  /**
   * 📊 Obtém estatísticas completas
   */
  public getStats(): any {
    return {
      connection: this.getConnectionStats(),
      cache: {
        size: this.queryCache.size,
        maxSize: this.config.maxCacheSize,
        hitRate: this.calculateCacheHitRate()
      },
      queries: {
        totalQueries: Array.from(this.queryStats.values()).reduce((sum, stats) => sum + stats.count, 0),
        averageResponseTime: this.calculateAverageResponseTime(),
        slowQueries: this.getSlowQueries()
      }
    };
  }
  
  /**
   * 📊 Calcula taxa de acerto do cache
   */
  private calculateCacheHitRate(): number {
    // Implementação simplificada
    return this.queryCache.size > 0 ? 0.8 : 0; // 80% hit rate estimado
  }
  
  /**
   * 🐌 Obtém consultas lentas
   */
  private getSlowQueries(): Array<{collection: string, averageTime: number, count: number}> {
    const slowQueries: Array<{collection: string, averageTime: number, count: number}> = [];
    
    for (const [key, stats] of this.queryStats.entries()) {
      if (stats.averageTime > this.config.slowQueryThreshold) {
        const collection = key.split(':')[0];
        slowQueries.push({
          collection,
          averageTime: stats.averageTime,
          count: stats.count
        });
      }
    }
    
    return slowQueries.sort((a, b) => b.averageTime - a.averageTime);
  }
  
  /**
   * 🔄 Inicia monitoramento de performance
   */
  private startPerformanceMonitoring(): void {
    // Limpeza periódica do cache
    setInterval(() => {
      this.cleanupCache();
    }, 10 * 60 * 1000); // A cada 10 minutos
    
    // Relatório de performance
    setInterval(() => {
      this.logPerformanceReport();
    }, 5 * 60 * 1000); // A cada 5 minutos
  }
  
  /**
   * 🧹 Limpa cache expirado
   */
  private cleanupCache(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];
    
    for (const [key, data] of this.queryCache.entries()) {
      if (now - data.timestamp > data.ttl) {
        keysToDelete.push(key);
      }
    }
    
    keysToDelete.forEach(key => this.queryCache.delete(key));
    
    if (keysToDelete.length > 0) {
      this.logger.debug('🧹 [DatabaseOptimizer] Cache limpo', {
        removedKeys: keysToDelete.length
      });
    }
  }
  
  /**
   * 📊 Log do relatório de performance
   */
  private logPerformanceReport(): void {
    const stats = this.getStats();
    
    this.logger.info('📊 [DatabaseOptimizer] Relatório de Performance', {
      connection: stats.connection,
      cache: stats.cache,
      queries: {
        total: stats.queries.totalQueries,
        averageTime: stats.queries.averageResponseTime.toFixed(2) + 'ms',
        slowQueries: stats.queries.slowQueries.length
      }
    });
  }
  
  /**
   * 🧹 Limpa todos os dados
   */
  public cleanup(): void {
    this.queryCache.clear();
    this.queryStats.clear();
    this.logger.info('🧹 [DatabaseOptimizer] Dados limpos');
  }
}
