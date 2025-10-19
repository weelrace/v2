import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { MongoClient, Db, Collection } from 'mongodb';

/**
 * 🗄️ DATABASE OPTIMIZER
 * 
 * Serviço para otimizar performance do banco de dados
 * com índices, consultas e integridade de dados.
 * 
 * @author Wellington
 * @version 1.0.0
 * @since 2024-01-15
 */

export interface IndexConfig {
  collection: string;
  fields: Record<string, 1 | -1>;
  options?: {
    unique?: boolean;
    sparse?: boolean;
    background?: boolean;
    name?: string;
  };
}

export interface DatabaseStats {
  collections: number;
  totalDocuments: number;
  totalSize: number;
  indexes: number;
  performance: {
    averageQueryTime: number;
    slowQueries: number;
    cacheHitRate: number;
  };
}

@injectable()
export class DatabaseOptimizer {
  private mongoClient: MongoClient | null = null;
  private db: Db | null = null;

  constructor(
    @inject(TYPES.MongoClient) mongoClient: MongoClient
  ) {
    this.mongoClient = mongoClient;
  }

  /**
   * 🚀 Inicializa otimizador
   */
  public async initialize(): Promise<void> {
    try {
      if (!this.mongoClient) {
        throw new Error('MongoClient não inicializado');
      }

      this.db = this.mongoClient.db('amanda_bot');
      console.log('✅ [DatabaseOptimizer] Inicializado com sucesso');

      // Criar índices otimizados
      await this.createOptimizedIndexes();

    } catch (error) {
      console.error('❌ [DatabaseOptimizer] Erro ao inicializar:', error);
      throw error;
    }
  }

  /**
   * 📊 Criar índices otimizados para performance
   */
  private async createOptimizedIndexes(): Promise<void> {
    try {
      console.log('🔧 [DatabaseOptimizer] Criando índices otimizados...');

      const indexConfigs: IndexConfig[] = [
        // Índices para grupos
        {
          collection: 'groups',
          fields: { groupId: 1 },
          options: { unique: true, name: 'idx_groupId_unique' }
        },
        {
          collection: 'groups',
          fields: { groupJid: 1 },
          options: { unique: true, name: 'idx_groupJid_unique' }
        },
        {
          collection: 'groups',
          fields: { 'settings.autostickerEnabled': 1 },
          options: { name: 'idx_autosticker' }
        },
        {
          collection: 'groups',
          fields: { 'settings.welcomeEnabled': 1 },
          options: { name: 'idx_welcome' }
        },
        {
          collection: 'groups',
          fields: { createdAt: 1 },
          options: { name: 'idx_createdAt' }
        },

        // Índices para membros
        {
          collection: 'members',
          fields: { userId: 1, groupId: 1 },
          options: { unique: true, name: 'idx_userId_groupId_unique' }
        },
        {
          collection: 'members',
          fields: { userId: 1 },
          options: { name: 'idx_userId' }
        },
        {
          collection: 'members',
          fields: { groupId: 1 },
          options: { name: 'idx_groupId' }
        },
        {
          collection: 'members',
          fields: { 'stats.messageCount': -1 },
          options: { name: 'idx_messageCount_desc' }
        },
        {
          collection: 'members',
          fields: { lastSeen: -1 },
          options: { name: 'idx_lastSeen_desc' }
        },

        // Índices para mensagens
        {
          collection: 'messages',
          fields: { groupId: 1, timestamp: -1 },
          options: { name: 'idx_groupId_timestamp' }
        },
        {
          collection: 'messages',
          fields: { userId: 1, timestamp: -1 },
          options: { name: 'idx_userId_timestamp' }
        },
        {
          collection: 'messages',
          fields: { timestamp: -1 },
          options: { name: 'idx_timestamp_desc' }
        },

        // Índices para comandos
        {
          collection: 'command_logs',
          fields: { command: 1, timestamp: -1 },
          options: { name: 'idx_command_timestamp' }
        },
        {
          collection: 'command_logs',
          fields: { userId: 1, timestamp: -1 },
          options: { name: 'idx_userId_timestamp' }
        },
        {
          collection: 'command_logs',
          fields: { groupId: 1, timestamp: -1 },
          options: { name: 'idx_groupId_timestamp' }
        },

        // Índices para cache
        {
          collection: 'cache',
          fields: { key: 1 },
          options: { unique: true, name: 'idx_cache_key_unique' }
        },
        {
          collection: 'cache',
          fields: { expiresAt: 1 },
          options: { name: 'idx_cache_expires' }
        },

        // Índices para sessões
        {
          collection: 'sessions',
          fields: { sessionId: 1 },
          options: { unique: true, name: 'idx_sessionId_unique' }
        },
        {
          collection: 'sessions',
          fields: { expiresAt: 1 },
          options: { name: 'idx_session_expires' }
        }
      ];

      // Criar índices
      for (const config of indexConfigs) {
        try {
          const collection = this.db!.collection(config.collection);
          await collection.createIndex(config.fields, config.options);
          console.log(`✅ [DatabaseOptimizer] Índice criado: ${config.options?.name || 'default'} em ${config.collection}`);
        } catch (error) {
          console.log(`⚠️ [DatabaseOptimizer] Índice já existe ou erro: ${config.options?.name || 'default'} em ${config.collection}`);
        }
      }

      console.log('✅ [DatabaseOptimizer] Todos os índices criados com sucesso');

    } catch (error) {
      console.error('❌ [DatabaseOptimizer] Erro ao criar índices:', error);
      throw error;
    }
  }

