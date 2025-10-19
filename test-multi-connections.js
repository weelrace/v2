/**
 * 🧪 TESTE DO MULTI CONNECTION MANAGER
 * 
 * Script para testar o sistema de múltiplas conexões
 */

import * as dotenv from 'dotenv';
import path from 'path';
import 'reflect-metadata';
import 'module-alias/register';
import { MultiConnectionManager } from '@/services/MultiConnectionManager';

// Carregar variáveis de ambiente
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

/**
 * 🎯 TESTE PRINCIPAL
 */
async function testMultiConnections(): Promise<void> {
  console.log('🧪 [TEST] Iniciando teste do Multi Connection Manager...\n');
  
  const manager = new MultiConnectionManager();
  
  try {
    // Listar conexões disponíveis
    console.log('📋 [TEST] Conexões disponíveis:');
    const connections = manager.listConnections();
    connections.forEach(conn => {
      console.log(`   - ${conn.id}: ${conn.name} (${conn.authPath})`);
    });
    
    console.log('\n🚀 [TEST] Iniciando todas as conexões...');
    await manager.startAllConnections();
    
    // Aguardar um pouco para as conexões se estabelecerem
    console.log('\n⏳ [TEST] Aguardando conexões se estabelecerem...');
    await new Promise(resolve => setTimeout(resolve, 10000));
    
    // Mostrar estatísticas
    console.log('\n📊 [TEST] Estatísticas das conexões:');
    const stats = manager.getConnectionsStats();
    console.log(`   Total: ${stats.total}`);
    console.log(`   Ativas: ${stats.active}`);
    console.log(`   Conectadas: ${stats.connected}`);
    
    console.log('\n📋 [TEST] Status detalhado:');
    stats.connections.forEach(conn => {
      console.log(`   ${conn.name}: ${conn.isConnected ? '✅ Conectado' : '❌ Desconectado'}`);
    });
    
    // Manter o processo rodando para testar
    console.log('\n🔄 [TEST] Mantendo conexões ativas...');
    console.log('💡 [TEST] Pressione Ctrl+C para parar');
    
    // Monitorar conexões a cada 30 segundos
    setInterval(() => {
      const currentStats = manager.getConnectionsStats();
      console.log(`\n📊 [MONITOR] ${new Date().toLocaleTimeString()} - Conectadas: ${currentStats.connected}/${currentStats.total}`);
    }, 30000);
    
  } catch (error) {
    console.error('❌ [TEST] Erro durante o teste:', error);
  }
}

/**
 * 🛑 SHUTDOWN GRACIOSO
 */
const gracefulShutdown = async (signal: string): Promise<void> => {
  console.log(`\n🛑 [SHUTDOWN] Recebido sinal ${signal}, parando conexões...`);
  
  try {
    const manager = new MultiConnectionManager();
    await manager.stopAllConnections();
    
    console.log('✅ [SHUTDOWN] Teste finalizado com sucesso');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ [SHUTDOWN] Erro durante o desligamento:', error);
    process.exit(1);
  }
};

/**
 * 🚨 TRATAMENTO DE ERROS
 */
process.on('uncaughtException', (error) => {
  console.error('\n🚨 [CRITICAL] Erro não tratado:', error);
  gracefulShutdown('uncaughtException').catch(() => {
    console.error('🚨 [CRITICAL] Falha no shutdown, forçando saída');
    process.exit(1);
  });
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('\n🚨 [CRITICAL] Promise rejeitada não tratada:', reason);
});

/**
 * 📡 HANDLERS DE SINAIS
 */
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGBREAK', () => gracefulShutdown('SIGBREAK'));

/**
 * 🎯 INICIAR TESTE
 */
testMultiConnections().catch((error) => {
  console.error('\n💥 [TEST] Erro fatal no teste:', error);
  process.exit(1);
});
