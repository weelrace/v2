import { injectable } from 'inversify';
import mongoose from 'mongoose';

/**
 * ⚡ QUERY OPTIMIZATION SERVICE V2
 * 
 * Serviço para otimizar queries e índices para performance máxima
 * no sistema de rastreamento de membros.
 */

export interface QueryPerformanceMetrics {
  query: string;
  executionTime: number;
  documentsScanned: number;
  documentsReturned: number;
  indexUsed: boolean;
  optimizationScore: number;
}

export interface IndexRecommendation {
  collection: string;
  fields: string[];
  type: 'single' | 'compound' | 'text' | 'sparse';
  priority: 'high' | 'medium' | 'low';
  reason: string;
}

@injectable()
export class QueryOptimizationServiceV2 {
  private performanceMetrics: QueryPerformanceMetrics[] = [];
  private isOptimizing = false;
  
  /**
   * 🔄 Inicia otimização de queries
   */
  async startOptimization(): Promise<void> {
    if (this.isOptimizing) {
      console.log('⚠️ [QueryOptimizationServiceV2] Otimização já em andamento');
      return;
    }
    
    try {
      console.log('🔄 [QueryOptimizationServiceV2] Iniciando otimização de queries...');
      
      this.isOptimizing = true;
      
      // Analisar queries existentes
      await this.analyzeExistingQueries();
      
      // Otimizar índices
      await this.optimizeIndexes();
      
      // Criar índices recomendados
      await this.createRecommendedIndexes();
      
      // Testar performance
      await this.testQueryPerformance();
      
      this.isOptimizing = false;
      console.log('✅ [QueryOptimizationServiceV2] Otimização concluída');
      
    } catch (error) {
      this.isOptimizing = false;
      console.error('❌ [QueryOptimizationServiceV2] Erro na otimização:', error);
      throw error;
    }
  }
  
