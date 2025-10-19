/**
 * 🚀 AMANDA BOT V3.2 - MULTI CONNECTION TEST
 * 
 * Script para testar o sistema de múltiplas conexões
 * buscando credenciais automaticamente da pasta chaves
 */

import * as dotenv from 'dotenv';
import path from 'path';
import 'reflect-metadata';
import 'module-alias/register';
import { container, TYPES } from '@/config/container-v2';
import { MultiConnectionManager } from '@/services/MultiConnectionManager';

// Carregar variáveis de ambiente
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

/**
 * 🎯 TESTE PRINCIPAL
 */
async function testMultiConnections(): Promise<void> {
  console.log('🚀 [AMANDA BOT V3.2] Iniciando teste de múltiplas conexões...\n');
  
  try {
    // Obter MultiConnectionManager do container
    const manager = container.get<MultiConnectionManager>(TYPES.MultiConnectionManager);
    
    // Listar conexões disponíveis
    console.log('📋 [AMANDA BOT] Conexões disponíveis:');
    const connections = manager.listConnections();
    connections.forEach(conn => {
      console.log(`   - ${conn.id}: ${conn.name}`);
      console.log(`     📁 Pasta: ${conn.authPath}`);
      console.log(`     🔌 Status: ${conn.isActive ? 'Ativa' : 'Inativa'}`);
      console.log(`     📱 Conectada: ${conn.isConnected ? 'Sim' : 'Não'}`);
      console.log('');
    });
    
    if (connections.length === 0) {
      console.log('⚠️ [AMANDA BOT] Nenhuma conexão encontrada!');
      console.log('💡 [AMANDA BOT] Certifique-se de que a pasta chaves existe com as pastas auth_bot1, auth_bot2, etc.');
      return;
    }
    
    console.log(`🚀 [AMANDA BOT] Iniciando ${connections.length} conexões...`);
    await manager.startAllConnections();
    
    // Aguardar conexões se estabelecerem
    console.log('\n⏳ [AMANDA BOT] Aguardando conexões se estabelecerem...');
    await new Promise(resolve => setTimeout(resolve, 15000));
    
    // Mostrar estatísticas
    console.log('\n📊 [AMANDA BOT] Estatísticas das conexões:');
    const stats = manager.getConnectionsStats();
    console.log(`   📈 Total: ${stats.total}`);
    console.log(`   🔌 Ativas: ${stats.active}`);
    console.log(`   ✅ Conectadas: ${stats.connected}`);
    
    console.log('\n📋 [AMANDA BOT] Status detalhado:');
    stats.connections.forEach(conn => {
      const status = conn.isConnected ? '✅ Conectado' : '❌ Desconectado';
      const lastConn = conn.lastConnected ? ` (${conn.lastConnected.toLocaleTimeString()})` : '';
      console.log(`   ${conn.name}: ${status}${lastConn}`);
    });
    
    // Manter o processo rodando
    console.log('\n🔄 [AMANDA BOT] Mantendo conexões ativas...');
    console.log('💡 [AMANDA BOT] Pressione Ctrl+C para parar');
    console.log('📱 [AMANDA BOT] Escaneie os QR codes que aparecerem para conectar os bots');
    
    // Monitorar conexões a cada 30 segundos
    setInterval(() => {
      const currentStats = manager.getConnectionsStats();
      const time = new Date().toLocaleTimeString();
      console.log(`\n📊 [MONITOR ${time}] Conectadas: ${currentStats.connected}/${currentStats.total}`);
      
      // Mostrar QR codes pendentes
      const pendingConnections = currentStats.connections.filter(conn => !conn.isConnected);
      if (pendingConnections.length > 0) {
        console.log(`⚠️ [MONITOR] ${pendingConnections.length} conexões aguardando QR code:`);
        pendingConnections.forEach(conn => {
          console.log(`   - ${conn.name}`);
        });
      }
    }, 30000);
    
  } catch (error) {
    console.error('❌ [AMANDA BOT] Erro durante o teste:', error);
  }
}

/**
 * 🛑 SHUTDOWN GRACIOSO
 */
const gracefulShutdown = async (signal: string): Promise<void> => {
  console.log(`\n🛑 [SHUTDOWN] Recebido sinal ${signal}, parando conexões...`);
  
  try {
    const manager = container.get<MultiConnectionManager>(TYPES.MultiConnectionManager);
    await manager.stopAllConnections();
    
    console.log('✅ [SHUTDOWN] Amanda Bot V3.2 finalizado com sucesso');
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
  console.error('\n💥 [AMANDA BOT] Erro fatal no teste:', error);
  process.exit(1);
});
