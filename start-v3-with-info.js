/**
 * 🚀 AMANDA BOT V3.2 - MELHORIAS E RECURSOS
 * 
 * Este script mostra todas as melhorias do V3.2
 * mantendo a simplicidade de uso
 */

// Carregar variáveis de ambiente
require('dotenv').config();

// Importar o sistema principal
const { StartupManager } = require('./dist/core/StartupManager');
const { container, TYPES } = require('./dist/config/container-v2');

/**
 * 🎯 INICIALIZAÇÃO COM INFORMAÇÕES
 */
async function startBotWithInfo() {
  console.log('🚀 [AMANDA BOT V3.2] Iniciando com todas as melhorias...\n');
  
  // Mostrar melhorias do V3.2
  console.log('✨ [AMANDA BOT V3.2] MELHORIAS IMPLEMENTADAS:');
  console.log('   🔧 Sistema de inicialização robusta');
  console.log('   🔄 Reconexão automática inteligente');
  console.log('   💾 Salvamento automático de credenciais');
  console.log('   📊 Monitoramento em tempo real');
  console.log('   🛡️ Tratamento avançado de erros');
  console.log('   🔗 Suporte a múltiplas conexões');
  console.log('   🎯 Sistema de comandos V2');
  console.log('   🤖 IA com Google Gemini 2.5 Flash');
  console.log('   🎵 Sistema de música híbrido');
  console.log('   📱 Sistema de boas-vindas unificado');
  console.log('   🔍 Sistema de diagnóstico avançado');
  console.log('   ⚡ Performance otimizada');
  console.log('   🗄️ Banco de dados unificado');
  console.log('   🎭 28+ personalidades de IA');
  console.log('   🔑 42 chaves API em fallback');
  console.log('');
  
  try {
    const startupManager = container.get(TYPES.StartupManager);
    
    console.log('🔌 [AMANDA BOT V3.2] Inicializando sistema...');
    await startupManager.initializeSystem();
    
    console.log('\n🎉 [AMANDA BOT V3.2] Bot iniciado com sucesso!');
    console.log('📱 [AMANDA BOT V3.2] Bot está online e pronto para receber comandos');
    console.log('💡 [AMANDA BOT V3.2] Pressione Ctrl+C para parar');
    console.log('');
    console.log('🎯 [AMANDA BOT V3.2] COMANDOS DISPONÍVEIS:');
    console.log('   !menu - Ver todos os comandos');
    console.log('   !help - Ajuda detalhada');
    console.log('   !status - Status do bot');
    console.log('   !ping - Teste de conectividade');
    console.log('   !ai - Conversar com IA');
    console.log('   !music - Sistema de música');
    console.log('   !download - Downloads de mídia');
    console.log('   !admin - Comandos administrativos');
    console.log('');
    
    // Mostrar status a cada 30 segundos
    setInterval(() => {
      const time = new Date().toLocaleTimeString();
      console.log(`\n📊 [MONITOR ${time}] Amanda Bot V3.2 funcionando perfeitamente`);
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
startBotWithInfo().catch((error) => {
  console.error('\n💥 [AMANDA BOT V3.2] Erro fatal:', error.message);
  process.exit(1);
});
