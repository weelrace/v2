/**
 * 📊 COMANDO STATUS DO SISTEMA - VERSÃO REFATORADA
 * 
 * Comando para visualizar o status do sistema, métricas de performance
 * e alertas em tempo real.
 */

import { BaseCommandV2, CommandContextV2 } from '@/core/BaseCommandV2';
import { injectable, inject } from 'inversify';
import { TYPES } from '@/config/container-v2';
import { ValidationPipeline } from '@/validators/ValidationPipeline';
import { MonitoringServiceV2 } from '@/services/v2/MonitoringServiceV2';

@injectable()
export class SystemStatusCommandV2 extends BaseCommandV2 {
  readonly name = 'systemstatus';
  readonly description = '📊 Visualiza status do sistema e métricas de performance';
  readonly category = 'owner' as const;
  readonly usage = '!systemstatus';
  readonly aliases = ['status', 'sistema', 'monitor', 'dashboard'];
  readonly examples = ['!systemstatus'];

  readonly permissions = {
    level: 'owner' as const,
    requiresGroup: false,
    requiresUserAdmin: false,
    requiresBotAdmin: false,
    cooldown: 0
  };

  private validationPipeline!: ValidationPipeline;
  private monitoringService: MonitoringServiceV2;

  constructor(
    @inject(TYPES.GroupServiceV2) public groupService: any,
    @inject(TYPES.MemberServiceV2) public memberService: any,
    @inject(TYPES.MessageServiceV2) public messageService: any,
    @inject(TYPES.CommandLogServiceV2) public commandLogService: any,
    @inject(TYPES.StatsServiceV2) public statsService: any,
    @inject(TYPES.PerformanceMonitor) public performanceMonitor: any,
    @inject(TYPES.ValidationPipeline) validationPipeline: ValidationPipeline,
    @inject(TYPES.MonitoringServiceV2) monitoringService: MonitoringServiceV2
  ) {
    super(groupService, memberService, messageService, commandLogService, statsService, performanceMonitor);
    this.validationPipeline = validationPipeline;
    this.monitoringService = monitoringService;
  }

  async execute(context: CommandContextV2): Promise<void> {
    try {
      // 🔧 VALIDAÇÃO CENTRALIZADA COM PIPELINE
      const validation = await this.validationPipeline.validate(context, {
        group: false, // Comando de owner não precisa de grupo
        member: true,
        admin: false, // Owner não precisa ser admin
        blacklist: true,
        command: 'systemstatus'
      });

      if (!validation.ok) {
        console.log(`❌ [SystemStatusCommand] Falha na validação: ${validation.reason}`);
        await this.handleError(context, null, validation.reason!);
        return;
      }

      console.log('✅ [SystemStatusCommand] Validação centralizada aprovada');
      
      // Enviar reação de processamento
      await this.reactMessage(context, '📊');

      // Gerar relatório de status usando MonitoringServiceV2
      const dashboardStats = this.monitoringService.getDashboardStats();
      
      if (!dashboardStats) {
        await this.sendMessage(context, '❌ Não foi possível obter estatísticas do sistema.');
        return;
      }

      let message = '📊 *STATUS DO SISTEMA AMANDA BOT V3.2*\n\n';
      
      // Informações do sistema
      message += '*🖥️ SISTEMA:*\n';
      message += `• Status: ${dashboardStats.systemHealth.status}\n`;
      message += `• Uptime: ${Math.floor(dashboardStats.uptime / 3600)}h\n`;
      message += `• Uso de memória: ${(dashboardStats.systemHealth.memoryUsage * 100).toFixed(2)}%\n`;
      message += `• Uso de CPU: ${(dashboardStats.systemHealth.cpuUsage * 100).toFixed(2)}%\n`;
      message += `• Latência de rede: ${dashboardStats.systemHealth.networkLatency.toFixed(2)}ms\n\n`;
      
      // Performance
      message += '*⚡ PERFORMANCE:*\n';
      message += `• Tempo médio de resposta: ${dashboardStats.performance.averageResponseTime.toFixed(2)}ms\n`;
      message += `• Requisições por segundo: ${dashboardStats.performance.requestsPerSecond.toFixed(2)}\n`;
      message += `• Taxa de erro: ${(dashboardStats.performance.errorRate * 100).toFixed(2)}%\n`;
      message += `• Taxa de sucesso: ${(dashboardStats.performance.successRate * 100).toFixed(2)}%\n\n`;
      
      // Alertas
      message += '*🚨 ALERTAS:*\n';
      message += `• Alertas ativos: ${dashboardStats.activeAlerts}\n`;
      message += `• Total de alertas: ${dashboardStats.totalAlerts}\n`;
      
      // Enviar relatório
      await this.sendMessage(context, message);

      // Log da execução
      console.log('📊 [SystemStatusCommand] Relatório de status gerado com sucesso');

    } catch (error) {
      console.error('❌ [SystemStatusCommand] Erro ao executar comando:', error);
      await this.handleError(context, error, 'Erro interno ao gerar relatório de status');
    }
  }
}