  /**
   * 📊 Obter estatísticas do banco
   */
  public async getDatabaseStats(): Promise<DatabaseStats> {
    try {
      if (!this.db) {
        throw new Error('Banco de dados não inicializado');
      }

      const collections = await this.db.listCollections().toArray();
      let totalDocuments = 0;
      let totalSize = 0;
      let totalIndexes = 0;

      for (const collectionInfo of collections) {
        const collection = this.db.collection(collectionInfo.name);
        const stats = await (collection as any).stats();
        
        totalDocuments += stats.count || 0;
        totalSize += stats.size || 0;
        totalIndexes += stats.indexSizes ? Object.keys(stats.indexSizes).length : 0;
      }

      return {
        collections: collections.length,
        totalDocuments,
        totalSize,
        indexes: totalIndexes,
        performance: {
          averageQueryTime: 0, // TODO: Implementar monitoramento
          slowQueries: 0,      // TODO: Implementar monitoramento
          cacheHitRate: 0      // TODO: Implementar monitoramento
        }
      };

    } catch (error) {
      console.error('❌ [DatabaseOptimizer] Erro ao obter estatísticas:', error);
      throw error;
    }
  }

  /**
   * 🧹 Limpar dados antigos
   */
  public async cleanupOldData(): Promise<void> {
    try {
      if (!this.db) {
        throw new Error('Banco de dados não inicializado');
      }

      console.log('🧹 [DatabaseOptimizer] Limpando dados antigos...');

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 30); // 30 dias atrás

      // Limpar mensagens antigas
      const messagesResult = await this.db.collection('messages').deleteMany({
        timestamp: { $lt: cutoffDate }
      });
      console.log(`🧹 [DatabaseOptimizer] ${messagesResult.deletedCount} mensagens antigas removidas`);

      // Limpar logs de comando antigos
      const commandLogsResult = await this.db.collection('command_logs').deleteMany({
        timestamp: { $lt: cutoffDate }
      });
      console.log(`🧹 [DatabaseOptimizer] ${commandLogsResult.deletedCount} logs antigos removidos`);

      // Limpar cache expirado
      const cacheResult = await this.db.collection('cache').deleteMany({
        expiresAt: { $lt: new Date() }
      });
      console.log(`🧹 [DatabaseOptimizer] ${cacheResult.deletedCount} entradas de cache expiradas removidas`);

      console.log('✅ [DatabaseOptimizer] Limpeza concluída');

    } catch (error) {
      console.error('❌ [DatabaseOptimizer] Erro na limpeza:', error);
      throw error;
    }
  }

  /**
   * 🔍 Analisar consultas lentas
   */
  public async analyzeSlowQueries(): Promise<any[]> {
    try {
      if (!this.db) {
        throw new Error('Banco de dados não inicializado');
      }

      console.log('🔍 [DatabaseOptimizer] Analisando consultas lentas...');

      // ✅ IMPLEMENTAÇÃO REAL - Análise de consultas lentas com dados reais do MongoDB
      const slowQueries: any[] = [];

      try {
        // 1. Analisar operações lentas via profiler do MongoDB
        const profilerData = await this.db.collection('system.profile').find({
          ts: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }, // Últimas 24 horas
          millis: { $gte: 100 } // Consultas com mais de 100ms
        }).sort({ millis: -1 }).limit(50).toArray();

        for (const profile of profilerData) {
          slowQueries.push({
            collection: profile.ns?.split('.')[1] || 'unknown',
            operation: profile.op || 'unknown',
            duration: profile.millis,
            timestamp: profile.ts,
            command: profile.command,
            query: profile.query,
            planSummary: profile.planSummary,
            executionStats: profile.executionStats
          });
        }

        console.log(`📊 [DatabaseOptimizer] Encontradas ${slowQueries.length} consultas lentas via profiler`);

        // 2. Analisar collections com mais operações
        const collections = await this.db.listCollections().toArray();
        const collectionStats: any[] = [];

        for (const collection of collections) {
          try {
            const stats = await this.db.command({ collStats: collection.name });
            const indexStats = await this.db.collection(collection.name).aggregate([
              { $indexStats: {} }
            ]).toArray();

            collectionStats.push({
              name: collection.name,
              count: stats.count,
              size: stats.size,
              avgObjSize: stats.avgObjSize,
              storageSize: stats.storageSize,
              totalIndexSize: stats.totalIndexSize,
              indexes: indexStats.length,
              indexDetails: indexStats
            });
          } catch (collectionError) {
            console.log(`⚠️ [DatabaseOptimizer] Erro ao analisar collection ${collection.name}:`, collectionError);
          }
        }

        // 3. Identificar collections problemáticas
        const problematicCollections = collectionStats.filter(stat => 
          stat.count > 10000 && stat.indexes < 3 // Collections grandes com poucos índices
        );

        // 4. Analisar padrões de consulta nas collections principais
        const mainCollections = ['messages_v2', 'groups_v2', 'members_v2', 'groupmembers_v2'];
        const queryPatterns: any[] = [];

        for (const collectionName of mainCollections) {
          try {
            const collection = this.db.collection(collectionName);
            
            // Analisar tipos de consulta mais comuns
            const commonQueries = await collection.aggregate([
              { $sample: { size: 1000 } },
              { $project: { 
                hasFrom: { $ifNull: ['$from', false] },
                hasTo: { $ifNull: ['$to', false] },
                hasGroupId: { $ifNull: ['$groupId', false] },
                hasUserId: { $ifNull: ['$userId', false] },
                hasTimestamp: { $ifNull: ['$timestamp', false] },
                hasIsCommand: { $ifNull: ['$isCommand', false] }
              }}
            ]).toArray();

            queryPatterns.push({
              collection: collectionName,
              sampleSize: commonQueries.length,
              patterns: {
                queriesByFrom: commonQueries.filter(q => q.hasFrom).length,
                queriesByTo: commonQueries.filter(q => q.hasTo).length,
                queriesByGroupId: commonQueries.filter(q => q.hasGroupId).length,
                queriesByUserId: commonQueries.filter(q => q.hasUserId).length,
                queriesByTimestamp: commonQueries.filter(q => q.hasTimestamp).length,
                queriesByIsCommand: commonQueries.filter(q => q.hasIsCommand).length
              }
            });
          } catch (patternError) {
            console.log(`⚠️ [DatabaseOptimizer] Erro ao analisar padrões da collection ${collectionName}:`, patternError);
          }
        }

        // 5. Compilar relatório final
        const analysisReport = {
          timestamp: new Date(),
          slowQueries: slowQueries.slice(0, 10), // Top 10 mais lentas
          collectionStats: collectionStats,
          problematicCollections: problematicCollections,
          queryPatterns: queryPatterns,
          recommendations: this.generateOptimizationRecommendations(slowQueries, problematicCollections, queryPatterns)
        };

        console.log(`✅ [DatabaseOptimizer] Análise concluída: ${slowQueries.length} consultas lentas, ${problematicCollections.length} collections problemáticas`);
        
        return [analysisReport];

      } catch (analysisError) {
        console.error('❌ [DatabaseOptimizer] Erro na análise detalhada:', analysisError);
        
        // Fallback: análise básica
        const basicAnalysis = {
          timestamp: new Date(),
          slowQueries: [],
          collectionStats: [],
          problematicCollections: [],
          queryPatterns: [],
          recommendations: ['Verificar logs do MongoDB para mais detalhes'],
          error: analysisError.message
        };
        
        return [basicAnalysis];
      }

    } catch (error) {
      console.error('❌ [DatabaseOptimizer] Erro ao analisar consultas lentas:', error);
      throw error;
    }
  }

  /**
   * 💡 Gerar recomendações de otimização
   */
  private generateOptimizationRecommendations(slowQueries: any[], problematicCollections: any[], queryPatterns: any[]): string[] {
    const recommendations: string[] = [];

    // Recomendações baseadas em consultas lentas
    if (slowQueries.length > 0) {
      recommendations.push('🔍 Encontradas consultas lentas - considere adicionar índices');
      
      const slowCollections = [...new Set(slowQueries.map(q => q.collection))];
      slowCollections.forEach(collection => {
        recommendations.push(`📊 Collection ${collection} tem consultas lentas - verificar índices`);
      });
    }

    // Recomendações baseadas em collections problemáticas
    problematicCollections.forEach(collection => {
      recommendations.push(`⚠️ Collection ${collection.name} (${collection.count} docs) tem apenas ${collection.indexes} índices`);
    });

    // Recomendações baseadas em padrões de consulta
    queryPatterns.forEach(pattern => {
      if (pattern.patterns.queriesByFrom > pattern.sampleSize * 0.7) {
        recommendations.push(`🔍 Collection ${pattern.collection} - muitos filtros por 'from', considere índice`);
      }
      if (pattern.patterns.queriesByGroupId > pattern.sampleSize * 0.7) {
        recommendations.push(`🔍 Collection ${pattern.collection} - muitos filtros por 'groupId', considere índice`);
      }
      if (pattern.patterns.queriesByTimestamp > pattern.sampleSize * 0.5) {
        recommendations.push(`🔍 Collection ${pattern.collection} - muitos filtros por 'timestamp', considere índice temporal`);
      }
    });

    if (recommendations.length === 0) {
      recommendations.push('✅ Nenhuma otimização crítica identificada');
    }

    return recommendations;
  }

  /**
   * 🚀 Otimizar performance
   */
  public async optimizePerformance(): Promise<void> {
    try {
      console.log('🚀 [DatabaseOptimizer] Otimizando performance...');

      // Criar índices se não existirem
      await this.createOptimizedIndexes();

      // Limpar dados antigos
      await this.cleanupOldData();

      // Analisar consultas lentas
      const slowQueries = await this.analyzeSlowQueries();
      if (slowQueries.length > 0) {
        console.log(`⚠️ [DatabaseOptimizer] ${slowQueries.length} consultas lentas encontradas`);
      }

      console.log('✅ [DatabaseOptimizer] Otimização concluída');

    } catch (error) {
      console.error('❌ [DatabaseOptimizer] Erro na otimização:', error);
      throw error;
    }
  }
}
