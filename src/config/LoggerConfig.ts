import Logger from '@/utils/Logger';

/**
 * Configuração de Logger para o sistema Amanda
 * 
 * Este arquivo centraliza as configurações de logging e fornece
 * métodos estáticos para facilitar o uso do sistema de logs.
 */
export class LoggerConfig {
  /**
   * Log de debug - informações detalhadas para desenvolvimento
   */
  static debug(message: string, ...args: any[]): void {
    Logger.debug(message, ...args);
  }

  /**
   * Log de informação - eventos importantes do sistema
   */
  static info(message: string, ...args: any[]): void {
    Logger.info(message, ...args);
  }

  /**
   * Log de comando - execução de comandos específicos
   */
  static command(message: string, ...args: any[]): void {
    Logger.info(`[COMMAND] ${message}`, ...args);
  }

  /**
   * Log de erro - erros e exceções
   */
  static error(message: string, ...args: any[]): void {
    Logger.error(message, ...args);
  }

  /**
   * Log de aviso - situações que requerem atenção
   */
  static warn(message: string, ...args: any[]): void {
    Logger.warn(message, ...args);
  }

  /**
   * Log de sistema - eventos do sistema
   */
  static system(message: string, ...args: any[]): void {
    Logger.logSystem(message, ...args);
  }

  /**
   * Log de performance - métricas de desempenho
   */
  static performance(operation: string, executionTime: number, metadata?: Record<string, any>): void {
    Logger.logPerformance(operation, executionTime, metadata);
  }
}

export default LoggerConfig;