  /**
   * 🔍 Analisa queries existentes
   */
  private async analyzeExistingQueries(): Promise<void> {
    try {
      console.log('🔍 [QueryOptimizationServiceV2] Analisando queries existentes...');
      
      // Queries mais comuns para otimizar
      const commonQueries = [
        {
          name: 'findActiveMembers',
          query: { isActive: true },
          collection: 'groupmembers_v2'
        },
        {
          name: 'findGroupHistory',
          query: { groupId: '120363123456789012@g.us' },
          collection: 'groupmemberhistory_v2'
        },
        {
          name: 'findUserHistory',
          query: { userId: '5511999999999@s.whatsapp.net' },
          collection: 'groupmemberhistory_v2'
        },
        {
          name: 'findReentries',
          query: { 'context.isReentry': true },
          collection: 'groupmemberhistory_v2'
        },
        {
          name: 'findRecentActivity',
          query: { timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
          collection: 'groupmemberhistory_v2'
        }
      ];
      
      for (const queryInfo of commonQueries) {
        await this.analyzeQuery(queryInfo);
      }
      
    } catch (error) {
      console.error('❌ [QueryOptimizationServiceV2] Erro ao analisar queries:', error);
    }
  }
  
  /**
   * 🔍 Analisa uma query específica
   */
  private async analyzeQuery(queryInfo: any): Promise<void> {
    try {
      const startTime = Date.now();
      
      // Executar query com explain
      if (!mongoose.connection.db) {
        throw new Error('Database not connected');
      }
      const result = await mongoose.connection.db
        .collection(queryInfo.collection)
        .find(queryInfo.query)
        .explain('executionStats');
      
      const endTime = Date.now();
      const executionTime = endTime - startTime;
      
      // Extrair métricas
      const metrics: QueryPerformanceMetrics = {
        query: queryInfo.name,
        executionTime,
        documentsScanned: result.executionStats?.totalDocsExamined || 0,
        documentsReturned: result.executionStats?.totalDocsReturned || 0,
        indexUsed: result.executionStats?.totalDocsExamined === result.executionStats?.totalDocsReturned,
        optimizationScore: this.calculateOptimizationScore(result.executionStats)
      };
      
      this.performanceMetrics.push(metrics);
      
      console.log(`📊 Query ${queryInfo.name}: ${executionTime}ms, ${metrics.documentsScanned} docs examinados, ${metrics.documentsReturned} docs retornados`);
      
      // Recomendar otimizações se necessário
      if (metrics.optimizationScore < 70) {
        this.recommendOptimizations(queryInfo, metrics);
      }
      
    } catch (error) {
      console.error(`❌ [QueryOptimizationServiceV2] Erro ao analisar query ${queryInfo.name}:`, error);
    }
  }
  
  /**
   * 📊 Calcula score de otimização
   */
  private calculateOptimizationScore(executionStats: any): number {
    if (!executionStats) return 0;
    
    const { totalDocsExamined, totalDocsReturned, executionTimeMillis } = executionStats;
    
    let score = 100;
    
    // Penalizar se examinar muitos documentos
    if (totalDocsExamined > totalDocsReturned * 10) {
      score -= 30;
    }
    
    // Penalizar se tempo de execução for alto
    if (executionTimeMillis > 1000) {
      score -= 20;
    }
    
    // Penalizar se não usar índice
    if (totalDocsExamined === totalDocsReturned) {
      score -= 10;
    }
    
    return Math.max(0, score);
  }
  
  /**
   * 💡 Recomenda otimizações
   */
  private recommendOptimizations(queryInfo: any, metrics: QueryPerformanceMetrics): void {
    console.log(`💡 [QueryOptimizationServiceV2] Recomendações para ${queryInfo.name}:`);
    
    if (!metrics.indexUsed) {
      console.log(`  • Criar índice para campos: ${Object.keys(queryInfo.query).join(', ')}`);
    }
    
    if (metrics.executionTime > 1000) {
      console.log(`  • Query lenta (${metrics.executionTime}ms) - considerar otimização`);
    }
    
    if (metrics.documentsScanned > metrics.documentsReturned * 5) {
      console.log(`  • Muitos documentos examinados (${metrics.documentsScanned}) - otimizar filtros`);
    }
  }
  
  /**
   * 🔧 Otimiza índices existentes
   */
  private async optimizeIndexes(): Promise<void> {
    try {
      console.log('🔧 [QueryOptimizationServiceV2] Otimizando índices existentes...');
      
      // Verificar índices existentes
      const collections = ['groupmembers_v2', 'groupmemberhistory_v2'];
      
      for (const collectionName of collections) {
        await this.optimizeCollectionIndexes(collectionName);
      }
      
    } catch (error) {
      console.error('❌ [QueryOptimizationServiceV2] Erro ao otimizar índices:', error);
    }
  }
  
  /**
   * 🔧 Otimiza índices de uma coleção
   */
  private async optimizeCollectionIndexes(collectionName: string): Promise<void> {
    try {
      if (!mongoose.connection.db) {
        throw new Error('Database not connected');
      }
      const indexes = await mongoose.connection.db.collection(collectionName).indexes();
      
      console.log(`📊 Índices existentes em ${collectionName}: ${indexes.length}`);
      
      // Verificar se índices estão sendo usados
      for (const index of indexes) {
        if (index.name === '_id_') continue; // Pular índice padrão
        
        if (!mongoose.connection.db) {
          throw new Error('Database not connected');
        }
        const usage = await mongoose.connection.db.collection(collectionName).aggregate([
          { $indexStats: {} }
        ]).toArray();
        
        const indexUsage = usage.find(u => u.name === index.name);
        
        if (indexUsage && indexUsage.accesses?.ops === 0) {
          console.log(`⚠️ Índice não utilizado: ${index.name} em ${collectionName}`);
        }
      }
      
    } catch (error) {
      console.error(`❌ [QueryOptimizationServiceV2] Erro ao otimizar índices de ${collectionName}:`, error);
    }
  }
  
  /**
   * 📊 Cria índices recomendados
   */
  private async createRecommendedIndexes(): Promise<void> {
    try {
      console.log('📊 [QueryOptimizationServiceV2] Criando índices recomendados...');
      
      const recommendations = this.getIndexRecommendations();
      
      for (const recommendation of recommendations) {
        if (recommendation.priority === 'high') {
          await this.createIndex(recommendation);
        }
      }
      
    } catch (error) {
      console.error('❌ [QueryOptimizationServiceV2] Erro ao criar índices recomendados:', error);
    }
  }
  
  /**
   * 📊 Obtém recomendações de índices
   */
  private getIndexRecommendations(): IndexRecommendation[] {
    return [
      {
        collection: 'groupmembers_v2',
        fields: ['groupId', 'isActive'],
        type: 'compound',
        priority: 'high',
        reason: 'Query frequente para membros ativos por grupo'
      },
      {
        collection: 'groupmembers_v2',
        fields: ['userId', 'isActive'],
        type: 'compound',
        priority: 'high',
        reason: 'Query frequente para membros ativos por usuário'
      },
      {
        collection: 'groupmemberhistory_v2',
        fields: ['groupId', 'timestamp'],
        type: 'compound',
        priority: 'high',
        reason: 'Query frequente para histórico por grupo'
      },
      {
        collection: 'groupmemberhistory_v2',
        fields: ['userId', 'timestamp'],
        type: 'compound',
        priority: 'high',
        reason: 'Query frequente para histórico por usuário'
      },
      {
        collection: 'groupmemberhistory_v2',
        fields: ['action', 'timestamp'],
        type: 'compound',
        priority: 'medium',
        reason: 'Query para estatísticas por ação'
      },
      {
        collection: 'groupmemberhistory_v2',
        fields: ['context.isReentry'],
        type: 'single',
        priority: 'medium',
        reason: 'Query para detectar reentradas'
      }
    ];
  }
  
  /**
   * 📊 Cria um índice
   */
  private async createIndex(recommendation: IndexRecommendation): Promise<void> {
    try {
      const indexSpec: any = {};
      
      if (recommendation.type === 'compound') {
        recommendation.fields.forEach(field => {
          indexSpec[field] = 1;
        });
      } else {
        indexSpec[recommendation.fields[0]] = 1;
      }
      
      if (!mongoose.connection.db) {
        throw new Error('Database not connected');
      }
      await mongoose.connection.db
        .collection(recommendation.collection)
        .createIndex(indexSpec);
      
      console.log(`✅ Índice criado: ${recommendation.fields.join(', ')} em ${recommendation.collection}`);
      
    } catch (error) {
      console.error(`❌ [QueryOptimizationServiceV2] Erro ao criar índice:`, error);
    }
  }
  
  /**
   * ⚡ Testa performance de queries
   */
  private async testQueryPerformance(): Promise<void> {
    try {
      console.log('⚡ [QueryOptimizationServiceV2] Testando performance de queries...');
      
      const testQueries = [
        {
          name: 'findActiveMembers',
          query: { isActive: true },
          collection: 'groupmembers_v2'
        },
        {
          name: 'findGroupHistory',
          query: { groupId: '120363123456789012@g.us' },
          collection: 'groupmemberhistory_v2'
        }
      ];
      
      for (const testQuery of testQueries) {
        const startTime = Date.now();
        
        if (!mongoose.connection.db) {
          throw new Error('Database not connected');
        }
        await mongoose.connection.db
          .collection(testQuery.collection)
          .find(testQuery.query)
          .limit(100)
          .toArray();
        
        const endTime = Date.now();
        const duration = endTime - startTime;
        
        console.log(`⚡ ${testQuery.name}: ${duration}ms`);
        
        if (duration > 1000) {
          console.log(`⚠️ Query lenta: ${testQuery.name} (${duration}ms)`);
        }
      }
      
    } catch (error) {
      console.error('❌ [QueryOptimizationServiceV2] Erro no teste de performance:', error);
    }
  }
  
  /**
   * 📊 Obtém métricas de performance
   */
  getPerformanceMetrics(): QueryPerformanceMetrics[] {
    return [...this.performanceMetrics];
  }
  
  /**
   * 📊 Obtém relatório de otimização
   */
  generateOptimizationReport(): {
    totalQueries: number;
    averageExecutionTime: number;
    slowQueries: number;
    recommendations: string[];
  } {
    const totalQueries = this.performanceMetrics.length;
    const averageExecutionTime = this.performanceMetrics.reduce((sum, m) => sum + m.executionTime, 0) / totalQueries;
    const slowQueries = this.performanceMetrics.filter(m => m.executionTime > 1000).length;
    
    const recommendations: string[] = [];
    
    if (averageExecutionTime > 500) {
      recommendations.push('Tempo médio de execução alto - considerar otimização geral');
    }
    
    if (slowQueries > totalQueries * 0.2) {
      recommendations.push('Muitas queries lentas - revisar índices');
    }
    
    const lowScoreQueries = this.performanceMetrics.filter(m => m.optimizationScore < 70);
    if (lowScoreQueries.length > 0) {
      recommendations.push(`${lowScoreQueries.length} queries com score baixo - otimizar`);
    }
    
    return {
      totalQueries,
      averageExecutionTime,
      slowQueries,
      recommendations
    };
  }
}
