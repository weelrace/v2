/**
 * 🚀 AMANDA BOT V3.2 - INÍCIO DIRETO
 * 
 * Script mais direto possível para iniciar o bot
 * Sem complicações, apenas funciona!
 */

// Carregar variáveis de ambiente
require('dotenv').config();

// Importar o sistema principal
const { StartupManager } = require('./dist/core/StartupManager');
const { container, TYPES } = require('./dist/config/container-v2');

/**
 * 🎯 INICIALIZAÇÃO DIRETA
 */
async function startBot() {
  console.log('🚀 [AMANDA BOT V3.2] Iniciando...\n');
  
  try {
    const startupManager = container.get(TYPES.StartupManager);
    
    // Inicializar sistema
    await startupManager.initializeSystem();
    
    console.log('\n🎉 [AMANDA BOT] Bot iniciado!');
    console.log('📱 [AMANDA BOT] Aguardando QR code...');
    console.log('💡 [AMANDA BOT] Ctrl+C para parar');
    
  } catch (error) {
    console.error('\n❌ [AMANDA BOT] Erro:', error.message);
    process.exit(1);
  }
}

/**
 * 🛑 SHUTDOWN
 */
async function shutdown(signal) {
  console.log(`\n🛑 [SHUTDOWN] ${signal} - Parando...`);
  
  try {
    const startupManager = container.get(TYPES.StartupManager);
    await startupManager.shutdownSystem();
    console.log('✅ [SHUTDOWN] Parado com sucesso');
    process.exit(0);
  } catch (error) {
    console.error('❌ [SHUTDOWN] Erro:', error.message);
    process.exit(1);
  }
}

// Handlers de sinais
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGBREAK', () => shutdown('SIGBREAK'));

// Tratamento de erros
process.on('uncaughtException', (error) => {
  console.error('\n🚨 [CRITICAL] Erro:', error.message);
  shutdown('uncaughtException').catch(() => process.exit(1));
});

process.on('unhandledRejection', (reason) => {
  console.error('\n🚨 [CRITICAL] Promise rejeitada:', reason);
});

// Iniciar
startBot().catch((error) => {
  console.error('\n💥 [AMANDA BOT] Erro fatal:', error.message);
  process.exit(1);
});
