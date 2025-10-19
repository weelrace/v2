import fs from 'fs/promises';
import path from 'path';

/**
 * Sistema de logs robusto para debug e monitoramento
 */
export class RobustLogger {
  private static instance: RobustLogger;
  private logLevel: string;
  private logDir: string;
  private maxLogSize: number;
  private maxLogFiles: number;

  constructor() {
    this.logLevel = process.env.LOG_LEVEL || 'info';
    this.logDir = process.env.LOG_DIR || 'logs';
    this.maxLogSize = parseInt(process.env.MAX_LOG_SIZE || '10485760', 10); // 10MB
    this.maxLogFiles = parseInt(process.env.MAX_LOG_FILES || '5', 10);
    
    this.ensureLogDirectory();
  }

  static getInstance(): RobustLogger {
    if (!RobustLogger.instance) {
      RobustLogger.instance = new RobustLogger();
    }
    return RobustLogger.instance;
  }

  private async ensureLogDirectory(): Promise<void> {
    try {
      await fs.mkdir(this.logDir, { recursive: true });
    } catch (error) {
      console.error('[RobustLogger] Erro ao criar diretório de logs:', error);
    }
  }

  private shouldLog(level: string): boolean {
    const levels = ['debug', 'info', 'warn', 'error'];
    const currentLevelIndex = levels.indexOf(this.logLevel);
    const messageLevelIndex = levels.indexOf(level);
    
    return messageLevelIndex >= currentLevelIndex;
  }

  private async writeToFile(level: string, message: string, data?: any): Promise<void> {
    try {
      const timestamp = new Date().toISOString();
      const logEntry = {
        timestamp,
        level,
        message,
        data: data || null,
        pid: process.pid,
        hostname: require('os').hostname()
      };

      const logLine = JSON.stringify(logEntry) + '\n';
      const logFile = path.join(this.logDir, `${level}.log`);
      
      await fs.appendFile(logFile, logLine);
      
      // Verificar tamanho do arquivo e rotacionar se necessário
      await this.rotateLogFile(logFile);
      
    } catch (error) {
      console.error('[RobustLogger] Erro ao escrever no arquivo de log:', error);
    }
  }

  private async rotateLogFile(logFile: string): Promise<void> {
    try {
      const stats = await fs.stat(logFile);
      
      if (stats.size > this.maxLogSize) {
        // Rotacionar arquivo
        for (let i = this.maxLogFiles - 1; i > 0; i--) {
          const oldFile = `${logFile}.${i}`;
          const newFile = `${logFile}.${i + 1}`;
          
          try {
            await fs.rename(oldFile, newFile);
          } catch (error) {
            // Arquivo não existe, continuar
          }
        }
        
        // Mover arquivo atual para .1
        await fs.rename(logFile, `${logFile}.1`);
        
        console.log(`[RobustLogger] Arquivo de log rotacionado: ${logFile}`);
      }
    } catch (error) {
      console.error('[RobustLogger] Erro ao rotacionar arquivo de log:', error);
    }
  }

  debug(message: string, data?: any): void {
    if (this.shouldLog('debug')) {
      console.log(`[DEBUG] ${message}`, data ? JSON.stringify(data, null, 2) : '');
      this.writeToFile('debug', message, data);
    }
  }

  info(message: string, data?: any): void {
    if (this.shouldLog('info')) {
      console.log(`[INFO] ${message}`, data ? JSON.stringify(data, null, 2) : '');
      this.writeToFile('info', message, data);
    }
  }

  warn(message: string, data?: any): void {
    if (this.shouldLog('warn')) {
      console.warn(`[WARN] ${message}`, data ? JSON.stringify(data, null, 2) : '');
      this.writeToFile('warn', message, data);
    }
  }

  error(message: string, error?: any): void {
    if (this.shouldLog('error')) {
      console.error(`[ERROR] ${message}`, error);
      this.writeToFile('error', message, {
        error: error instanceof Error ? {
          message: error.message,
          stack: error.stack,
          name: error.name
        } : error
      });
    }
  }

  /**
   * Log específico para comandos
   */
  command(command: string, user: string, success: boolean, error?: any): void {
    const message = `Comando ${command} executado por ${user}`;
    const data = {
      command,
      user,
      success,
      timestamp: new Date().toISOString(),
      error: error ? (error instanceof Error ? error.message : error) : null
    };

    if (success) {
      this.info(message, data);
    } else {
      this.error(message, error);
    }
  }

  /**
   * Log específico para descriptografia
   */
  decrypt(message: string, success: boolean, retryCount?: number): void {
    const data = {
      success,
      retryCount: retryCount || 0,
      timestamp: new Date().toISOString()
    };

    if (success) {
      this.debug(`[DECRYPT] ${message}`, data);
    } else {
      this.warn(`[DECRYPT] ${message}`, data);
    }
  }

  /**
   * Log específico para roteamento
   */
  routing(priority: number, handler: string, success: boolean, context?: any): void {
    const message = `Roteamento prioridade ${priority}: ${handler}`;
    const data = {
      priority,
      handler,
      success,
      context: context ? {
        from: context.from,
        sender: context.sender,
        isGroup: context.isGroup,
        command: context.command
      } : null,
      timestamp: new Date().toISOString()
    };

    if (success) {
      this.debug(message, data);
    } else {
      this.warn(message, data);
    }
  }

  /**
   * Obtém estatísticas dos logs
   */
  async getLogStats(): Promise<{ totalFiles: number; totalSize: number; files: any[] }> {
    try {
      const files = await fs.readdir(this.logDir);
      const logFiles = files.filter(file => file.endsWith('.log'));
      
      let totalSize = 0;
      const fileStats = [];

      for (const file of logFiles) {
        const filePath = path.join(this.logDir, file);
        const stats = await fs.stat(filePath);
        totalSize += stats.size;
        fileStats.push({
          name: file,
          size: stats.size,
          modified: stats.mtime
        });
      }

      return {
        totalFiles: logFiles.length,
        totalSize,
        files: fileStats
      };
    } catch (error) {
      this.error('Erro ao obter estatísticas dos logs', error);
      return { totalFiles: 0, totalSize: 0, files: [] };
    }
  }

  /**
   * Limpa logs antigos
   */
  async cleanupOldLogs(): Promise<void> {
    try {
      const files = await fs.readdir(this.logDir);
      const logFiles = files.filter(file => file.endsWith('.log'));
      
      for (const file of logFiles) {
        const filePath = path.join(this.logDir, file);
        const stats = await fs.stat(filePath);
        const ageInDays = (Date.now() - stats.mtime.getTime()) / (1000 * 60 * 60 * 24);
        
        if (ageInDays > 30) { // Manter logs por 30 dias
          await fs.unlink(filePath);
          this.info(`Log antigo removido: ${file}`);
        }
      }
    } catch (error) {
      this.error('Erro ao limpar logs antigos', error);
    }
  }
}

// Instância singleton do RobustLogger
export const robustLogger = RobustLogger.getInstance();
