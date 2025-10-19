import { config } from '@/config';

/**
 * Utilitário para configuração e controle de debug
 */
export class DebugConfig {
  /**
   * Configura o nível de debug para um módulo específico
   */
  static setModuleDebugLevel(module: string, level: string): void {
    if (process.env[`DEBUG_${module.toUpperCase()}`]) {
      process.env[`DEBUG_${module.toUpperCase()}`] = level;
      // Debug logging removed for production
    } else {
      console.log(`[DebugConfig] Módulo ${module} não encontrado nas configurações`);
    }
  }

  /**
   * Lista todas as configurações de debug atuais
   */
  static listDebugConfig(): void {
    // Debug logging removed for production
    Object.entries(config.debug.modules).forEach(([module, level]) => {
      console.log(`[DebugConfig]   ${module}: ${level}`);
    });
    console.log('');
  }

  /**
   * Ativa debug completo para todos os módulos
   */
  static enableFullDebug(): void {
    console.log('[DebugConfig] 🔍 ATIVANDO DEBUG COMPLETO...');
    
    // Configurar variáveis de ambiente
    process.env.DEBUG_LEVEL = 'VERBOSE';
    process.env.DEBUG_MESSAGE_MANAGER = 'VERBOSE';
    process.env.DEBUG_AI_SERVICE = 'VERBOSE';
    process.env.DEBUG_BOT = 'VERBOSE';
    process.env.DEBUG_COMMANDS = 'VERBOSE';
    process.env.DEBUG_DATABASE = 'VERBOSE';
    process.env.DEBUG_ONBOARDING = 'VERBOSE';
    
    console.log('[DebugConfig] ✅ Debug completo ativado para todos os módulos');
  }

  /**
   * Desativa debug para produção
   */
  static enableProductionMode(): void {
    console.log('[DebugConfig] 🏭 ATIVANDO MODO PRODUÇÃO...');
    
    // Configurar variáveis de ambiente
    process.env.DEBUG_LEVEL = 'INFO';
    process.env.DEBUG_MESSAGE_MANAGER = 'ERROR';
    process.env.DEBUG_AI_SERVICE = 'ERROR';
    process.env.DEBUG_BOT = 'ERROR';
    process.env.DEBUG_COMMANDS = 'ERROR';
    process.env.DEBUG_DATABASE = 'ERROR';
    process.env.DEBUG_ONBOARDING = 'INFO';
    
    console.log('[DebugConfig] ✅ Modo produção ativado');
  }

  /**
   * Ativa debug apenas para comandos (útil para depurar problemas de comandos)
   */
  static enableCommandsDebug(): void {
    console.log('[DebugConfig] 🎯 ATIVANDO DEBUG DE COMANDOS...');
    
    process.env.DEBUG_COMMANDS = 'VERBOSE';
    
    console.log('[DebugConfig] ✅ Debug de comandos ativado');
    console.log('[DebugConfig] 💡 Use DEBUG_COMMANDS=ERROR para desativar');
  }

  /**
   * Verifica se o debug está ativo para um módulo
   */
  static isDebugEnabled(module: string, level: string = 'DEBUG'): boolean {
    const moduleConfig = config.debug.modules[module as keyof typeof config.debug.modules];
    if (!moduleConfig) return false;
    
    const DEBUG_LEVELS: Record<string, number> = {
      NONE: 0,
      ERROR: 1,
      WARN: 2,
      INFO: 3,
      DEBUG: 4,
      VERBOSE: 5
    };
    
    const requestedLevel = DEBUG_LEVELS[level] || DEBUG_LEVELS.DEBUG;
    const configuredLevel = DEBUG_LEVELS[moduleConfig] || DEBUG_LEVELS.ERROR;
    
    return requestedLevel <= configuredLevel;
  }
}

// Exportar funções de conveniência
export const setModuleDebugLevel = DebugConfig.setModuleDebugLevel;
export const listDebugConfig = DebugConfig.listDebugConfig;
export const enableFullDebug = DebugConfig.enableFullDebug;
export const enableProductionMode = DebugConfig.enableProductionMode;
export const enableCommandsDebug = DebugConfig.enableCommandsDebug;
export const isDebugEnabled = DebugConfig.isDebugEnabled; 
