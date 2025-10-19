/**
 * 🗄️ MONGODB INITIALIZER
 * 
 * Sistema crítico para inicialização e verificação do MongoDB.
 * Resolve o problema de dados não sendo persistidos.
 * 
 * @author Wellington
 * @version 1.0.0
 * @since 2024-01-15
 */

import mongoose from 'mongoose';

export class MongoDBInitializer {
  private static isInitialized = false;
  private static connectionTested = false;

  /**
   * 🚀 Inicializa MongoDB com verificação completa
   */
  public static async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('✅ [MongoDBInitializer] MongoDB já inicializado');
      return;
    }

    try {
      console.log('🗄️ [MongoDBInitializer] Inicializando MongoDB...');
      
      const { initializeMongooseConnection } = await import('@/config/mongoose.config');
      const mongoUri = process.env.MONGODB_URI;
      
      if (!mongoUri) {
        throw new Error('MONGODB_URI não configurado');
      }
      
      await initializeMongooseConnection(mongoUri);
      
      // ✅ VERIFICAÇÃO CRÍTICA: Testar conexão MongoDB
      if (mongoose.connection.readyState !== 1) {
        throw new Error('Falha na conexão MongoDB - readyState: ' + mongoose.connection.readyState);
      }
      
      // ✅ TESTE DE PERSISTÊNCIA: Verificar se consegue salvar dados
      await this.testPersistence();
      
      this.isInitialized = true;
      this.connectionTested = true;
      
      console.log('✅ [MongoDBInitializer] MongoDB inicializado e testado com sucesso!');
      
    } catch (error) {
      console.error('❌ [MongoDBInitializer] Erro ao inicializar MongoDB:', error);
      throw error;
    }
  }

  /**
   * 🧪 Testa persistência de dados
   */
  private static async testPersistence(): Promise<void> {
    try {
      console.log('🧪 [MongoDBInitializer] Testando persistência de dados...');
      
      const testCollection = mongoose.connection.db.collection('connection_test');
      
      // Inserir documento de teste
      const testDoc = {
        test: true,
        timestamp: new Date(),
        message: 'Teste de conexão MongoDB - Amanda Bot V3.2',
        version: '3.2.0',
        environment: process.env.NODE_ENV || 'development'
      };
      
      const insertResult = await testCollection.insertOne(testDoc);
      
      if (!insertResult.insertedId) {
        throw new Error('Falha ao inserir documento de teste');
      }
      
      // Verificar se consegue ler o documento
      const foundDoc = await testCollection.findOne({ _id: insertResult.insertedId });
      
      if (!foundDoc) {
        throw new Error('Falha ao ler documento de teste');
      }
      
      // Limpar documento de teste
      await testCollection.deleteOne({ _id: insertResult.insertedId });
      
      console.log('✅ [MongoDBInitializer] Teste de persistência bem-sucedido!');
      
    } catch (error) {
      console.error('❌ [MongoDBInitializer] Erro no teste de persistência:', error);
      throw error;
    }
  }

  /**
   * 🔍 Verifica se MongoDB está funcionando
   */
  public static isConnected(): boolean {
    return mongoose.connection.readyState === 1;
  }

  /**
   * 📊 Obtém status da conexão
   */
  public static getConnectionStatus(): {
    isConnected: boolean;
    readyState: number;
    host: string;
    name: string;
    isInitialized: boolean;
    connectionTested: boolean;
  } {
    return {
      isConnected: this.isConnected(),
      readyState: mongoose.connection.readyState,
      host: mongoose.connection.host || 'unknown',
      name: mongoose.connection.name || 'unknown',
      isInitialized: this.isInitialized,
      connectionTested: this.connectionTested
    };
  }

  /**
   * 🧪 Testa operações de banco de dados
   */
  public static async testDatabaseOperations(): Promise<{
    insert: boolean;
    find: boolean;
    update: boolean;
    delete: boolean;
  }> {
    if (!this.isConnected()) {
      throw new Error('MongoDB não está conectado');
    }

    const testCollection = mongoose.connection.db.collection('test_operations');
    const testId = new mongoose.Types.ObjectId();
    
    try {
      // Teste de inserção
      const insertResult = await testCollection.insertOne({
        _id: testId,
        test: 'insert',
        timestamp: new Date()
      });
      
      // Teste de busca
      const findResult = await testCollection.findOne({ _id: testId });
      
      // Teste de atualização
      const updateResult = await testCollection.updateOne(
        { _id: testId },
        { $set: { test: 'update', updatedAt: new Date() } }
      );
      
      // Teste de exclusão
      const deleteResult = await testCollection.deleteOne({ _id: testId });
      
      return {
        insert: insertResult.acknowledged,
        find: !!findResult,
        update: updateResult.acknowledged,
        delete: deleteResult.acknowledged
      };
      
    } catch (error) {
      console.error('❌ [MongoDBInitializer] Erro no teste de operações:', error);
      throw error;
    }
  }

  /**
   * 🔄 Reinicializa conexão MongoDB
   */
  public static async reinitialize(): Promise<void> {
    try {
      console.log('🔄 [MongoDBInitializer] Reinicializando MongoDB...');
      
      if (mongoose.connection.readyState === 1) {
        await mongoose.connection.close();
      }
      
      this.isInitialized = false;
      this.connectionTested = false;
      
      await this.initialize();
      
    } catch (error) {
      console.error('❌ [MongoDBInitializer] Erro ao reinicializar MongoDB:', error);
      throw error;
    }
  }
}
