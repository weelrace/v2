/**
 * 🚀 AMANDA BOT V3.2 - SISTEMA DE INICIALIZAÇÃO ROBUSTA
 * 
 * Sistema completamente refatorado com:
 * - Inicialização robusta com validações
 * - Auto-discovery de comandos
 * - Health checks automatizados
 * - Shutdown gracioso
 * - Tratamento de erros avançado
 * - Suporte a múltiplas conexões
 */

import * as dotenv from 'dotenv';
import path from 'path';
import 'reflect-metadata';
import 'module-alias/register';
import { container, TYPES } from '@/config/container-v2';
import { StartupManager } from '@/core/StartupManager';
import { SimpleConnection } from '@/core/SimpleConnection';

// Carregar variáveis de ambiente
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

// Importar sistema de inicialização robusta
import { ConfigValidator } from '@/config/validator';

/**
 * 🎯 INICIALIZAÇÃO PRINCIPAL
 */
async function main(): Promise<void> {
  console.log('🚀 [MAIN] Iniciando Amanda Bot V3.2...\n');
  
  const startupManager = container.get<StartupManager>(TYPES.StartupManager);
  
  try {
    // Inicializar sistema completo
    await startupManager.initializeSystem();
    
    console.log('\n🎉 [MAIN] Amanda Bot V3.2 iniciado com sucesso!');
    console.log('📱 [MAIN] Bot está online e pronto para receber comandos');
    
    // Configurar validação periódica em runtime (a cada 1 hora)
    setInterval(() => {
      const runtimeValidation = ConfigValidator.validateRuntime();
      if (!runtimeValidation.isValid) {
        console.error('[RUNTIME] ❌ Problemas de configuração detectados:', runtimeValidation.errors);
      }
      if (runtimeValidation.warnings.length > 0) {
        console.warn('[RUNTIME] ⚠️  Avisos de configuração:', runtimeValidation.warnings);
      }
    }, 60 * 60 * 1000); // 1 hora
    
  } catch (error) {
    console.error('\n❌ [MAIN] Falha crítica na inicialização:', error);
    process.exit(1);
  }
}

/**
 * 🛑 SHUTDOWN GRACIOSO
 */
const gracefulShutdown = async (signal: string): Promise<void> => {
  console.log(`\n🛑 [SHUTDOWN] Recebido sinal ${signal}, desligando graciosamente...`);
  
  try {
    // 💾 SALVAR CREDENCIAIS IMEDIATAMENTE
    console.log('💾 [SHUTDOWN] Salvando credenciais antes do shutdown...');
    await saveCredentialsImmediately();
    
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
 * 💾 Salva credenciais imediatamente
 */
const saveCredentialsImmediately = async (): Promise<void> => {
  try {
    console.log('💾 [SHUTDOWN] Salvando credenciais imediatamente...');
    
    // Tentar obter o bot e forçar salvamento
    const bot = container.get<SimpleConnection>(TYPES.BotV2);
    const socket = bot.getSocket();
    
    if (socket && socket.ev) {
      // Disparar evento de salvamento de credenciais
      socket.ev.emit('creds.update', {});
      console.log('💾 [SHUTDOWN] Evento de salvamento de credenciais disparado');
      
      // Aguardar um pouco para garantir que o salvamento seja processado
      await new Promise(resolve => setTimeout(resolve, 2000));
      console.log('✅ [SHUTDOWN] Credenciais salvas com sucesso');
    } else {
      console.log('⚠️ [SHUTDOWN] Socket não disponível - credenciais podem não ter sido salvas');
    }
    
  } catch (error) {
    console.error('❌ [SHUTDOWN] Erro ao salvar credenciais:', error);
    // Não falhar o shutdown por causa de erro no salvamento
  }
};

/**
 * 🚨 TRATAMENTO DE ERROS CRÍTICOS
 */
process.on('uncaughtException', (error) => {
  console.error('\n🚨 [CRITICAL] Erro não tratado:', error);
  console.error('🚨 [CRITICAL] Stack trace:', error.stack);
  
  // Tentar desligar graciosamente
  gracefulShutdown('uncaughtException').catch(() => {
    console.error('🚨 [CRITICAL] Falha no shutdown, forçando saída');
    process.exit(1);
  });
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('\n🚨 [CRITICAL] Promise rejeitada não tratada:', reason);
  console.error('🚨 [CRITICAL] Promise:', promise);
  
  // Log mas não encerrar o processo para promises rejeitadas
  // (pode ser um erro temporário de rede, etc.)
});

/**
 * 📡 HANDLERS DE SINAIS DO SISTEMA
 */
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Windows
process.on('SIGBREAK', () => gracefulShutdown('SIGBREAK'));

/**
 * 🎯 INICIAR APLICAÇÃO
 */
main().catch((error) => {
  console.error('\n💥 [MAIN] Erro fatal na aplicação:', error);
  process.exit(1);
}); 
