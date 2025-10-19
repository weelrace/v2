/**
 * 🚀 AMANDA BOT V3.2 - SELETOR DE CONEXÃO
 * 
 * Script para escolher qual conexão usar
 * Lista todas as opções disponíveis
 */

import * as dotenv from 'dotenv';
import path from 'path';
import 'reflect-metadata';
import 'module-alias/register';
import * as fs from 'fs';

// Carregar variáveis de ambiente
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

/**
 * 🔍 Buscar conexões disponíveis
 */
function findAvailableConnections(): string[] {
  const connections: string[] = [];
  
  // Caminho para a pasta chaves
  const chavesPath = path.join(process.cwd(), '..', 'chaves');
  
  if (fs.existsSync(chavesPath)) {
    const authFolders = fs.readdirSync(chavesPath)
      .filter(folder => folder.startsWith('auth_bot'))
      .sort((a, b) => {
        const numA = parseInt(a.replace('auth_bot', ''));
        const numB = parseInt(b.replace('auth_bot', ''));
        return numA - numB;
      });
    
    connections.push(...authFolders);
  }
  
  // Adicionar conexão padrão
  connections.push('auth_info_baileys');
  
  return connections;
}

/**
 * 🎯 INICIALIZAÇÃO COM SELEÇÃO
 */
async function startBotWithSelection(): Promise<void> {
  console.log('🚀 [AMANDA BOT V3.2] Seletor de Conexão\n');
  
  try {
    // Buscar conexões disponíveis
    const connections = findAvailableConnections();
    
    if (connections.length === 0) {
      console.log('⚠️ [AMANDA BOT] Nenhuma conexão encontrada!');
      console.log('💡 [AMANDA BOT] Certifique-se de que existe pelo menos auth_info_baileys');
      return;
    }
    
    console.log('📋 [AMANDA BOT] Conexões disponíveis:');
    connections.forEach((conn, index) => {
      const isDefault = conn === 'auth_info_baileys';
      const botNumber = conn.replace('auth_bot', '');
      const displayName = isDefault ? 'Bot Padrão' : `Bot ${botNumber}`;
      console.log(`   ${index + 1}. ${displayName} (${conn})`);
    });
    
    console.log('\n💡 [AMANDA BOT] Para usar uma conexão específica:');
    console.log('   node start-bot-simple.js');
    console.log('   (Usará a conexão padrão: auth_info_baileys)');
    
    console.log('\n🔧 [AMANDA BOT] Para múltiplas conexões:');
    console.log('   node test-multi-bot.js');
    console.log('   (Usará todas as conexões encontradas)');
    
    console.log('\n📱 [AMANDA BOT] Iniciando com conexão padrão...');
    
    // Importar e iniciar o sistema padrão
    const { StartupManager } = await import('@/core/StartupManager');
    const { container, TYPES } = await import('@/config/container-v2');
    
    const startupManager = container.get<StartupManager>(TYPES.StartupManager);
    await startupManager.initializeSystem();
    
    console.log('\n🎉 [AMANDA BOT] Bot iniciado com sucesso!');
    console.log('📱 [AMANDA BOT] Bot está online e pronto para receber comandos');
    console.log('💡 [AMANDA BOT] Pressione Ctrl+C para parar');
    
  } catch (error) {
    console.error('\n❌ [AMANDA BOT] Falha na inicialização:', error);
    process.exit(1);
  }
}

/**
 * 🛑 SHUTDOWN GRACIOSO
 */
const gracefulShutdown = async (signal: string): Promise<void> => {
  console.log(`\n🛑 [SHUTDOWN] Recebido sinal ${signal}, desligando graciosamente...`);
  
  try {
    const { StartupManager } = await import('@/core/StartupManager');
    const { container, TYPES } = await import('@/config/container-v2');
    
    const startupManager = container.get<StartupManager>(TYPES.StartupManager);
    await startupManager.shutdownSystem();
    
    console.log('✅ [SHUTDOWN] Sistema desligado com sucesso');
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
 * 🎯 INICIAR BOT COM SELEÇÃO
 */
startBotWithSelection().catch((error) => {
  console.error('\n💥 [AMANDA BOT] Erro fatal:', error);
  process.exit(1);
});
