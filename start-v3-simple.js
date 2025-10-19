/**
 * 🚀 AMANDA BOT V3.2 - INÍCIO SIMPLES E DIRETO
 * 
 * Mantém as coisas boas do sistema anterior
 * Mas com todas as melhorias do V3.2
 */

// Carregar variáveis de ambiente
require('dotenv').config();

// Importar o sistema principal
const { StartupManager } = require('./dist/core/StartupManager');
const { container, TYPES } = require('./dist/config/container-v2');

/**
 * 🎯 INICIALIZAÇÃO SIMPLES
 */
async function startBot() {
  console.log('🚀 [AMANDA BOT V3.2] Iniciando...\n');
  
  try {
    const startupManager = container.get(TYPES.StartupManager);
    
    // Inicializar sistema completo
    await startupManager.initializeSystem();
    
    console.log('\n🎉 [AMANDA BOT V3.2] Bot iniciado com sucesso!');
    console.log('📱 [AMANDA BOT V3.2] Bot está online e pronto para receber comandos');
    console.log('💡 [AMANDA BOT V3.2] Pressione Ctrl+C para parar');
    
    // Mostrar status a cada 30 segundos
    setInterval(() => {
      const time = new Date().toLocaleTimeString();
      console.log(`\n📊 [MONITOR ${time}] Amanda Bot V3.2 funcionando normalmente`);
    }, 30000);
    
  } catch (error) {
    console.error('\n❌ [AMANDA BOT V3.2] Erro na inicialização:', error.message);
    process.exit(1);
  }
}

/**
 * 🛑 SHUTDOWN GRACIOSO
 */
async function shutdown(signal) {
  console.log(`\n🛑 [SHUTDOWN] Recebido sinal ${signal}, desligando graciosamente...`);
  
  try {
    const startupManager = container.get(TYPES.StartupManager);
    await startupManager.shutdownSystem();
    
    console.log('✅ [SHUTDOWN] Amanda Bot V3.2 desligado com sucesso');
    process.exit(0);
  } catch (error) {
    console.error('❌ [SHUTDOWN] Erro durante o desligamento:', error.message);
    process.exit(1);
  }
}

// Handlers de sinais
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGBREAK', () => shutdown('SIGBREAK'));

// Tratamento de erros
process.on('uncaughtException', (error) => {
  console.error('\n🚨 [CRITICAL] Erro não tratado:', error.message);
  shutdown('uncaughtException').catch(() => process.exit(1));
});

process.on('unhandledRejection', (reason) => {
  console.error('\n🚨 [CRITICAL] Promise rejeitada não tratada:', reason);
});

// Iniciar
startBot().catch((error) => {
  console.error('\n💥 [AMANDA BOT V3.2] Erro fatal:', error.message);
  process.exit(1);
});
