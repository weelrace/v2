/**
 * ErrorLogger - Sistema de logging centralizado
 * Fornece métodos para diferentes níveis de log
 */
export class ErrorLogger {
  /**
   * Log de erro
   * @param message Mensagem de erro
   * @param error Objeto de erro opcional
   */
  static error(message: string, error?: any): void {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] [ERROR] ${message}`);
    if (error) {
      console.error(`[${timestamp}] [ERROR] Details:`, error);
    }
  }

  /**
   * Log de informação
   * @param message Mensagem informativa
   */
  static info(message: string): void {
    const timestamp = new Date().toISOString();
    console.info(`[${timestamp}] [INFO] ${message}`);
  }

  /**
   * Log de aviso
   * @param message Mensagem de aviso
   */
  static warn(message: string): void {
    const timestamp = new Date().toISOString();
    console.warn(`[${timestamp}] [WARN] ${message}`);
  }

  /**
   * Log de debug
   * @param message Mensagem de debug
   */
  static debug(message: string): void {
    const timestamp = new Date().toISOString();
    // Debug logging removed for production
  }

  /**
   * Log de sucesso
   * @param message Mensagem de sucesso
   */
  static success(message: string): void {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] [SUCCESS] ${message}`);
  }
}
