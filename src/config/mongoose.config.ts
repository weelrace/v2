/**
 * 🗄️ CONFIGURAÇÃO DO MONGOOSE
 * 
 * Configurações otimizadas para resolver problemas de timeout
 * e melhorar a performance das operações de banco de dados
 */

import mongoose from 'mongoose';

/**
 * 🔧 Configurações otimizadas do Mongoose
 */
export const mongooseConfig = {
  // Configurações de conexão
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 30000, // 30 segundos (era 5s)
  socketTimeoutMS: 45000,
  connectTimeoutMS: 30000,
  bufferTimeoutMS: 60000, // 60 segundos (era 10s padrão)
  
  // Configurações de buffer
  bufferCommands: true,
  bufferMaxEntries: 0, // Desabilitar buffer limitado
  
  // Configurações de retry
  retryWrites: true,
  retryReads: true,
  
  // Configurações de heartbeat
  heartbeatFrequencyMS: 10000,
  
  // Configurações de compressão
  compressors: ['zlib'],
  
  // Configurações de SSL
  ssl: true,
  sslValidate: true,
  
  // Configurações de logging (apenas em desenvolvimento)
  loggerLevel: process.env.NODE_ENV === 'production' ? 'error' : 'warn'
};

/**
 * 🚀 Inicializa conexão otimizada com MongoDB
 */
export async function initializeMongooseConnection(uri: string): Promise<void> {
  try {
    console.log('🗄️ [MongooseConfig] Inicializando conexão otimizada...');
    
    // Configurar Mongoose globalmente
    mongoose.set('bufferTimeoutMS', mongooseConfig.bufferTimeoutMS);
    mongoose.set('bufferCommands', mongooseConfig.bufferCommands);
    
    // Conectar com configurações otimizadas
    await mongoose.connect(uri, {
      maxPoolSize: mongooseConfig.maxPoolSize,
      serverSelectionTimeoutMS: mongooseConfig.serverSelectionTimeoutMS,
      socketTimeoutMS: mongooseConfig.socketTimeoutMS,
      connectTimeoutMS: mongooseConfig.connectTimeoutMS,
      bufferCommands: mongooseConfig.bufferCommands,
      retryWrites: mongooseConfig.retryWrites,
      retryReads: mongooseConfig.retryReads,
      heartbeatFrequencyMS: mongooseConfig.heartbeatFrequencyMS,
      compressors: ['zlib']
    });
    
    // Configurar eventos de conexão
    mongoose.connection.on('connected', () => {
      console.log('✅ [MongooseConfig] Conectado ao MongoDB com sucesso!');
    });
    
    mongoose.connection.on('error', (error) => {
      console.error('❌ [MongooseConfig] Erro na conexão MongoDB:', error);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.warn('⚠️ [MongooseConfig] Desconectado do MongoDB');
    });
    
    // Configurar graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('🛑 [MongooseConfig] Conexão MongoDB fechada devido ao encerramento da aplicação');
      process.exit(0);
    });
    
    console.log('✅ [MongooseConfig] Configuração do Mongoose inicializada com sucesso!');
    
  } catch (error) {
    console.error('❌ [MongooseConfig] Erro ao inicializar Mongoose:', error);
    throw error;
  }
}

/**
 * 🔍 Verifica status da conexão
 */
export function getMongooseStatus(): {
  readyState: number;
  host: string;
  port: number;
  name: string;
} {
  return {
    readyState: mongoose.connection.readyState,
    host: mongoose.connection.host,
    port: mongoose.connection.port,
    name: mongoose.connection.name
  };
}

/**
 * 📊 Obtém estatísticas da conexão
 */
export async function getMongooseStats(): Promise<any> {
  try {
    const stats = await mongoose.connection.db?.stats();
    return stats;
  } catch (error) {
    console.error('❌ [MongooseConfig] Erro ao obter estatísticas:', error);
    return null;
  }
}
