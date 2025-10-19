/**
 * 🚀 AMANDA BOT V3.2 - INÍCIO SIMPLES
 * 
 * Script mais simples para iniciar o bot
 * Usa o sistema de inicialização padrão
 */

import * as dotenv from 'dotenv';
import path from 'path';
import 'reflect-metadata';
import 'module-alias/register';

// Carregar variáveis de ambiente
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

// Importar o sistema de inicialização principal
import { StartupManager } from '@/core/StartupManager';
import { container, TYPES } from '@/config/container-v2';

/**
 * 🎯 INICIALIZAÇÃO SIMPLES
 */
async function startBot(): Promise<void> {
  console.log('🚀 [AMANDA BOT V3.2] Iniciando bot...\n');
  
  try {
    const startupManager = container.get<StartupManager>(TYPES.StartupManager);
    
    // Inicializar sistema completo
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
 * 🎯 INICIAR BOT
 */
startBot().catch((error) => {
  console.error('\n💥 [AMANDA BOT] Erro fatal:', error);
  process.exit(1);
});
