import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { OptimizedDataService } from '@/services/OptimizedDataService';
import { PerformanceMonitor } from '@/services/PerformanceMonitor';

/**
 * 📋 Serviço V2 para log de comandos
 * Fornece funcionalidades avançadas para logging de comandos
 */
@injectable()
export class CommandLogServiceV2 {
  constructor(
    @inject(TYPES.OptimizedDataService) private optimizedDataService: OptimizedDataService,
    @inject(TYPES.PerformanceMonitor) private performanceMonitor: PerformanceMonitor
  ) {}

  /**
   * 📝 Registra execução de comando
   * @param commandData Dados do comando
   */
  public async logCommand(commandData: any): Promise<void> {
    const startTime = process.hrtime.bigint();
    
    try {
      console.log(`[CommandLogServiceV2] Registrando comando:`, commandData.commandName);
      
      // ✅ CORREÇÃO: Salvar log no banco de dados
      await this.optimizedDataService.saveCommandLog({
        commandName: commandData.commandName || 'unknown',
        userId: commandData.userId || 'unknown',
        groupId: commandData.groupId || 'unknown',
        commandArgs: commandData.commandArgs || [],
        success: commandData.success !== false,
        executionTime: commandData.executionTime || 0,
        timestamp: commandData.timestamp || new Date(),
        createdAt: new Date()
      });
      
      console.log(`✅ [CommandLogServiceV2] Comando ${commandData.commandName} registrado com sucesso`);
    } catch (error) {
      console.error(`❌ [CommandLogServiceV2] Erro ao registrar comando:`, error);
      throw error;
    } finally {
      const endTime = process.hrtime.bigint();
      this.performanceMonitor.logPerformance(
        'CommandLogServiceV2.logCommand',
        Number(endTime - startTime) / 1_000_000,
        commandData.commandName || 'unknown'
      );
    }
  }

  /**
   * 🔍 Busca logs de comando
   * @param filters Filtros de busca
   * @returns Logs encontrados
   */
  public async getCommandLogs(filters: any = {}): Promise<any[]> {
    const startTime = process.hrtime.bigint();
    
    try {
      // ✅ CORREÇÃO: Buscar logs no banco de dados
      return await this.optimizedDataService.getCommandLogs(filters);
    } catch (error) {
      console.error(`❌ [CommandLogServiceV2] Erro ao buscar logs:`, error);
      throw error;
    } finally {
      const endTime = process.hrtime.bigint();
      this.performanceMonitor.logPerformance(
        'CommandLogServiceV2.getCommandLogs',
        Number(endTime - startTime) / 1_000_000,
        'search'
      );
    }
  }

  /**
   * 📊 Obtém estatísticas de comandos
   * @param groupId ID do grupo (opcional)
   * @param userId ID do usuário (opcional)
   * @returns Estatísticas dos comandos
   */
  public async getCommandStats(groupId?: string, userId?: string): Promise<any> {
    const startTime = process.hrtime.bigint();
    
    try {
      // ✅ CORREÇÃO: Buscar estatísticas reais no banco
      const filters: any = {};
      if (groupId) filters.groupId = groupId;
      if (userId) filters.userId = userId;
      
      const logs = await this.optimizedDataService.getCommandLogs(filters);
      
      const stats = {
        total: logs.length,
        successful: logs.filter((log: any) => log.success).length,
        failed: logs.filter((log: any) => !log.success).length,
        byCategory: {},
        mostUsed: '',
        averageExecutionTime: 0
      };
      
      // Calcular comando mais usado
      const commandCounts: any = {};
      logs.forEach((log: any) => {
        commandCounts[log.commandName] = (commandCounts[log.commandName] || 0) + 1;
      });
      
      if (Object.keys(commandCounts).length > 0) {
        stats.mostUsed = Object.keys(commandCounts).reduce((a, b) => 
          commandCounts[a] > commandCounts[b] ? a : b
        );
      }
      
      // Calcular tempo médio de execução
      const executionTimes = logs.filter((log: any) => log.executionTime > 0).map((log: any) => log.executionTime);
      if (executionTimes.length > 0) {
        stats.averageExecutionTime = executionTimes.reduce((a: number, b: number) => a + b, 0) / executionTimes.length;
      }
      
      return stats;
    } catch (error) {
      console.error(`❌ [CommandLogServiceV2] Erro ao obter stats de comandos:`, error);
      throw error;
    } finally {
      const endTime = process.hrtime.bigint();
      this.performanceMonitor.logPerformance(
        'CommandLogServiceV2.getCommandStats',
        Number(endTime - startTime) / 1_000_000,
        groupId || userId || 'unknown'
      );
    }
  }

  /**
   * 📝 Cria log de comando
   * @param logData Dados do log
   */
  public async createLog(logData: any): Promise<void> {
    const startTime = process.hrtime.bigint();
    
    try {
      // TODO: Implementar criação de log
      console.log(`[CommandLogServiceV2] Criando log:`, logData);
    } finally {
      this.performanceMonitor.recordExecutionTime('CommandLogServiceV2.createLog', startTime);
    }
  }

  /**
   * 📊 Busca comandos de um usuário em um período específico
   */
  public async getUserCommandsInPeriod(userId: string, groupJid: string, startDate: Date, endDate: Date): Promise<any[]> {
    const startTime = process.hrtime.bigint();
    
    try {
      // TODO: Implementar busca de comandos do usuário no período
      // Por enquanto, retornar array vazio
      return [];
    } catch (error) {
      console.error('❌ [CommandLogServiceV2] Erro ao buscar comandos do usuário:', error);
      return [];
    } finally {
      this.performanceMonitor.recordExecutionTime('CommandLogServiceV2.getUserCommandsInPeriod', startTime);
    }
  }

  /**
   * 📊 Busca comandos em um período específico
   */
  public async getCommandsInPeriod(groupJid: string, startDate: Date, endDate: Date): Promise<any[]> {
    const startTime = process.hrtime.bigint();
    
    try {
      // TODO: Implementar busca de comandos no período
      // Por enquanto, retornar array vazio
      return [];
    } catch (error) {
      console.error('❌ [CommandLogServiceV2] Erro ao buscar comandos no período:', error);
      return [];
    } finally {
      this.performanceMonitor.recordExecutionTime('CommandLogServiceV2.getCommandsInPeriod', startTime);
    }
  }
}