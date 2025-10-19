/**
 * 🚀 AMANDA BOT V3.2 - CONEXÃO INDIVIDUAL
 * 
 * Script para rodar o bot com uma única conexão
 * Busca credenciais automaticamente da pasta chaves
 */

import * as dotenv from 'dotenv';
import path from 'path';
import 'reflect-metadata';
import 'module-alias/register';
import { container, TYPES } from '@/config/container-v2';
import { SimpleConnection } from '@/core/SimpleConnection';

// Carregar variáveis de ambiente
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

/**
 * 🎯 INICIALIZAÇÃO INDIVIDUAL
 */
async function startIndividualBot(): Promise<void> {
  console.log('🚀 [AMANDA BOT V3.2] Iniciando bot individual...\n');
  
  try {
    // Obter SimpleConnection do container
    const bot = container.get<SimpleConnection>(TYPES.BotV2);
    
    console.log('🔌 [AMANDA BOT] Iniciando conexão única...');
    await bot.start();
    
    console.log('✅ [AMANDA BOT] Bot individual iniciado com sucesso!');
    console.log('📱 [AMANDA BOT] Aguardando QR code para escaneamento...');
    console.log('💡 [AMANDA BOT] Pressione Ctrl+C para parar');
    
    // Manter o processo rodando
    setInterval(() => {
      const stats = bot.getStats();
      const time = new Date().toLocaleTimeString();
      console.log(`\n📊 [MONITOR ${time}] Status: ${stats.isConnected ? '✅ Conectado' : '❌ Desconectado'}`);
    }, 30000);
    
  } catch (error) {
    console.error('❌ [AMANDA BOT] Erro ao iniciar bot individual:', error);
  }
}

/**
 * 🛑 SHUTDOWN GRACIOSO
 */
const gracefulShutdown = async (signal: string): Promise<void> => {
  console.log(`\n🛑 [SHUTDOWN] Recebido sinal ${signal}, parando bot...`);
  
  try {
    const bot = container.get<SimpleConnection>(TYPES.BotV2);
    await bot.stop();
    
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
 * 🎯 INICIAR BOT INDIVIDUAL
 */
startIndividualBot().catch((error) => {
  console.error('\n💥 [AMANDA BOT] Erro fatal:', error);
  process.exit(1);
});
